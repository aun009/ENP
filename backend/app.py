from flask import Flask, request, jsonify
from flask_cors import CORS
import threading
import uuid
import logging
from datetime import datetime

# Import local modules
import processor
import ocr_engine
import database
import challan
import enhancer
import cloud_ocr
app = Flask(__name__)
CORS(app)
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024 # Limit payload to 16MB image uploads

SESSION_HISTORY = []
STATS = {
    "total_scans": 0,
    "violations_issued": 0,
    "expired_docs_found": 0,
    "blacklisted_found": 0,
    "clean_records": 0,
    "violation_counts": {}
}
STATE_LOCK = threading.Lock()

@app.route("/", methods=["GET"])
def health_check():
    return jsonify({"status": "running", "service": "ANPR_Backend"}), 200

@app.route('/api/process-image', methods=['POST'])
def process_image():
    if not request.json or 'image' not in request.json:
        return jsonify({'success': False, 'error': 'No Base64 image provided'}), 400
        
    history_entry = {"id": str(uuid.uuid4()), "timestamp": datetime.now().isoformat()}
    
    try:
        img_np = processor.decode_base64_image(request.json['image'])
    except Exception:
        return jsonify({'success': False, 'error': 'Invalid base64 payload'}), 400
        
    try:
        pipeline_result = processor.process_pipeline(img_np)
        
        # ── Standard OCR on detected crop ────────────────────────────────────
        ocr_result = ocr_engine.extract_text(pipeline_result['plate_crop'])
        
        # If crop OCR confidence is weak, fallback to full CLAHE image
        if pipeline_result.get('full_clahe') is not None and ocr_result.get('confidence', 0) < 85.0:
            print(f"[APP] Crop OCR weak ({ocr_result.get('confidence', 0)}%) — evaluating full CLAHE image")
            full_ocr = ocr_engine.extract_text(pipeline_result['full_clahe'])
            if full_ocr.get('confidence', 0) > ocr_result.get('confidence', 0):
                print(f"[APP] Switching to better full image result: {full_ocr['text']} ({full_ocr['confidence']}%)")
                ocr_result = full_ocr

        # ── PREMIUM CLOUD OCR (PlateRecognizer API) ──────────────────────────
        print("[APP] Sending original image to Premium Cloud Engine...")
        
        # We send the FULL, UNTOUCHED original image to the API. 
        # They do the YOLO detection and deblurring on their servers!
        cloud_result = cloud_ocr.read_plate_cloud(img_np)
        
        ai_ocr_result = None
        enhanced_plate_b64 = None

        if cloud_result["success"]:
            ai_ocr_result = {
                "text": cloud_result["text"],
                "confidence": cloud_result["confidence"]
            }
            print(f"[APP] Cloud OCR Success: '{ai_ocr_result['text']}' ({ai_ocr_result['confidence']}%)")
            
            # The API gives us the exact coordinates of the plate! 
            # Let's crop it perfectly so the UI Panel 3 looks incredibly professional.
            box = cloud_result["box"]
            perfect_crop = img_np[box["ymin"]:box["ymax"], box["xmin"]:box["xmax"]]
            
            # Encode this perfect crop to show on the dashboard
            enhanced_plate_b64 = processor.encode_image(perfect_crop)
            
        else:
            print(f"[APP] Cloud OCR skipped or failed: {cloud_result.get('error')}")
            # Fallback to the local OpenCV crop if the cloud fails/is disconnected
            if pipeline_result.get('plate_crop') is not None:
                enhanced_plate_b64 = processor.encode_image(pipeline_result['plate_crop'])
            else:
                enhanced_plate_b64 = ""

        # ── Logic: Who Wins? ──────────────────────────────────────────────────
        # If the Cloud API returned a result, it ALWAYS wins because it is 
        # an enterprise-grade engine.
        
        if ai_ocr_result and ai_ocr_result.get('text'):
            lookup_text = ai_ocr_result['text']
            # Overwrite the main ocr_result so the React UI updates the Yellow Plate
            ocr_result = ai_ocr_result 
        else:
            lookup_text = ocr_result.get('text', '')

        # ── Database Lookup ───────────────────────────────────────────────────
        db_result = database.lookup_plate(lookup_text)

        # ── Stats Update ──────────────────────────────────────────────────────
        with STATE_LOCK:
            STATS['total_scans'] += 1
            if not db_result['flags'].get('not_found', False):
                flags = db_result['flags']
                
                if flags.get('puc_expired') or flags.get('insurance_expired') or flags.get('license_expired'):
                    STATS['expired_docs_found'] += 1
                    
                if flags.get('blacklisted'):
                    STATS['blacklisted_found'] += 1
                    
                if not (flags.get('puc_expired') or flags.get('insurance_expired') or 
                        flags.get('license_expired') or flags.get('blacklisted') or 
                        flags.get('repeat_offender')):
                    STATS['clean_records'] += 1
                    
            # ── Assemble Response ─────────────────────────────────────────────
            assembled_dict = {
                # Existing fields (UNCHANGED — backward compatible)
                "success": True,
                "steps": pipeline_result.get('steps', {}),
                "ocr": ocr_result,
                "db": db_result,
                # Phase 5 additions
                "enhanced_plate": enhanced_plate_b64,
                "ocr_standard": {
                    "text": ocr_result.get('text', ''),
                    "confidence": ocr_result.get('confidence', 0)
                },
                "ocr_enhanced": {
                    "text": ai_ocr_result.get('text', '') if ai_ocr_result else None,
                    "confidence": ai_ocr_result.get('confidence', 0) if ai_ocr_result else None
                },
            }
            
            history_copy = {**assembled_dict, **history_entry}
            SESSION_HISTORY.append(history_copy)
            
        return jsonify(assembled_dict), 200
        
    except Exception as e:
        logging.error("Pipeline failure: %s", str(e))
        return jsonify({'success': False, 'error': 'Processing failed internally'}), 500

@app.route('/api/issue-challan', methods=['POST'])
def issue_challan_route():
    if not request.json:
        return jsonify({'success': False, 'error': 'No JSON payload provided'}), 400
        
    required = ['plate', 'violation_type', 'fine_amount', 'officer_badge']
    if not all(k in request.json for k in required):
        return jsonify({'success': False, 'error': 'Missing required fields'}), 400
        
    try:
        challan_id = challan.issue_challan(request.json)
        
        with STATE_LOCK:
            STATS['violations_issued'] += 1
            v_type = request.json['violation_type']
            STATS['violation_counts'][v_type] = STATS['violation_counts'].get(v_type, 0) + 1
            
        return jsonify({"success": True, "challan_id": challan_id}), 200
        
    except Exception as e:
        logging.error("Issue challan failure: %s", str(e))
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/history', methods=['GET'])
def get_history():
    with STATE_LOCK:
        return jsonify({"success": True, "scans": SESSION_HISTORY}), 200

@app.route('/api/stats', methods=['GET'])
def get_stats():
    with STATE_LOCK:
        v_counts = STATS['violation_counts']
        top_v = max(v_counts, key=v_counts.get) if v_counts else "None"
        
        return jsonify({
            "success": True, 
            "stats": { 
                "total_scans": STATS['total_scans'], 
                "violations_issued": STATS['violations_issued'], 
                "expired_docs_found": STATS['expired_docs_found'], 
                "blacklisted_found": STATS['blacklisted_found'], 
                "clean_records": STATS['clean_records'], 
                "top_violation": top_v 
            }
        }), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)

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

        # ── AI Enhancement (Phase 5) ──────────────────────────────────────────
        plate_crop = pipeline_result['plate_crop']
        # Use the REAL COLOR crop for FSRCNN — the model is trained on BGR color images.
        # Passing grayscale-converted-to-BGR (monotone) causes the 'deep-fried' artifact.
        plate_crop_color = pipeline_result.get('plate_crop_color', plate_crop)
        enhanced_crop = enhancer.enhance_plate(plate_crop_color)
        ai_ocr_result = None
        enhanced_plate_b64 = None

        try:
            enhanced_plate_b64 = processor.encode_image(enhanced_crop)  # colour fallback
        except Exception as enc_err:
            print(f"[APP] Failed to encode enhanced plate: {enc_err}")

        # Only run AI OCR if SR model is actually active
        if enhancer.is_available():
            try:
                import cv2 as _cv2
                import numpy as _np

                # 1. Grayscale + slight blur (smooths upscale artefacts before thresholding)
                enhanced_gray = _cv2.cvtColor(enhanced_crop, _cv2.COLOR_BGR2GRAY)
                blurred = _cv2.GaussianBlur(enhanced_gray, (5, 5), 0)

                # 2. Adaptive threshold — blockSize=51 for clean background on 452px image.
                #    Keeps digit holes open (9, 4, 3 don't collapse into 0).
                enhanced_bw = _cv2.adaptiveThreshold(
                    blurred, 255,
                    _cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                    _cv2.THRESH_BINARY,
                    51, 2
                )

                # 3. Gentle Noise Cleanup (Reduced to 3x3 so we don't break the 'M')
                kernel = _np.ones((3, 3), _np.uint8)
                clean_bw = _cv2.morphologyEx(enhanced_bw, _cv2.MORPH_CLOSE, kernel, iterations=1)

                # 4. THE WHITE-OUT BORDER FIX 
                # Instead of shaving and breaking letters, we just paint a white box 
                # over the top 20px, bottom 20px, left 10px, and right 10px borders.
                # This kills the hardware frame without clipping the 'M' or '3'.
                h, w = clean_bw.shape
                _cv2.rectangle(clean_bw, (0, 0), (w, 20), (255, 255, 255), -1) # Paint top border white
                _cv2.rectangle(clean_bw, (0, h-20), (w, h), (255, 255, 255), -1) # Paint bottom border white
                _cv2.rectangle(clean_bw, (0, 0), (10, h), (255, 255, 255), -1) # Paint left border white
                _cv2.rectangle(clean_bw, (w-10, 0), (w, h), (255, 255, 255), -1) # Paint right border white

                # 5. Add quiet zone padding
                clean_bw = _cv2.copyMakeBorder(
                    clean_bw, 20, 20, 20, 20,
                    _cv2.BORDER_CONSTANT, value=255
                )

                # 7. Encode clean B&W for Panel 3 and run AI OCR
                enhanced_plate_b64 = processor.encode_image(clean_bw)
                ai_ocr_result = ocr_engine.extract_text(clean_bw)
                print(f"[APP] AI OCR: '{ai_ocr_result.get('text')}' ({ai_ocr_result.get('confidence')}%)")

            except Exception as ai_err:
                print(f"[APP] AI processing failed: {ai_err}")
                # enhanced_plate_b64 stays as colour fallback set above

        # AI wins if it beats standard by even 0.1% — both are high-confidence reads,
        # so any improvement means the AI has better information (4× resolution)
        AI_THRESHOLD = 0.0
        if (ai_ocr_result
                and ai_ocr_result.get('text')
                and ai_ocr_result.get('confidence', 0) > ocr_result.get('confidence', 0) + AI_THRESHOLD):
            print(f"[APP] AI improved OCR by {ai_ocr_result.get('confidence', 0) - ocr_result.get('confidence', 0):.1f}%: {ocr_result.get('confidence')}% → {ai_ocr_result.get('confidence')}%")
            lookup_text = ai_ocr_result['text']
            
            # This overwrites the main variable so the React UI actually displays the AI result!
            ocr_result = ai_ocr_result 
        else:
            lookup_text = ocr_result['text']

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

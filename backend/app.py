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
        ocr_result = ocr_engine.extract_text(pipeline_result['plate_crop'])
        db_result = database.lookup_plate(ocr_result['text'])
        
        with STATE_LOCK:
            STATS['total_scans'] += 1
            if not db_result['flags'].get('not_found', False):
                flags = db_result['flags']
                
                # Check for any expired doc
                if flags.get('puc_expired') or flags.get('insurance_expired') or flags.get('license_expired'):
                    STATS['expired_docs_found'] += 1
                    
                # Check Blacklist
                if flags.get('blacklisted'):
                    STATS['blacklisted_found'] += 1
                    
                # Clean check (excludes repeat offenders from being purely 'clean')
                if not (flags.get('puc_expired') or flags.get('insurance_expired') or 
                        flags.get('license_expired') or flags.get('blacklisted') or 
                        flags.get('repeat_offender')):
                    STATS['clean_records'] += 1
                    
            assembled_dict = {
                "success": True,
                "steps": pipeline_result.get('steps', {}),
                "ocr": ocr_result,
                "db": db_result
            }
            
            # Form record with UUID metadata mapping out into dictionary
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

# Architecture Research — ANPR System

## Component Overview

```
backend/
├── app.py          ← Flask entry point; all routes; request/response coordination
├── processor.py    ← OpenCV 5-step pipeline; returns base64 intermediate images
├── ocr_engine.py   ← EasyOCR singleton; plate text extraction
├── database.py     ← Pandas CSV lookup; vehicle/owner/flags
├── challan.py      ← Challan ID generation; CSV append
├── db/
│   ├── vehicles.csv     ← 10+ mock records
│   └── challans.csv     ← Auto-created on first challan
└── models/
    └── haarcascade_russian_plate_number.xml

frontend/
├── index.html      ← Single-page app shell
├── style.css       ← Full design system (dark theme)
├── app.js          ← API calls; result rendering; state management
├── camera.js       ← getUserMedia; webcam capture; officer photo
└── ui.js           ← DOM helpers; card rendering; animations
```

## Data Flow Diagrams

### Image Processing Flow (Happy Path)

```
[Browser]                           [Flask Backend]
    │                                      │
    ├─ getUserMedia() → video stream       │
    ├─ canvas.toDataURL('image/jpeg')      │
    ├─ .split(',')[1]  ← strip prefix      │
    │                                      │
    ├─ POST /api/process-image ────────────┤
    │   { image: "<base64>", format:"jpeg" }
    │                                      │
    │                               decode base64
    │                               → numpy array (BGR)
    │                                      │
    │                               processor.process_pipeline()
    │                               ├─ Step 1: cvtColor → gray
    │                               ├─ Step 2: fastNlMeansDenoising
    │                               ├─ Step 3: filter2D (sharpen)
    │                               ├─ Step 4: CLAHE
    │                               └─ Step 5: Haar Cascade detect
    │                                      │
    │                               ocr_engine.extract_text(plate_crop)
    │                               → { text, confidence }
    │                                      │
    │                               database.lookup(plate_text)
    │                               → { owner, vehicle, violations, flags }
    │                                      │
    │◄──── JSON response ─────────────────┤
    │   { steps:{5 base64 imgs},           │
    │     plate, vehicle, owner,           │
    │     violations, flags }              │
    │                                      │
    ├─ animateSteps() (500ms stagger)
    ├─ renderPlateResult()
    ├─ renderOwnerCard()
    ├─ renderViolations()
    ├─ renderFlags()
    └─ addToHistory()
```

### Challan Issuance Flow

```
[User clicks Issue Challan]
    → slide-up form appears
    → user selects violation type (fine auto-fills)
    → POST /api/issue-challan
    → challan.py: generate ID, append to challans.csv
    → response: { challan_id: "MH-2025-00047" }
    → show success card with ID
    → "Print Challan" → window.print() (CSS hides everything except #challan-card)
```

## Flask Configuration Patterns

### app.py Skeleton

```python
from flask import Flask, request, jsonify, session
from flask_cors import CORS
import processor, ocr_engine, database, challan
import os

app = Flask(__name__)
app.secret_key = os.urandom(24)
CORS(app)  # Enables all origins for localhost dev
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB

SCAN_HISTORY = []  # In-memory session history (resets on restart)
SESSION_STATS = {
    'total_scans': 0,
    'violations_issued': 0,
    'expired_docs_found': 0,
    'blacklisted_found': 0,
    'clean_records': 0,
    'violation_counts': {}
}
```

### Error Handling Pattern

```python
@app.route('/api/process-image', methods=['POST'])
def process_image():
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': 'No image provided'}), 400

        image_np = processor.decode_base64_image(data['image'])
        if image_np is None:
            return jsonify({'success': False, 'error': 'Invalid image data'}), 400

        pipeline_result = processor.process_pipeline(image_np)

        if pipeline_result['plate_crop'] is None:
            return jsonify({'success': False, 'error': 'No number plate detected in image', 'confidence': 0})

        # ... rest of processing
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
```

## Build Order (Dependencies First)

```
Phase 1: Backend Core
  ├─ db/vehicles.csv (data; everything depends on this)
  ├─ database.py (lookup; depends on CSV)
  ├─ challan.py (depends on CSV structure)
  ├─ processor.py (depends on OpenCV + Haar XML)
  └─ ocr_engine.py (depends on EasyOCR)

Phase 2: Flask API
  ├─ app.py routes (depends on all Phase 1 modules)
  └─ Test routes with curl/Postman

Phase 3: Frontend
  ├─ index.html (structural shell)
  ├─ style.css (design system; no dependencies)
  ├─ camera.js (webcam; no backend dependency)
  ├─ ui.js (DOM helpers)
  └─ app.js (depends on backend API contract)
```

## Frontend-Backend API Contract

### request → `/api/process-image`
```json
{ "image": "<raw base64, no prefix>", "format": "jpeg" }
```

### response ← `/api/process-image` (success)
```json
{
  "success": true,
  "steps": {
    "grayscale": "<base64>",
    "denoised":  "<base64>",
    "sharpened": "<base64>",
    "enhanced":  "<base64>",
    "plate_detected": "<base64>"
  },
  "plate": { "text": "MH 12 AB 1234", "confidence": 94.5, "coords": [x,y,w,h] },
  "vehicle": { ... },
  "owner": { ... },
  "violations": [ ... ],
  "flags": { "insurance_expired": false, ... }
}
```

### response ← `/api/process-image` (no plate)
```json
{ "success": false, "error": "No number plate detected in image" }
```

### response ← `/api/process-image` (plate not in DB)
```json
{
  "success": true,
  "plate": { "text": "XX 99 ZZ 9999", "confidence": 82.0 },
  "vehicle": null,
  "owner": null,
  "flags": { "not_found": true }
}
```

## Key Technical Decisions in Architecture

| Decision | Rationale |
|---|---|
| EasyOCR as module-level singleton | Avoids 3–10s init per request |
| SCAN_HISTORY as global list | No persistence needed; demo is per-session |
| 5 images returned in single JSON | Atomic response; avoids polling complexity |
| JPEG quality 80 for base64 | ~30% size reduction vs quality 100; imperceptible difference |
| Haar Cascade (not YOLO/deep learning) | Specified in project; no GPU requirement |
| `haarcascade_russian_plate_number.xml` | Better dimensions match for Indian plates vs US cascade |
| Frontend separate origin (file:// or :port) | CORS required; `CORS(app)` handles it |

## Image Size Considerations

| Stage | Typical Size (640px wide) | Base64 Size |
|---|---|---|
| Original | ~100KB JPEG | ~133KB string |
| Grayscale | ~50KB | ~67KB string |
| Denoised | ~45KB | ~60KB string |
| Sharpened | ~48KB | ~64KB string |
| Enhanced | ~45KB | ~60KB string |
| Plate detected | ~48KB | ~64KB string |
| **Total response** | ~386KB | ~450KB JSON |

Well within 16MB limit. Recommend resizing to 640px width before processing.

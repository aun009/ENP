# Stack Research — ANPR System

## Recommended Versions (2025)

| Library | Version | Notes |
|---|---|---|
| Python | 3.10–3.11 | **Avoid 3.12** — EasyOCR's PyTorch dependency has known issues on 3.12 |
| Flask | 3.1.x | Latest stable; modern Werkzeug routing |
| flask-cors | 5.0.x | Required for frontend fetch() to reach localhost:5000 |
| opencv-python | 4.10.x | Compatible with numpy 1.26.x |
| easyocr | 1.7.x | Best out-of-box accuracy on Indian plates |
| numpy | **1.26.4** | **CRITICAL:** Avoid 2.0+ — binary compatibility issues with EasyOCR/OpenCV builds |
| pandas | 2.2.x | Modern CSV I/O; fast for small CSVs |
| Pillow | 10.4.x | Image utility; used for base64 manipulation |

**Confidence: HIGH** on numpy 1.26.4 pin — this is the most common source of installation failures in this stack.

## Key Integration Patterns

### Flask Base64 Image Handling

```python
import base64
import numpy as np
import cv2

def decode_base64_image(base64_str: str):
    # Strip data URL prefix if present
    if ',' in base64_str:
        base64_str = base64_str.split(',')[1]
    img_bytes = base64.b64decode(base64_str)
    nparr = np.frombuffer(img_bytes, np.uint8)
    return cv2.imdecode(nparr, cv2.IMREAD_COLOR)  # Returns BGR numpy array

def encode_image(img_np) -> str:
    _, buffer = cv2.imencode('.jpg', img_np, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buffer).decode('utf-8')
```

### EasyOCR Singleton Pattern (**CRITICAL**)

```python
# ocr_engine.py — initialize at MODULE LEVEL, not inside any function
import easyocr
READER = easyocr.Reader(['en'], gpu=False)  # ~3–10s on first import; fast after

def extract_text(image_np):
    results = READER.readtext(image_np)
    ...
```

**Why:** Constructing `easyocr.Reader()` triggers model download + load. Inside a route = 3–10s per request. Module-level = once at startup.

### Flask CORS Configuration

```python
from flask_cors import CORS
app = Flask(__name__)
CORS(app)  # Blanket allow-all for localhost dev — sufficient for this project
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max payload
```

### In-Memory Session History

```python
# app.py — module-level list (clears on server restart — acceptable)
SCAN_HISTORY = []

@app.route('/api/history')
def get_history():
    return jsonify({'scans': SCAN_HISTORY})
```

## OpenCV Configuration

### Haar Cascade for Plate Detection

```python
plate_cascade = cv2.CascadeClassifier('models/haarcascade_russian_plate_number.xml')
plates = plate_cascade.detectMultiScale(
    enhanced_image,
    scaleFactor=1.1,      # Step size — 1.1 is standard; lower = more thorough but slower
    minNeighbors=5,        # Reduces false positives; increase to 7 if too noisy
    minSize=(60, 20)       # Indian plates ~520x110px at distance; 60x20 is conservative
)
```

**Download URL:** `https://raw.githubusercontent.com/opencv/opencv/master/data/haarcascades/haarcascade_russian_plate_number.xml`
Place at: `backend/models/haarcascade_russian_plate_number.xml`

### CLAHE Parameters

```python
clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
enhanced = clahe.apply(gray_image)
# clipLimit=2.0 prevents noise amplification
# tileGridSize=(8,8) optimal for plate-sized localized contrast
```

### Denoising Performance Note

`cv2.fastNlMeansDenoising` is slow on large images (1920x1080 can take 2–3s). Resize image to ~640px width before processing:

```python
image = cv2.resize(image, (640, int(640 * image.shape[0] / image.shape[1])))
```

## Known Issues & Compatibility

| Issue | Fix |
|---|---|
| `numpy` 2.0+ breaks EasyOCR binary | Pin `numpy==1.26.4` in requirements.txt |
| Python 3.12 + EasyOCR | Use Python 3.10 or 3.11 |
| EasyOCR slow first request | Init at module level — not inside route |
| OpenCV BGR vs RGB confusion | Only matters for display; internal processing is fine in BGR |
| Flask 413 error on large images | Set `MAX_CONTENT_LENGTH = 16 * 1024 * 1024` |
| Haar Cascade XML not found | Use absolute path or `os.path.join(os.path.dirname(__file__), 'models', ...)` |

## Confidence Levels

| Recommendation | Confidence |
|---|---|
| numpy 1.26.4 pin | HIGH — documented compatibility requirement |
| Python 3.10/3.11 | HIGH — EasyOCR PyTorch issue on 3.12 is known |
| EasyOCR module-level singleton | HIGH — architectural necessity |
| haarcascade_russian_plate_number.xml | MEDIUM — works for Indian plates; accuracy varies by image quality |
| CLAHE clipLimit=2.0 | MEDIUM — good default; may need tuning per image |
| Flask CORS blanket | HIGH — appropriate for localhost dev |

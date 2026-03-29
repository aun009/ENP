# Pitfalls — ANPR System

## EasyOCR Pitfalls

### 🔴 CRITICAL: Per-Request Initialization
**Problem:** Calling `easyocr.Reader(['en'], gpu=False)` inside a route function takes 3–10 seconds PER REQUEST. Kills demo usability.
**Fix:** Module-level singleton in `ocr_engine.py`:
```python
# At top of module — runs ONCE when module is imported
reader = easyocr.Reader(['en'], gpu=False)
```
**Prevention phase:** Backend Core (Phase 1) — build it correctly from the start.

### 🟠 Python 3.12 Compatibility
**Problem:** EasyOCR's PyTorch dependency has known binary compatibility issues on Python 3.12 (as of 2025).
**Fix:** Use Python 3.10 or 3.11. Pin in README.
**Warning sign:** `ImportError` or `ModuleNotFoundError: torch` on install.

### 🟡 First Request Slowness (Expected)
**Problem:** Even with module-level init, the first request after server start is slow (~3-5s) because EasyOCR loads model weights lazily.
**Fix:** Document this in README / demo script. Consider a warmup call on startup:
```python
# app.py — after imports
import ocr_engine  # Forces singleton init at server start
```

### 🟡 No Plate Region → EasyOCR Reads Entire Image
**Problem:** If Haar Cascade fails to detect a plate, and you pass the full image to EasyOCR, it returns garbage text from any text visible (signs, labels, etc.).
**Fix:** Only call `ocr_engine.extract_text()` when `plate_crop is not None`. Return `success: false` otherwise.

### 🟡 GPU=False Required
**Problem:** `gpu=True` (default on some builds) will crash if CUDA is not installed.
**Fix:** Always explicitly pass `gpu=False` for CPU-only operation.

---

## OpenCV Pitfalls

### 🔴 Empty Plates Array — IndexError
**Problem:** `plates = cascade.detectMultiScale(...)` returns an empty tuple when no plate found. Accessing `plates[0]` crashes.
**Fix:**
```python
if len(plates) > 0:
    x, y, w, h = plates[0]
    # ... process plate
else:
    return None  # Signal no plate found
```

### 🟠 Haar Cascade XML Not Found
**Problem:** `cv2.CascadeClassifier('models/haarcascade_russian_plate_number.xml')` silently returns an empty classifier if the file doesn't exist. `detectMultiScale` then always returns empty — looks like "no plates found" with no error.
**Fix:** Use absolute path and validate on startup:
```python
import os
CASCADE_PATH = os.path.join(os.path.dirname(__file__), 'models', 'haarcascade_russian_plate_number.xml')
if not os.path.exists(CASCADE_PATH):
    raise FileNotFoundError(f"Haar Cascade not found: {CASCADE_PATH}")
plate_cascade = cv2.CascadeClassifier(CASCADE_PATH)
```

### 🟠 fastNlMeansDenoising Slow on Large Images
**Problem:** On 1920x1080 images, `fastNlMeansDenoising` can take 3–8 seconds.
**Fix:** Resize image to ~640px width before the pipeline:
```python
MAX_WIDTH = 640
if image_np.shape[1] > MAX_WIDTH:
    scale = MAX_WIDTH / image_np.shape[1]
    image_np = cv2.resize(image_np, (MAX_WIDTH, int(image_np.shape[0] * scale)))
```

### 🟡 Haar Cascade False Positives
**Problem:** With low `minNeighbors`, bumpers, grilles, and text signs get detected as plates.
**Fix:** Start at `minNeighbors=5`. If demo images have false positives, increase to 7. Filter results by aspect ratio (plates are ~3:1 to 5:1 width:height).

### 🟡 CLAHE on Already-Enhanced Images
**Problem:** Applying CLAHE multiple times creates noise artifacts.
**Fix:** Apply CLAHE exactly once (Step 4 in pipeline). Don't apply it before AND after sharpening.

### 🟡 Grayscale Image in COLOR Functions
**Problem:** Passing a grayscale (2D) image to functions expecting BGR (3D) crashes or produces wrong results.
**Fix:** `cvtColor` to BGR before drawing bounding boxes: `cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)`.

---

## Flask Pitfalls

### 🔴 CORS Not Enabled
**Problem:** Browser `fetch()` from `file://` or different port to `localhost:5000` gets blocked by CORS policy. Error in console: `Access to fetch at 'http://localhost:5000/...' from origin 'null' has been blocked`.
**Fix:** `from flask_cors import CORS; CORS(app)` — must be the FIRST thing after creating `app`.

### 🔴 413 Request Entity Too Large
**Problem:** Flask's default max request size may reject large base64 image payloads.
**Fix:** `app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024` in app setup.

### 🟠 Flask Dev Server Single-Threaded
**Problem:** Default Flask dev server is single-threaded. If EasyOCR takes 5s, the browser will appear frozen.
**Fix:** For demo, this is acceptable. Optionally use `app.run(threaded=True)` which is default in Flask 3.x.

### 🟡 challans.csv Doesn't Exist on First Run
**Problem:** `pd.read_csv('challans.csv')` crashes if file doesn't exist.
**Fix:** Initialize in `challan.py` before any append:
```python
if not os.path.exists(CHALLANS_CSV):
    pd.DataFrame(columns=['challan_id', 'plate', 'owner_name', ...]).to_csv(CHALLANS_CSV, index=False)
```

### 🟡 vehicles.csv Reload on Every Request
**Problem:** `pd.read_csv()` inside the lookup function re-reads disk on every request.
**Fix for demo:** Cache the DataFrame at module level:
```python
_df_vehicles = None
def _get_vehicles_df():
    global _df_vehicles
    if _df_vehicles is None:
        _df_vehicles = pd.read_csv(VEHICLES_CSV)
    return _df_vehicles
```

---

## Frontend (JS/Camera) Pitfalls

### 🔴 getUserMedia Only Works on HTTPS or Localhost
**Problem:** If served from `http://192.168.x.x/` (LAN) or raw `file://`, `getUserMedia` is blocked by browsers.
**Fix:** Always test via `localhost`. Document in README. Provide file-upload fallback for non-localhost usage.

### 🔴 base64 Prefix Must Be Stripped
**Problem:** `canvas.toDataURL('image/jpeg')` returns `data:image/jpeg;base64,<actual base64>`. Sending the full string to Flask, then doing `base64.b64decode()` on it crashes with `Invalid base64-encoded string`.
**Fix in JS:**
```javascript
const base64 = canvas.toDataURL('image/jpeg').split(',')[1]; // strip prefix
```
**Fix in Python (defence-in-depth):**
```python
if ',' in base64_str:
    base64_str = base64_str.split(',')[1]
```

### 🟠 Camera Stream Not Stopped Between Uses
**Problem:** If the same `<video>` element is reused for officer photo then vehicle scan, the old stream may not be released, causing "camera already in use" errors.
**Fix:** Always stop all tracks before re-opening:
```javascript
function stopCamera() {
    if (videoElement.srcObject) {
        videoElement.srcObject.getTracks().forEach(t => t.stop());
        videoElement.srcObject = null;
    }
}
```

### 🟠 Camera Permission Denied — Silent Failure
**Problem:** If user denies camera, `getUserMedia` throws `NotAllowedError`. If not caught, the app breaks silently.
**Fix:**
```javascript
try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (err) {
    if (err.name === 'NotAllowedError') {
        showCameraError('Camera permission denied. Please use the file upload instead.');
        showFileUploadFallback();
    }
}
```

### 🟡 Officer Photo Required Button Validation
**Problem:** If "Start Session" is enabled before officer photo is captured, the officer avatar is null.
**Fix:** Keep button `disabled` attribute until `officerPhotoBase64` is set:
```javascript
let officerPhotoBase64 = null;
// In capture officer photo handler:
officerPhotoBase64 = canvas.toDataURL('image/jpeg').split(',')[1];
document.getElementById('btn-start-session').disabled = false;
```

### 🟡 randomuser.me Photos Cross-Origin
**Problem:** `randomuser.me` photos loaded as `<img src="...">` work fine. But if you try to draw them on a `<canvas>` for any reason, CORS will block it (tainted canvas).
**Fix:** Only use as `<img>` src — never draw to canvas. This is fine for owner photo display.

---

## OCR Accuracy Issues

### Common Misreadings on Indian Plates

| Input | Common OCR Output | Fix |
|---|---|---|
| `MH 12 AB 1234` | `MH1ZAB1234` | Add spaces back via regex |
| `0` in letter position | `O` | Position-based correction |
| `1` in letter position | `I` | Position-based correction |
| `8` in letter position | `B` | Position-based correction |
| Plate with dirt/glare | Low confidence | Fallback to manual entry |
| Night images | Very low confidence | Show manual entry prompt |

### Post-Processing Regex Clean

```python
import re

def clean_plate_text(raw_text: str) -> str:
    # Remove all non-alphanumeric
    cleaned = re.sub(r'[^A-Z0-9]', '', raw_text.upper().strip())
    # Try to format as SS DD LL NNNN
    match = re.match(r'^([A-Z]{2})(\d{2})([A-Z]{1,2})(\d{4})$', cleaned)
    if match:
        return f"{match.group(1)} {match.group(2)} {match.group(3)} {match.group(4)}"
    return cleaned  # Return as-is if doesn't match; let frontend show manual entry
```

### When to Show Manual Entry

Show a text input for manual plate entry when:
- `confidence < 70%`
- Plate text doesn't match Indian plate regex
- No plate detected (Haar Cascade returned empty)

---

## Prevention Strategies Per Phase

| Phase | Pitfalls to Prevent |
|---|---|
| Backend Core | EasyOCR singleton; Haar XML validation; CSV init; numpy 1.26.4 |
| Flask API | CORS; MAX_CONTENT_LENGTH; base64 prefix stripping defence; error handling |
| Frontend | Camera stream management; getUserMedia error handling; base64 prefix stripping; officer photo gate |
| Integration | Test full round-trip with actual webcam; test "no plate" path; test "not in DB" path |

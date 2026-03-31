# Phase 5: AI Blur Enhancement — Research

**Researched:** 2026-03-31

## RESEARCH COMPLETE

---

## 1. AI Model Options (ranked by feasibility for lab CPU demo)

### Option A: OpenCV DNN Super-Resolution — FSRCNN-x4 ✅ RECOMMENDED
- **Module**: `cv2.dnn_superres.DnnSuperResImpl` (in `opencv-contrib-python`)
- **Model file**: `FSRCNN_x4.pb` (~40KB — tiny, ships with sr-models GitHub)
- **Speed**: ~50–100ms on CPU for a 100×30px plate crop — fast enough for demo
- **Quality**: Good upscale, sharper than bicubic/LANCZOS, adequate for academic proof
- **API**:
  ```python
  sr = cv2.dnn_superres.DnnSuperResImpl_create()
  sr.readModel("backend/models/FSRCNN_x4.pb")
  sr.setModel("fsrcnn", 4)
  enhanced = sr.upsample(plate_crop_bgr)
  ```
- **Input**: BGR uint8 image, any size
- **Prerequisite**: Must install `opencv-contrib-python` (see Section 5)

### Option B: OpenCV DNN Super-Resolution — EDSR-x4
- **Model file**: `EDSR_x4.pb` (~15MB)
- **Speed**: 1–3s on CPU — too slow for demo feel
- **Quality**: Higher than FSRCNN
- **Verdict**: Good for report screenshots but not live demo; use as secondary option

### Option C: Real-ESRGAN ONNX
- **Model file**: `RealESRGAN_x4plus.onnx` (~64MB quantized)
- **Dependencies**: `onnxruntime` (CPU-only, pip install onnxruntime)
- **Speed**: 5–15s on CPU for plate crop — VERY slow
- **Quality**: Best visual result for motion blur
- **Verdict**: DEFERRED — too slow for live demo. Document in README as optional enhancement.

### Option D: Minimal fallback (no model)
- `cv2.resize(crop, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)` — simple upscale
- Near-zero overhead; provides larger image even without model
- Use if all model files are unavailable

---

## 2. Integration Pattern: `enhancer.py` Module Design

Following the same singleton pattern as `ocr_engine.py`:

```python
# enhancer.py — module-level singleton
import cv2, os, numpy as np

_SR_MODEL = None
_SR_AVAILABLE = False

def _load_model():
    global _SR_MODEL, _SR_AVAILABLE
    model_path = os.path.join(os.path.dirname(__file__), 'models', 'FSRCNN_x4.pb')
    if not os.path.exists(model_path):
        print("[ENHANCER] FSRCNN_x4.pb not found — AI enhancement disabled")
        return
    try:
        sr = cv2.dnn_superres.DnnSuperResImpl_create()
        sr.readModel(model_path)
        sr.setModel("fsrcnn", 4)
        _SR_MODEL = sr
        _SR_AVAILABLE = True
        print("[ENHANCER] FSRCNN x4 model loaded successfully")
    except Exception as e:
        print(f"[ENHANCER] Failed to load SR model: {e}")

_load_model()  # runs at import

def enhance_plate(plate_crop_np: np.ndarray) -> np.ndarray:
    """
    Upscale plate crop 4x using FSRCNN SR.
    Returns enhanced BGR image, or original unchanged if model unavailable.
    Input: grayscale or BGR uint8 numpy array
    """
    if not _SR_AVAILABLE or _SR_MODEL is None:
        # Graceful degradation: return original
        if len(plate_crop_np.shape) == 2:
            return cv2.cvtColor(plate_crop_np, cv2.COLOR_GRAY2BGR)
        return plate_crop_np.copy()
    try:
        # SR requires BGR 3-channel
        if len(plate_crop_np.shape) == 2:
            bgr = cv2.cvtColor(plate_crop_np, cv2.COLOR_GRAY2BGR)
        else:
            bgr = plate_crop_np
        # Minimum size guard (DNN SR can fail on very tiny crops)
        h, w = bgr.shape[:2]
        if w < 20 or h < 10:
            bgr = cv2.resize(bgr, (max(w, 20), max(h, 10)), interpolation=cv2.INTER_CUBIC)
        enhanced = _SR_MODEL.upsample(bgr)
        return enhanced
    except Exception as e:
        print(f"[ENHANCER] SR failed: {e} — returning original")
        return plate_crop_np if len(plate_crop_np.shape) == 3 else cv2.cvtColor(plate_crop_np, cv2.COLOR_GRAY2BGR)
```

---

## 3. Flask API Patch Strategy

**Key constraint**: Do NOT break existing frontend code that reads `plate_text`, `confidence`, `steps`, `owner`, `vehicle`, etc.

**Safe approach** — add new keys, never remove or rename existing:

In `app.py`, after `process_pipeline()` returns and BEFORE `jsonify()`:

```python
from enhancer import enhance_plate
# ... existing pipeline call ...
pipeline_result = process_pipeline(image_np)
plate_crop = pipeline_result["plate_crop"]

# Standard OCR (existing)
plate_text, confidence = extract_text(plate_crop)

# AI Enhancement + dual OCR
enhanced_crop = enhance_plate(plate_crop)
enhanced_b64 = encode_image(enhanced_crop)  # reuse from processor.py

ai_plate_text, ai_confidence = None, 0.0
if enhanced_crop is not plate_crop:  # Only if SR actually ran
    ai_plate_text, ai_confidence = extract_text(enhanced_crop)

# Winner selection
final_text = plate_text
final_conf = confidence
if ai_confidence > confidence and ai_plate_text:
    final_text = ai_plate_text
    final_conf = ai_confidence

response = {
    # EXISTING fields (unchanged)
    "success": True,
    "plate_text": final_text,
    "confidence": final_conf,
    "steps": pipeline_result["steps"],
    # NEW fields
    "enhanced_plate": enhanced_b64,
    "ocr_standard": {"text": plate_text, "confidence": round(confidence * 100, 1)},
    "ocr_enhanced": {"text": ai_plate_text, "confidence": round(ai_confidence * 100, 1)},
    # ... owner/vehicle/flags as before ...
}
```

---

## 4. React Drag Slider Technique

**Pure CSS + Range Input (no library)**:

```jsx
// Clip-path approach — cleanest for image comparison
const [sliderPos, setSliderPos] = useState(50);

<div style={{ position: 'relative', width: '100%', aspectRatio: '4/1' }}>
  {/* Background: CLAHE (before) */}
  <img src={claeBase64} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  
  {/* Foreground: AI Enhanced (after) — clipped */}
  <img 
    src={enhancedBase64}
    style={{
      position: 'absolute', top: 0, left: 0,
      width: '100%', height: '100%', objectFit: 'cover',
      clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
    }}
  />
  
  {/* Divider line */}
  <div style={{
    position: 'absolute', top: 0, bottom: 0,
    left: `${sliderPos}%`, width: '2px',
    background: 'var(--accent)', transform: 'translateX(-50%)'
  }} />
  
  {/* Range input overlay */}
  <input
    type="range" min={0} max={100} value={sliderPos}
    onChange={e => setSliderPos(Number(e.target.value))}
    style={{ position: 'absolute', top: 0, width: '100%', height: '100%', opacity: 0, cursor: 'ew-resize' }}
  />
</div>
```

**Labels**: "◀ Classical" and "AI Enhanced ▶" positioned at left and right edges using absolute positioning.

---

## 5. Dependency Changes

### Critical: opencv-python → opencv-contrib-python

`cv2.dnn_superres` is ONLY in `opencv-contrib-python`. Both packages provide `cv2` and CANNOT coexist.

**requirements.txt changes:**
```diff
-opencv-python==4.10.0.84
+opencv-contrib-python==4.10.0.84
 numpy==1.26.4
```

**Install command:**
```bash
pip uninstall opencv-python -y
pip install opencv-contrib-python==4.10.0.84
```

**IMPORTANT**: `opencv-contrib-python==4.10.0.84` may not be available on PyPI. Fallback: use `opencv-contrib-python-headless==4.10.0.84` or the latest available `4.x` contrib version.

### Model File Download

FSRCNN_x4.pb (recommended, ~40KB):
- Source: https://github.com/opencv/opencv_contrib/tree/master/modules/dnn_superres/models
- Direct: part of the `sr-models` collection — download from the opencv_contrib GitHub releases

EDSR_x4.pb (optional, ~15MB):
- Same source

### No additional pip packages needed for FSRCNN path.

---

## 6. Risks and Mitigations

| Risk | Severity | Mitigation |
|---|---|---|
| `opencv-contrib-python` version not available | HIGH | Use `opencv-contrib-python-headless` or `4.9.x` | 
| EasyOCR binary incompatibility after opencv swap | MEDIUM | Test with `import easyocr` after install; EasyOCR uses torch, not cv2 binary |
| FSRCNN model file not found at runtime | LOW | `os.path.exists()` guard + graceful degradation path |
| SR too slow even on 100px crop | LOW | FSRCNN is <100ms; acceptable. Fallback: skip SR |
| Frontend shows blank panel if `enhanced_plate` absent | MEDIUM | React component checks for field existence before rendering |
| `cv2.dnn_superres` not importable after install | MEDIUM | Try-except at module level; set `_SR_AVAILABLE=False` |

---

## Validation Architecture

Tests to prove Phase 5 is complete:

1. **Python unit test**: `enhance_plate(sample_crop_np)` returns ndarray with shape `(h*4, w*4, 3)` when model is present
2. **Graceful degradation test**: Delete model file → `enhance_plate()` returns original without exception
3. **API test**: `POST /api/process-image` with blurry plate image → response JSON has `enhanced_plate`, `ocr_standard`, `ocr_enhanced` keys
4. **Frontend panel test**: 4 panels render with correct academic labels in the comparison grid
5. **Slider test**: Dragging the range input visually clips/reveals the AI-enhanced image
6. **Confidence badge test**: Standard and AI confidence display with correct color coding
7. **No-model frontend test**: When `enhanced_plate` is absent in response, panels 3+4 show "unavailable" placeholder gracefully

---

*Research completed: 2026-03-31*
*Researcher: gsd-phase-researcher (Phase 5)*

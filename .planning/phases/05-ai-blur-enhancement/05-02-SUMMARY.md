## Plan 05-02: app.py patch + requirements.txt — SUMMARY

**Status:** Complete
**Committed:** Yes (feat(05): Wave 1)

### What was built
1. `backend/app.py` — Added `import enhancer` and replaced the process_image route body with a dual-OCR version:
   - Calls `enhancer.enhance_plate(plate_crop)` after existing pipeline
   - Encodes enhanced crop to base64 (`enhanced_plate_b64`)
   - Runs `ocr_engine.extract_text(enhanced_crop)` when SR model is available
   - Selects higher-confidence text for DB lookup
   - Adds 3 new keys to response: `enhanced_plate`, `ocr_standard`, `ocr_enhanced`
   - All existing keys (`success`, `steps`, `ocr`, `db`) remain unchanged

2. `requirements.txt` — Replaced `opencv-python-headless` with `opencv-contrib-python-headless` (required for `cv2.dnn_superres`). Added comment explaining the conflict.

### Key files
- `backend/app.py` (MODIFIED — route expanded ~55 lines)
- `requirements.txt` (MODIFIED — opencv package swapped)

### Self-Check: PASSED
- `import enhancer` present after `import challan` ✓
- `enhanced_plate` in assembled_dict ✓
- `ocr_standard` and `ocr_enhanced` in assembled_dict ✓
- Existing `ocr` and `db` keys still present (backward compat) ✓
- requirements.txt contains `opencv-contrib-python-headless` ✓
- requirements.txt does NOT contain plain `opencv-python` ✓

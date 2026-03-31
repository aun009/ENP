## Plan 05-01: enhancer.py — SUMMARY

**Status:** Complete
**Committed:** Yes (feat(05): Wave 1)

### What was built
Created `backend/enhancer.py` — a module-level singleton that loads FSRCNN x4 super-resolution model once at import time (following the exact pattern of `ocr_engine.py`). If `backend/models/FSRCNN_x4.pb` is absent, `enhance_plate()` returns the original image unchanged — no exception, no crash.

### Key files
- `backend/enhancer.py` (NEW — 75 lines)

### Self-Check: PASSED
- Module-level `_load_model()` called at import ✓
- `enhance_plate()` converts grayscale→BGR before SR ✓
- Minimum size guard prevents crash on tiny crops ✓
- Graceful degradation returns original BGR when model absent ✓
- `is_available()` returns bool ✓
- All print statements prefixed with `[ENHANCER]` ✓
- No dependency on processor.py or ocr_engine.py ✓

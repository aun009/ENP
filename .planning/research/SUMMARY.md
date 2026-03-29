# Research Summary — ANPR Traffic Enforcement System

## Key Findings

**Stack:** Python 3.10/3.11 + Flask 3.1 + OpenCV 4.10 + EasyOCR 1.7 + pandas 2.2 + **numpy==1.26.4** (pinned — critical)

**Table Stakes:**
- 5-step OpenCV pipeline (grayscale → denoise → sharpen → CLAHE → Haar detection)
- EasyOCR module-level singleton (critical — never per-request)
- Pandas CSV lookup with computed flags (insurance/PUC/DL expiry, blacklist)
- Officer login with webcam photo; challan issuance with printable output
- In-memory session history + stats dashboard

**Watch Out For:**
1. **`numpy==1.26.4` pin** — numpy 2.0+ breaks EasyOCR binary compatibility
2. **Python 3.12** — EasyOCR PyTorch dependency broken; use 3.10 or 3.11
3. **EasyOCR per-request init** — 3–10s latency if initialized in route; must be module-level
4. **Haar Cascade XML missing** — fails silently (returns empty detections, not an error)
5. **Base64 prefix** — `canvas.toDataURL()` includes `data:image/jpeg;base64,` prefix; strip it in JS before POST
6. **CORS** — must enable `flask-cors` before any routes; frontend is separate origin
7. **getUserMedia HTTPS** — only works on localhost or HTTPS; file-upload fallback required
8. **Camera stream** — must be stopped before re-opening (officer photo ↔ vehicle scan)
9. **Empty Haar result** — `plates[0]` crashes if empty; always check `len(plates) > 0`
10. **fastNlMeansDenoising slow** — resize to 640px width before pipeline

---

## Technical Decisions Confirmed by Research

| Decision | Confidence | Notes |
|---|---|---|
| EasyOCR over Tesseract | HIGH | Better accuracy on Indian plates; no training needed |
| `haarcascade_russian_plate_number.xml` | MEDIUM | Better than US plate cascade for Indian dimensions |
| GPU=False (CPU-only) | HIGH | Avoids CUDA setup; acceptable speed for demo |
| JPEG quality 80 for base64 | HIGH | ~30% smaller with imperceptible quality loss |
| Resize to 640px before pipeline | HIGH | Prevents 3–8s denoising on HD images |
| Module-level EasyOCR singleton | HIGH | Architectural necessity, not optimization |
| Pandas CSV with module-level cache | MEDIUM | Sufficient for 10-row demo dataset |

---

## Indian Traffic Context

- **Plate format:** `MH 12 AB 1234` — 2 letters + 2 digits + 1-2 letters + 4 digits
- **Validation regex:** `/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}$/`
- **MV Act 2019 key fines:** Signal jumping ₹1,000–₹5,000, No helmet ₹1,000, Drunk driving ₹10,000, Expired PUC ₹10,000, Expired insurance ₹2,000
- **Required documents:** RC, DL, Insurance (MITP), PUC certificate
- **Mock DB:** 10 Pune-area records with varied statuses (valid, expired insurance, expired PUC, repeat offender, blacklisted)

---

## Build Order Recommendation

```
Phase 1 — Backend Foundation
  vehicles.csv → database.py → challan.py → processor.py → ocr_engine.py

Phase 2 — Flask API Layer
  app.py (all 4 routes) + error handling + CORS

Phase 3 — Frontend
  index.html shell → style.css design system → camera.js →
  ui.js DOM helpers → app.js API integration

Phase 4 — Integration & Polish
  Round-trip testing → edge cases → animations → print CSS → stats dashboard
```

---

## Research Files

- [STACK.md](.planning/research/STACK.md) — Library versions, integration patterns, compatibility matrix
- [FEATURES.md](.planning/research/FEATURES.md) — Feature categories, MV Act 2019 fines, plate formats
- [ARCHITECTURE.md](.planning/research/ARCHITECTURE.md) — Component structure, data flow, API contract
- [PITFALLS.md](.planning/research/PITFALLS.md) — 20+ specific pitfalls with fixes and prevention strategies

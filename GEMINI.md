<!-- GSD:project-start source:PROJECT.md -->
## Project

**Blur Image Enhancement in Vehicle Number Plate Recognition (ANPR)**

A full-stack web application for traffic officers to scan vehicle number plates in the field using a webcam, run a real-time 5-step image enhancement pipeline (grayscale → denoise → sharpen → CLAHE → Haar detection), extract plate text via EasyOCR, and instantly retrieve the owner's vehicle details, document validity, and violation history from a mock database. Officers can issue digital challans, view session history, and see a statistics dashboard — all from a browser-based UI with no external services required.

**Academic context:** B.Tech project for G H Raisoni College of Engineering and Management, Pune — Electronics & Telecommunication, 2025-2026.
**Team:** Kiran Sutar (A-32), Mallinath Mudugule (A-34), Prachi Ghogare (A-46), Trimurti Mudugule (B-69).

**Core Value:** An officer points a webcam at a blurry number plate and within seconds sees the owner's identity, vehicle documents, and violation history — and can issue a challan on the spot.

### Constraints

- **Tech Stack:** Python 3.x + Flask + OpenCV + EasyOCR + Pandas — mandated by college review; no alternatives.
- **No GPU:** EasyOCR CPU-only — avoids CUDA/GPU setup on lab machines.
- **File-based storage:** Pandas CSV only — no database setup required on demo machines.
- **CORS:** Must be enabled — frontend and backend run on different origins (file:// or localhost:PORT vs localhost:5000).
- **No build step:** Frontend must be plain HTML/CSS/JS with no npm/webpack — must open directly in a browser.
- **Haar Cascade XML:** Must be manually downloaded — cannot be bundled (large binary, OpenCV license).
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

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
## Key Integration Patterns
### Flask Base64 Image Handling
### EasyOCR Singleton Pattern (**CRITICAL**)
# ocr_engine.py — initialize at MODULE LEVEL, not inside any function
### Flask CORS Configuration
### In-Memory Session History
# app.py — module-level list (clears on server restart — acceptable)
## OpenCV Configuration
### Haar Cascade for Plate Detection
### CLAHE Parameters
# clipLimit=2.0 prevents noise amplification
# tileGridSize=(8,8) optimal for plate-sized localized contrast
### Denoising Performance Note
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
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->

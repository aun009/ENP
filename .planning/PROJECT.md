# Blur Image Enhancement in Vehicle Number Plate Recognition (ANPR)

## What This Is

A full-stack web application for traffic officers to scan vehicle number plates in the field using a webcam, run a real-time 5-step image enhancement pipeline (grayscale → denoise → sharpen → CLAHE → Haar detection), extract plate text via EasyOCR, and instantly retrieve the owner's vehicle details, document validity, and violation history from a mock database. Officers can issue digital challans, view session history, and see a statistics dashboard — all from a browser-based UI with no external services required.

**Academic context:** B.Tech project for G H Raisoni College of Engineering and Management, Pune — Electronics & Telecommunication, 2025-2026.
**Team:** Kiran Sutar (A-32), Mallinath Mudugule (A-34), Prachi Ghogare (A-46), Trimurti Mudugule (B-69).

## Core Value

An officer points a webcam at a blurry number plate and within seconds sees the owner's identity, vehicle documents, and violation history — and can issue a challan on the spot.

## Requirements

### Validated

(None yet — ship to validate)

### Active

**Backend (Flask API)**
- [ ] `POST /api/process-image` — decode base64 image, run 5-step OpenCV pipeline, run EasyOCR, do Pandas DB lookup, return full JSON result including intermediate images
- [ ] `POST /api/issue-challan` — append challan record to `challans.csv` with auto-generated `MH-YYYY-NNNNN` ID
- [ ] `GET /api/history` — return all scans from current in-memory session list
- [ ] `GET /api/stats` — return aggregated session statistics
- [ ] CORS enabled via `flask-cors`
- [ ] `challans.csv` auto-created with headers if not present

**Image Processing Pipeline (processor.py)**
- [ ] Step 1: Grayscale conversion (`cv2.cvtColor`)
- [ ] Step 2: Noise reduction (`cv2.fastNlMeansDenoising`)
- [ ] Step 3: Sharpening via filter2D kernel
- [ ] Step 4: CLAHE contrast enhancement
- [ ] Step 5: Haar Cascade plate detection (`haarcascade_russian_plate_number.xml`)
- [ ] Each step image returned as base64-encoded JPEG
- [ ] Plate crop returned as separate base64 image

**OCR Engine (ocr_engine.py)**
- [ ] EasyOCR reader initialized once at module level (not per-request)
- [ ] Extract best-confidence result, clean to `[A-Z0-9 ]`, return text + confidence %

**Database (database.py + vehicles.csv)**
- [ ] Pandas-based lookup by plate string (case-insensitive, trimmed)
- [ ] Return owner info, vehicle info, violations list, computed flags
- [ ] Flags: `insurance_expired`, `puc_expired`, `license_expired`, `repeat_offender` (3+ pending), `blacklisted`
- [ ] `vehicles.csv` with 10+ pre-populated records (varied statuses)

**Challan Logic (challan.py)**
- [ ] Sequential challan ID generation (`MH-YYYY-NNNNN`)
- [ ] Append to `challans.csv` via Pandas

**Frontend**
- [ ] Officer login modal (full-screen, non-dismissible) — name, badge, station, webcam photo capture
- [ ] Officer photo required before enabling "Start Session" button
- [ ] Officer info + circular avatar shown in header after login
- [ ] Live webcam preview in scan area + file upload fallback
- [ ] "Capture" button sends base64 frame to backend
- [ ] Processing spinner + progress bar shown while API call is in flight
- [ ] 5-step image cards displayed with 500ms staggered `fadeInUp` animation, glow border on active, ✅ on complete
- [ ] Plate text displayed in `Roboto Mono` bold with confidence gauge (circular, color-coded: green ≥90%, yellow 70–89%, red <70%)
- [ ] Owner card: photo, name, age, address, license details, validity badge
- [ ] Vehicle card: make/model/year/color, insurance & PUC validity with ✅/❌
- [ ] Violations table: date, type, fine, status (Paid/Pending)
- [ ] Flag alerts: red badges for expired docs, orange badge for repeat offender, full-screen red overlay + sound for blacklisted
- [ ] Indian plate format validation (`/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}$/`) with manual entry fallback
- [ ] Challan issuance slide-up form with violation type dropdown (8 types with auto-filled fines)
- [ ] POST challan → display success with challan ID
- [ ] Printable challan card (`@media print` hides everything except `#challan-card`)
- [ ] Session history sidebar — each scan slides in from left, shows plate + timestamp + thumbnail
- [ ] Statistics dashboard (second tab): top-stats bar, violations bar chart, recent activity log
- [ ] Dark theme: `#0F172A` background, `#3B82F6` accent, full design token set
- [ ] Google Fonts: `Inter` for UI, `Roboto Mono` for plate text
- [ ] Camera permission denied → friendly error + file upload fallback (no silent failures)

### Out of Scope

- Real-time video streaming / continuous plate scanning — too complex for academic demo; capture-on-demand is sufficient
- Backend database (SQL/NoSQL) — Pandas CSV is sufficient and matches the project's academic constraints
- User authentication / multi-officer sessions — single session officer login meets requirements
- Cloud deployment — runs on localhost only
- Mobile-responsive layout (below 768px) — traffic officers use laptops/tablets in field scenarios
- GPU inference — EasyOCR runs CPU-only (`gpu=False`) to avoid CUDA setup dependency

## Context

- **Academic project:** Must use the exact tech stack specified in the college review (Python, OpenCV, Haar Cascade, EasyOCR, Pandas). No substitutions.
- **Haar Cascade:** `haarcascade_russian_plate_number.xml` performs better on Indian plates than the default `haarcascade_licence_plate_rus_16stages.xml`. Must be downloaded from the OpenCV GitHub repo and placed in `backend/models/`.
- **EasyOCR startup:** First request after server start will be slow (~5–10s) while EasyOCR loads models; subsequent requests are fast. This is expected behaviour.
- **Indian plate format:** `MH 12 AB 1234` — state code + district + series letters + number. Validation regex: `/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}$/`.
- **Demo vehicles:** 10 pre-seeded records with varied states — some with expired insurance, expired PUC, repeat offenders, and one blacklisted vehicle — for effective demonstration.
- **Frontend served separately:** HTML/CSS/JS files opened directly in browser (or via VS Code Live Server). Flask API is separate on port 5000.

## Constraints

- **Tech Stack:** Python 3.x + Flask + OpenCV + EasyOCR + Pandas — mandated by college review; no alternatives.
- **No GPU:** EasyOCR CPU-only — avoids CUDA/GPU setup on lab machines.
- **File-based storage:** Pandas CSV only — no database setup required on demo machines.
- **CORS:** Must be enabled — frontend and backend run on different origins (file:// or localhost:PORT vs localhost:5000).
- **No build step:** Frontend must be plain HTML/CSS/JS with no npm/webpack — must open directly in a browser.
- **Haar Cascade XML:** Must be manually downloaded — cannot be bundled (large binary, OpenCV license).

## Key Decisions

| Decision | Rationale | Outcome |
|---|---|---|
| EasyOCR over Tesseract | Better accuracy on Indian number plates out-of-the-box; no training required | — Pending |
| Pandas CSV over SQLite | Simpler setup for academic demo; matches project spec explicitly | — Pending |
| Haar Cascade `haarcascade_russian_plate_number.xml` | More accurate for Indian plate dimensions vs default US cascade | — Pending |
| Single-file Flask (`app.py`) with module imports | Keeps entry point simple while code stays organized in separate files | — Pending |
| In-memory session history | No persistence needed; demo is per-session; avoids storage complexity | — Pending |
| `flask-cors` blanket enable | Dev/demo convenience; no security concern on localhost | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-29 after initialization*

# ROADMAP — ANPR Blur Image Enhancement in Vehicle Number Plate Recognition

**Project:** Blur Image Enhancement in Vehicle Number Plate Recognition (ANPR)
**Milestone:** v1.0 — Full academic demo
**Granularity:** Coarse (4 phases)
**Total Requirements:** 66 v1 requirements fully mapped

---

## Phase 1 — Backend Core: Data, Pipeline & OCR

**Goal:** Build and validate all Python backend modules in isolation — database, image processing pipeline, OCR engine, and challan logic — so the Flask API layer has fully-tested components to wire up.

**Requirements:**
- INFRA-03, INFRA-04 (vehicles.csv, challans.csv)
- PIPE-01–08 (full 5-step OpenCV pipeline)
- OCR-01–04 (EasyOCR singleton + text extraction)
- DB-01–05 (Pandas lookup + flag computation)
- CHLN-01–04 (challan ID generation + CSV append)

**Plans:**
1. `vehicles.csv` + `challans.csv` — Create mock database with 10+ records covering all status combinations (valid, expired insurance, expired PUC, repeat offender, blacklisted)
2. `processor.py` — Implement 5-step OpenCV pipeline: grayscale → denoise → sharpen → CLAHE → Haar Cascade detection; each step returns base64 JPEG; handle empty plate detection gracefully
3. `ocr_engine.py` — EasyOCR singleton initialized at module level; extract best-confidence result; clean to `[A-Z0-9]`; return `{text, confidence, raw}`
4. `database.py` — Pandas-based lookup; normalize case/spaces; compute all 5 flags from expiry dates + pending violations count
5. `challan.py` — Sequential `MH-YYYY-NNNNN` ID generation; safe CSV append with header creation if file missing

**Success Criteria:**
1. `process_pipeline(image_np)` returns dict with 5 base64 step images and `plate_crop` (or None)
2. `extract_text(plate_crop_np)` returns plate text string and confidence float for a valid plate image
3. `lookup("MH 12 AB 1234")` returns full owner/vehicle/flags dict
4. `lookup("XX 99 ZZ 0000")` returns `None` (not found)
5. `issue_challan({...})` writes a row to `challans.csv` and returns a valid `MH-YYYY-NNNNN` ID
6. All 10+ `vehicles.csv` records cover at least: 1 clean, 1 expired insurance, 1 expired PUC, 1 repeat offender, 1 blacklisted

**UI Hint:** no

---

## Phase 2 — Flask API Layer

**Goal:** Wire all backend modules into 4 Flask routes with proper error handling, CORS, request validation, and in-memory session tracking — producing a testable HTTP API.

**Requirements:**
- INFRA-01, INFRA-02 (Flask + CORS)
- PIPE-01 (POST /api/process-image route)
- HIST-01, HIST-02 (GET /api/history)
- STAT-01 (GET /api/stats)
- Full error handling for all edge cases (bad image, no plate, not in DB)

**Plans:**
1. `app.py` setup — Flask init, CORS, MAX_CONTENT_LENGTH=16MB, module-level SCAN_HISTORY list and SESSION_STATS dict, import all backend modules
2. `POST /api/process-image` route — decode base64 (strip prefix), call pipeline, call OCR, call DB lookup, build and return full JSON response; handle all failure paths
3. `POST /api/issue-challan` route — validate request body, call challan module, update SESSION_STATS, return challan_id
4. `GET /api/history` and `GET /api/stats` routes — return SCAN_HISTORY and SESSION_STATS as JSON
5. `requirements.txt` — pin all dependencies including `numpy==1.26.4`

**Success Criteria:**
1. `curl -X POST localhost:5000/api/process-image -H "Content-Type: application/json" -d '{"image":"<valid base64>"}' ` returns JSON with `success: true` and all 5 step images
2. Sending an invalid image returns `{"success": false, "error": "..."}` (no 500 crash)
3. `GET /api/history` returns `{"scans": []}` initially, then populated entries after POST calls
4. `GET /api/stats` returns all 6 stat fields
5. No CORS errors when called from `fetch()` in a browser (test in browser console)
6. `POST /api/issue-challan` returns `{"success": true, "challan_id": "MH-YYYY-NNNNN"}`

**UI Hint:** no

---

## Phase 3 — Frontend: Officer Login, Camera, Scan UI & Results

**Goal:** Build the complete frontend single-page application — officer login modal with webcam, live camera feed, backend integration, processing visualization, and full result display (owner card, vehicle card, violations table, flag alerts).

**Requirements:**
- OFCR-01–05 (officer login modal + webcam photo + header)
- CAM-01–04 (webcam capture + file upload fallback)
- VIZ-01–04 (processing spinner, 5-step card animation)
- CONF-01–02 (confidence gauge)
- CARD-01–06 (owner + vehicle cards)
- VIOL-01–02 (violations table)
- FLAG-01–05 (flag badge + blacklist overlay)
- UX-01–03 (dark theme, Google Fonts, no empty cards)

**Plans:**
1. `index.html` shell + `style.css` full design system — HTML structure (header, sidebar, main tabs, modal), CSS custom properties (all color tokens), Inter + Roboto Mono fonts, responsive grid layout
2. `camera.js` — officer photo webcam capture; vehicle scan webcam capture; stream start/stop; getUserMedia error handling + file upload fallback reveal
3. Officer login modal — DOM validation (Start Session disabled until photo captured); store officer info in module variables; populate header avatar + name + badge after login
4. `ui.js` DOM helpers + result rendering — `renderPlateResult()`, `renderOwnerCard()`, `renderVehicleCard()`, `renderViolationsTable()`, `renderFlags()`, confidence gauge (CSS conic-gradient), staggered step cards
5. `app.js` API integration — `processImage()` fetch call; `showProcessingUI()` spinner; `animateSteps()` 500ms stagger; blacklist full-screen overlay; add scan to SCAN_HISTORY display; manual plate entry fallback

**Success Criteria:**
1. Officer login modal appears on load and cannot be dismissed without completing all fields + photo
2. After login, officer avatar, name and badge appear in the header
3. Webcam preview starts; clicking Capture sends a base64 frame to the backend and renders all results
4. File upload fallback works when camera is blocked
5. 5 step images animate in with 500ms stagger; active step glows blue; completed steps show ✅
6. Confidence gauge is green/yellow/red based on OCR confidence value
7. Owner card shows photo, name, age, address, license — vehicle card shows make/model/insurance/PUC status
8. Expired docs show red ❌ badges; blacklisted vehicle shows full-screen red overlay
9. "Vehicle Not Found" state shows when DB returns null

**UI Hint:** yes

---

## Phase 4 — Challan Issuance, Print, Sidebar History & Stats Dashboard

**Goal:** Complete the officer workflow — challan issuance form with slide-up panel, printable challan card, session history sidebar, and statistics dashboard tab. Final polish (animations, transitions) applied throughout.

**Requirements:**
- FORM-01–05 (challan issuance slide-up form)
- PRNT-01–03 (printable challan card)
- SIDE-01–03 (sidebar history with slide-in animation)
- DASH-01–04 (stats dashboard tab)
- UX-03 (no empty states anywhere)

**Plans:**
1. Challan form panel — slide-up CSS animation triggered by "Issue Challan" button; 8-item violation dropdown with auto-fill fines; notes textarea; Confirm/Cancel; POST to `/api/issue-challan`; show challan ID on success
2. Printable challan card — `#challan-card` DOM element populated after issuance; `@media print` CSS isolation; Maharashtra Traffic Police formatted layout with all required fields
3. Session history sidebar — `addToHistory()` function; slide-in animation; thumbnail, plate, timestamp, flag pills; scan number counter
4. Statistics dashboard tab — tab switching between Scan and Stats views; stats bar with 5 counters; CSS bar chart for violations by type; timestamped activity log; update counters after each scan/challan
5. Final polish — micro-animations throughout (hover states, transitions); plate text "draw-in" animation; README.md with setup instructions including Haar XML download URL

**Success Criteria:**
1. "Issue Challan" button opens a slide-up panel; selecting violation type auto-fills the fine amount
2. Confirming issue calls `/api/issue-challan` and shows a success card with challan ID
3. "Print Challan" triggers `window.print()` with only the challan card visible
4. Each scan adds an entry to the sidebar within 100ms of result render; entries animate from left
5. Stats dashboard tab shows live-updating counters matching the scans and challans issued in the session
6. Violations bar chart updates after each scan
7. All interactive elements have smooth hover/transition states (no abrupt jumps)
8. Running `python app.py` and opening `index.html` produces a fully working demo with no console errors

---

## Requirement Traceability (Final)

| Requirement | Phase |
|---|---|
| INFRA-01, INFRA-02 | Phase 2 |
| INFRA-03, INFRA-04 | Phase 1 |
| PIPE-01–08 | Phase 1 |
| OCR-01–04 | Phase 1 |
| DB-01–05 | Phase 1 |
| CHLN-01–04 | Phase 2 |
| HIST-01–02 | Phase 2 |
| STAT-01 | Phase 2 |
| OFCR-01–05 | Phase 3 |
| CAM-01–04 | Phase 3 |
| VIZ-01–04 | Phase 3 |
| CONF-01–02 | Phase 3 |
| CARD-01–06 | Phase 3 |
| VIOL-01–02 | Phase 3 |
| FLAG-01–05 | Phase 3 |
| FORM-01–05 | Phase 4 |
| PRNT-01–03 | Phase 4 |
| SIDE-01–03 | Phase 4 |
| DASH-01–04 | Phase 4 |
| UX-01–03 | Phase 3–4 |

**Coverage:** 66 / 66 v1 requirements mapped ✓

---

## Phase Summary

| # | Phase | Goal | Requirements | Plans |
|---|---|---|---|---|
| 1 | Backend Core | Python modules: data, pipeline, OCR, challan | INFRA-03/04, PIPE-01–08, OCR-01–04, DB-01–05, CHLN-01–04 | 5 |
| 2 | Flask API Layer | 4 HTTP routes, CORS, error handling, session state | INFRA-01/02, HIST-01–02, STAT-01 | 5 |
| 3 | Frontend: Scan UI | Officer login, webcam, results display, flags | OFCR-01–05, CAM-01–04, VIZ-01–04, CONF-01–02, CARD-01–06, VIOL-01–02, FLAG-01–05, UX-01–03 | 5 |
| 4 | Challan & Dashboard | Challan form, print, sidebar history, stats | FORM-01–05, PRNT-01–03, SIDE-01–03, DASH-01–04 | 5 |

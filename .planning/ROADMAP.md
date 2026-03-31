# Roadmap: Blur Image Enhancement in Vehicle Number Plate Recognition (ANPR)

## Overview

Build a full-stack ANPR web application in 5 phases: first laying the Python backend foundation (CSV data, OpenCV pipeline, EasyOCR, Pandas lookup, challan logic), then wiring it into a Flask HTTP API, then building the complete frontend (officer login, webcam capture, result visualization), completing the officer workflow (challan issuance, printable output, session history, stats dashboard), and finally adding AI-based blur enhancement with before/after visual comparison to prove the project thesis.

## Phases

- [x] **Phase 1: Backend Core** - Python modules: CSV data, 5-step OpenCV pipeline, EasyOCR, Pandas lookup, challan logic (completed 2026-03-29)
- [x] **Phase 2: Flask API Layer** - 4 HTTP routes, CORS, error handling, in-memory session state (completed 2026-03-29)
- [x] **Phase 3: Frontend Scan UI** - Officer login modal, webcam capture, result display, flag alerts (completed 2026-03-29)
- [x] **Phase 4: Challan and Dashboard** - Challan form, printable output, sidebar history, stats dashboard (completed 2026-03-29)
- [ ] **Phase 5: AI Blur Enhancement** - Real-ESRGAN/DNN super-resolution backend, dual OCR comparison, 4-panel before/after UI grid with drag slider

## Phase Details

### Phase 1: Backend Core
**Goal**: Build and validate all Python backend modules in isolation — database, image processing pipeline, OCR engine, and challan logic — so the Flask API layer has fully-tested components to wire up.
**Depends on**: Nothing (first phase)
**Requirements**: INFRA-03, INFRA-04, PIPE-01, PIPE-02, PIPE-03, PIPE-04, PIPE-05, PIPE-06, PIPE-07, PIPE-08, OCR-01, OCR-02, OCR-03, OCR-04, DB-01, DB-02, DB-03, DB-04, DB-05, CHLN-01, CHLN-02, CHLN-03, CHLN-04
**Success Criteria** (what must be TRUE):
  1. `process_pipeline(image_np)` returns a dict with 5 base64 step images and `plate_crop` (or None if no plate detected)
  2. `extract_text(plate_crop_np)` returns plate text string and confidence float for a valid plate image
  3. `lookup("MH 12 AB 1234")` returns full owner/vehicle/flags dict with all 5 computed flags
  4. `lookup("XX 99 ZZ 0000")` returns `None` (not found path works cleanly)
  5. `issue_challan({...})` appends a row to `challans.csv` and returns a valid `MH-YYYY-NNNNN` challan ID
  6. `vehicles.csv` has 10+ records covering: clean, expired insurance, expired PUC, repeat offender (3+ pending), and blacklisted
**Plans**: 5 plans
**UI hint**: no

Plans:
- [x] 01-01: vehicles.csv and challans.csv — mock database with 10+ diverse records
- [x] 01-02: processor.py — 5-step OpenCV pipeline with base64 output per step
- [x] 01-03: ocr_engine.py — EasyOCR module-level singleton and text extraction
- [x] 01-04: database.py — Pandas lookup with 5-flag computation
- [x] 01-05: challan.py — sequential ID generation and safe CSV append

### Phase 2: Flask API Layer
**Goal**: Wire all backend modules into 4 Flask routes with proper error handling, CORS, request validation, and in-memory session tracking — producing a testable HTTP API.
**Depends on**: Phase 1
**Requirements**: INFRA-01, INFRA-02, PIPE-01, HIST-01, HIST-02, STAT-01
**Success Criteria** (what must be TRUE):
  1. POST to `/api/process-image` with a valid base64 image returns JSON with `success: true` and all 5 step images
  2. Sending a malformed or empty image returns `{"success": false, "error": "..."}` — no 500 crash
  3. GET `/api/history` returns `{"scans": []}` initially and populates correctly after POST calls
  4. GET `/api/stats` returns all 6 stat fields (total_scans, violations_issued, expired_docs_found, blacklisted_found, clean_records, top_violation)
  5. No CORS errors when called from `fetch()` in a browser on a different origin
  6. POST `/api/issue-challan` returns `{"success": true, "challan_id": "MH-YYYY-NNNNN"}`
**Plans**: 5 plans
**UI hint**: no

Plans:
- [x] 02-01: app.py setup — Flask init, CORS, payload limit, session history and stats globals
- [x] 02-02: POST /api/process-image route — full pipeline orchestration with all error paths
- [x] 02-03: POST /api/issue-challan route — validate, call challan module, update stats
- [x] 02-04: GET /api/history and GET /api/stats routes
- [x] 02-05: requirements.txt with pinned dependencies including numpy==1.26.4

### Phase 3: Frontend Scan UI
**Goal**: Build the complete frontend single-page application — officer login modal with webcam, live camera feed, backend integration, processing visualization, and full result display including owner card, vehicle card, violations table, and flag alerts.
**Depends on**: Phase 2
**Requirements**: OFCR-01, OFCR-02, OFCR-03, OFCR-04, OFCR-05, CAM-01, CAM-02, CAM-03, CAM-04, VIZ-01, VIZ-02, VIZ-03, VIZ-04, CONF-01, CONF-02, CARD-01, CARD-02, CARD-03, CARD-04, CARD-05, CARD-06, VIOL-01, VIOL-02, FLAG-01, FLAG-02, FLAG-03, FLAG-04, FLAG-05, UX-01, UX-02, UX-03
**Success Criteria** (what must be TRUE):
  1. Officer login modal appears on load and cannot be dismissed without all fields filled and photo captured
  2. After login, officer avatar, name, and badge appear in header for the session
  3. Webcam preview starts; clicking Capture sends base64 to backend and renders all results (steps, plate, owner, vehicle, violations, flags)
  4. File upload fallback works when camera is blocked or permission denied
  5. 5 step images animate with 500ms stagger; active step glows blue; completed steps show green checkmark
  6. Expired docs show red badges; blacklisted vehicle triggers full-screen red overlay
  7. Vehicle not found in DB shows a styled empty state (no blank areas)
**Plans**: 5 plans
**UI hint**: yes

Plans:
- [x] 03-01: index.html shell and style.css full dark theme design system
- [x] 03-02: camera.js — webcam capture, stream management, getUserMedia error handling
- [x] 03-03: Officer login modal — DOM validation, photo gate, session start, header population
- [x] 03-04: ui.js — render cards, confidence gauge, staggered step animations, flag alerts
- [x] 03-05: app.js — API integration, processing spinner, result pipeline, blacklist overlay

### Phase 4: Challan and Dashboard
**Goal**: Complete the officer workflow — challan issuance form with slide-up panel, printable challan card, session history sidebar, and statistics dashboard tab. Final polish applied throughout.
**Depends on**: Phase 3
**Requirements**: FORM-01, FORM-02, FORM-03, FORM-04, FORM-05, PRNT-01, PRNT-02, PRNT-03, SIDE-01, SIDE-02, SIDE-03, DASH-01, DASH-02, DASH-03, DASH-04
**Success Criteria** (what must be TRUE):
  1. Issue Challan button opens slide-up panel; selecting violation type auto-fills fine amount from 8 preset violations
  2. Confirming issue calls backend and shows success card with challan ID
  3. Print Challan triggers window.print() with only the challan card visible (everything else hidden)
  4. Each completed scan adds an entry to the sidebar within 100ms; entries animate from left
  5. Stats dashboard tab shows live-updating counters matching scans and challans issued in session
  6. Violations bar chart updates after each scan
**Plans**: 5 plans
**UI hint**: yes

Plans:
- [x] 04-01: Challan slide-up form — 8 violation types, auto-fill fines, POST to backend, success display
- [x] 04-02: Printable challan card — #challan-card element, @media print CSS isolation
- [x] 04-03: Session history sidebar — addToHistory, slide-in animation, thumbnails, flag pills
- [x] 04-04: Statistics dashboard tab — tab switching, counters, CSS bar chart, activity log
- [x] 04-05: Final polish — micro-animations, hover states, README with setup instructions

### Phase 5: AI Blur Enhancement
**Goal**: Integrate a lightweight AI deblurring/super-resolution model (Real-ESRGAN ONNX or OpenCV DNN SR) into the backend as a post-processing step on the detected plate crop, run dual OCR (standard vs AI-enhanced), and add a 4-panel before/after comparison UI with a drag slider — proving the project thesis that AI enhancement yields higher OCR accuracy on blurred plates.
**Depends on**: Phase 2 (Flask API), Phase 3 (Frontend)
**Requirements**: AIEN-01, AIEN-02, AIEN-03, AIEN-04, AIEN-05, AIEN-06, COMP-01, COMP-02, COMP-03, COMP-04, COMP-05, DEMO-01, DEMO-02, DEMO-03
**Success Criteria** (what must be TRUE):
  1. `enhance_plate(crop)` returns an upscaled BGR image ≥2× input dimensions without crashing when model is present
  2. When model file is missing, `enhance_plate(crop)` returns the original image unchanged (no exception)
  3. `POST /api/process-image` response JSON includes `enhanced_plate`, `ocr_standard`, and `ocr_enhanced` fields
  4. The frontend shows a 4-panel comparison grid with labels: "Input (Blurred)" / "Classical Enhancement" / "AI Deblurring" / "OCR Output"
  5. The before/after drag slider allows visual comparison between CLAHE and AI-enhanced outputs
  6. Both OCR confidence badges (standard and AI) display correct color coding (green/yellow/red)
  7. If no `enhanced_plate` field is in the API response, the comparison section degrades gracefully (no blank panel, no JS error)
**Plans**: 4 plans
**UI hint**: yes

Plans:
- [ ] 05-01: enhancer.py — Real-ESRGAN ONNX loader with OpenCV DNN SR fallback and graceful degradation
- [ ] 05-02: app.py patch — add enhanced_plate + dual OCR fields to /api/process-image response
- [ ] 05-03: EnhancementComparison.jsx — 4-panel grid with drag slider and dual confidence badges
- [ ] 05-04: README update — model download guide + academic demo screenshot instructions

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Backend Core | 5/5 | Complete    | 2026-03-29 |
| 2. Flask API Layer | 5/5 | Complete    | 2026-03-29 |
| 3. Frontend Scan UI | 5/5 | Complete    | 2026-03-29 |
| 4. Challan and Dashboard | 5/5 | Complete    | 2026-03-29 |
| 5. AI Blur Enhancement | 0/4 | Not Started | — |

# Requirements: ANPR — Blur Image Enhancement in Vehicle Number Plate Recognition

**Defined:** 2026-03-29
**Core Value:** An officer points a webcam at a blurry number plate and within seconds sees the owner's identity, vehicle documents, and violation history — and can issue a challan on the spot.

## v1 Requirements

### Backend Infrastructure

- [ ] **INFRA-01**: Flask app starts on `localhost:5000` with CORS enabled for all origins
- [ ] **INFRA-02**: All routes return JSON with consistent `success` field
- [ ] **INFRA-03**: `vehicles.csv` is pre-populated with 10+ mock records covering valid, expired, repeat-offender, and blacklisted statuses
- [ ] **INFRA-04**: `challans.csv` is auto-created with headers if it doesn't exist on first challan

### Image Processing Pipeline

- [ ] **PIPE-01**: System accepts a base64-encoded JPEG image via `POST /api/process-image` and returns a structured JSON response
- [ ] **PIPE-02**: Step 1 — image is converted to grayscale using `cv2.cvtColor`
- [ ] **PIPE-03**: Step 2 — noise is reduced using `cv2.fastNlMeansDenoising` (h=10, templateWindowSize=7)
- [ ] **PIPE-04**: Step 3 — image is sharpened using `cv2.filter2D` with the standard sharpening kernel
- [ ] **PIPE-05**: Step 4 — contrast is enhanced using CLAHE (`clipLimit=2.0, tileGridSize=(8,8)`)
- [ ] **PIPE-06**: Step 5 — plate region is detected using Haar Cascade (`haarcascade_russian_plate_number.xml`) with bounding box drawn
- [ ] **PIPE-07**: All 5 step images are returned as base64-encoded JPEGs in a single JSON response
- [ ] **PIPE-08**: If no plate is detected, response returns `success: false` with an appropriate error message

### OCR Engine

- [ ] **OCR-01**: EasyOCR `Reader` is initialized once at module level, not per request
- [ ] **OCR-02**: OCR runs on the cropped plate region only (not full image)
- [ ] **OCR-03**: Best-confidence result is selected; text is cleaned to `[A-Z0-9 ]` characters only
- [ ] **OCR-04**: Response includes plate text and confidence percentage (0–100)

### Database & Lookup

- [ ] **DB-01**: Plate text is looked up in `vehicles.csv` (case-insensitive, whitespace-normalized)
- [ ] **DB-02**: Lookup returns owner info (name, age, address, photo URL, license details)
- [ ] **DB-03**: Lookup returns vehicle info (type, make, model, year, color, registration date)
- [ ] **DB-04**: Lookup computes and returns flags: `insurance_expired`, `puc_expired`, `license_expired`, `repeat_offender` (3+ pending violations), `blacklisted`
- [ ] **DB-05**: If plate is not in DB, response returns `vehicle: null, owner: null, flags: { not_found: true }`

### Challan System

- [ ] **CHLN-01**: `POST /api/issue-challan` accepts plate, owner, violation type, fine amount, officer details and timestamp
- [ ] **CHLN-02**: A unique challan ID is generated in format `MH-YYYY-NNNNN` (sequential within year)
- [ ] **CHLN-03**: Challan record is appended to `challans.csv` using Pandas
- [ ] **CHLN-04**: Response returns the generated `challan_id`

### Session History & Stats

- [ ] **HIST-01**: `GET /api/history` returns all scans from the current in-memory session list
- [ ] **HIST-02**: Each history entry includes: id, plate text, owner name, timestamp, flags array, thumbnail (base64)
- [ ] **STAT-01**: `GET /api/stats` returns: total scans, violations issued, expired docs found, blacklisted found, clean records, top violation type

### Officer Login (Frontend)

- [ ] **OFCR-01**: A full-screen non-dismissible modal appears on first page load
- [ ] **OFCR-02**: Modal collects officer name, badge number, and station
- [ ] **OFCR-03**: Officer photo is captured from webcam within the modal
- [ ] **OFCR-04**: "Start Session" button is disabled until officer photo has been captured
- [ ] **OFCR-05**: After login, officer name, badge, and circular avatar photo appear permanently in the header

### Camera & Image Input

- [ ] **CAM-01**: Live webcam preview is shown in the scan area using `getUserMedia`
- [ ] **CAM-02**: "Capture" button grabs a frame from the webcam and sends it to the backend as base64 (prefix stripped)
- [ ] **CAM-03**: File upload button provides fallback for when camera is unavailable
- [ ] **CAM-04**: If camera permission is denied, a friendly error message is shown and file upload is revealed

### Processing Visualization (Frontend)

- [ ] **VIZ-01**: While API call is in progress, a spinner and progress bar are shown
- [ ] **VIZ-02**: The 5 step images are displayed as cards with staggered 500ms `fadeInUp` animation
- [ ] **VIZ-03**: The currently-processing step card has a blue glowing border; completed steps show a green ✅
- [ ] **VIZ-04**: Plate text is displayed in `Roboto Mono` bold, large format

### Confidence Gauge

- [ ] **CONF-01**: A circular progress gauge shows OCR confidence (0–100%)
- [ ] **CONF-02**: Gauge is green if ≥90%, yellow if 70–89%, red if <70%

### Owner & Vehicle Card (Frontend)

- [ ] **CARD-01**: Owner photo (from DB URL), name, age, address, license number, license type, and expiry are displayed
- [ ] **CARD-02**: Vehicle make, model, year, and color are displayed
- [ ] **CARD-03**: Insurance validity is shown with ✅ (valid) or ❌ EXPIRED badge and date
- [ ] **CARD-04**: PUC validity is shown with ✅ (valid) or ❌ EXPIRED badge and date
- [ ] **CARD-05**: License expiry is shown with ✅ (valid) or ❌ EXPIRED badge
- [ ] **CARD-06**: If owner/vehicle is not found, a styled "Vehicle Not Found in Database" state is shown

### Violations Table

- [ ] **VIOL-01**: Past violations are displayed in a table with date, type, fine amount (₹), and status (Paid/Pending)
- [ ] **VIOL-02**: Pending violations are highlighted differently from paid violations

### Flag & Alert System

- [ ] **FLAG-01**: `insurance_expired` flag shows a red "INSURANCE EXPIRED" badge under the vehicle card
- [ ] **FLAG-02**: `puc_expired` flag shows a red "PUC EXPIRED" badge
- [ ] **FLAG-03**: `license_expired` flag shows a red "LICENSE EXPIRED" badge
- [ ] **FLAG-04**: `repeat_offender` flag shows an orange "REPEAT OFFENDER" badge
- [ ] **FLAG-05**: `blacklisted` flag triggers a full-screen red overlay with warning message and visual alert

### Challan Issuance Form (Frontend)

- [ ] **FORM-01**: "Issue Challan" button slides up a form panel
- [ ] **FORM-02**: Violation type dropdown contains 8 violation types with auto-filled fine amounts
- [ ] **FORM-03**: Fine amount field is pre-filled from the selected violation type but is editable
- [ ] **FORM-04**: Notes textarea is available for officer remarks
- [ ] **FORM-05**: On confirm, `POST /api/issue-challan` is called and the challan ID is shown on success

### Printable Challan

- [ ] **PRNT-01**: A printable challan card (`#challan-card`) is rendered with all required fields after challan issuance
- [ ] **PRNT-02**: `@media print` CSS hides everything except `#challan-card`
- [ ] **PRNT-03**: Challan card format includes: challan number, date/time, vehicle info, owner info, offence, fine, payment info, officer details

### Session History Sidebar

- [ ] **SIDE-01**: Each scan is added to the left sidebar history list after processing
- [ ] **SIDE-02**: Sidebar entry shows scan number, plate text, timestamp, and any flag indicators
- [ ] **SIDE-03**: New history entries animate in from the left

### Statistics Dashboard Tab

- [ ] **DASH-01**: A second tab shows session statistics
- [ ] **DASH-02**: Top stats bar shows: Total Scans, Violations Issued, Expired Docs, Blacklisted, Clean Records
- [ ] **DASH-03**: A bar chart (CSS or Canvas) shows violations by type count
- [ ] **DASH-04**: A timestamped recent activity log shows all scans in the session

### Design & UX

- [ ] **UX-01**: Dark theme with color tokens: bg `#0F172A`, card `#1E293B`, accent `#3B82F6`, success `#22C55E`, danger `#EF4444`, warning `#F59E0B`
- [ ] **UX-02**: Google Fonts: `Inter` for UI, `Roboto Mono` for plate text
- [ ] **UX-03**: All sections render data or a styled "not found" state — no empty cards

---

## Phase 5 Requirements (AI Blur Enhancement)

### AI Deblurring Backend

- [ ] **AIEN-01**: A lightweight AI upscaling/deblurring model (Real-ESRGAN ONNX or OpenCV DNN super-resolution) is loaded once at module level in a new `enhancer.py` file
- [ ] **AIEN-02**: `enhance_plate(plate_crop_np)` function accepts a grayscale or BGR plate crop and returns an enhanced BGR image with pixel dimensions at least 2x the input
- [ ] **AIEN-03**: Enhancement is optional and safe — if the model file is missing, the function returns the original image unchanged (graceful degradation)
- [ ] **AIEN-04**: `POST /api/process-image` response adds an `enhanced_plate` base64 field alongside the existing 5 step images
- [ ] **AIEN-05**: The existing 5-step pipeline is NOT modified — AIEN enhancement runs as a separate post-processing step on the detected plate crop
- [ ] **AIEN-06**: OCR is run on BOTH the standard plate crop AND the enhanced plate; the higher-confidence result is used and both are returned in `ocr_standard` and `ocr_enhanced` fields

### Before/After Comparison UI

- [ ] **COMP-01**: A new "Enhancement Comparison" section is displayed below the existing 5-step pipeline strip, showing a 4-panel grid: Input → Preprocessed → AI Enhanced → OCR Result
- [ ] **COMP-02**: Each panel is clearly labelled and shows the relevant image (original crop, CLAHE result, AI-enhanced result, and annotated OCR text overlay)
- [ ] **COMP-03**: A side-by-side slider (CSS-only or range input) allows the officer to drag between the CLAHE output and the AI-enhanced output to visually compare
- [ ] **COMP-04**: The OCR confidence for standard vs AI-enhanced is shown under each image as a percentage badge — green if ≥90%, yellow 70–89%, red <70%
- [ ] **COMP-05**: If AI enhancement is unavailable (model missing), the comparison section shows only the standard pipeline results without breaking the UI

### Academic Demo Features

- [ ] **DEMO-01**: The 4-panel comparison grid layout (COMP-01) uses the grid-of-intermediate-steps format described in the project thesis — suitable for screenshots in the project report
- [ ] **DEMO-02**: Panel headers use academic labels: "1. Input (Blurred)" → "2. Classical Enhancement" → "3. AI Deblurring" → "4. OCR Output"
- [ ] **DEMO-03**: A model download/setup guide is included in README.md for both Real-ESRGAN ONNX and OpenCV DNN super-resolution fallback options

---

## v2 Requirements

### Enhanced OCR

- **OCR-V2-01**: BH (Bharat) series plate format support (`YY BH NNNN LL`)
- **OCR-V2-02**: Night/low-light image enhancement preprocessing
- **OCR-V2-03**: Multiple plate detection (multiple vehicles in frame)

### Extended Features

- **EXT-V2-01**: Export session history as PDF report
- **EXT-V2-02**: Import challans.csv into summary view
- **EXT-V2-03**: Search challans by plate or date range
- **EXT-V2-04**: Officer session persistence across browser refresh (localStorage)

---

## Out of Scope

| Feature | Reason |
|---|---|
| Real-time video streaming | Complexity out of academic scope; single-frame capture is sufficient for demo |
| Cloud OCR APIs (Google Vision, AWS) | Defeats the purpose of demonstrating local OpenCV/EasyOCR pipeline |
| GPU inference (CUDA) | Avoids setup dependency on lab machines; CPU EasyOCR is adequate |
| Real police database integration | Legal constraints; mock CSV is appropriate |
| SQL/NoSQL database | Pandas CSV is explicitly required by project specification |
| Mobile-responsive layout (<768px) | Traffic officers use laptops/tablets in field |
| Multi-officer concurrent sessions | Single-session login is adequate for academic demo |
| Persistent scan history (survives restart) | In-memory list acceptable per project specification |
| OAuth / external authentication | Overkill; officer login modal is sufficient |

---

## Traceability

*To be filled during roadmap creation*

| Requirement | Phase | Status |
|---|---|---|
| INFRA-01 – INFRA-04 | Phase 1 | Pending |
| PIPE-01 – PIPE-08 | Phase 1 | Pending |
| OCR-01 – OCR-04 | Phase 1 | Pending |
| DB-01 – DB-05 | Phase 1 | Pending |
| CHLN-01 – CHLN-04 | Phase 2 | Pending |
| HIST-01 – HIST-02 | Phase 2 | Pending |
| STAT-01 | Phase 2 | Pending |
| OFCR-01 – OFCR-05 | Phase 3 | Pending |
| CAM-01 – CAM-04 | Phase 3 | Pending |
| VIZ-01 – VIZ-04 | Phase 3 | Pending |
| CONF-01 – CONF-02 | Phase 3 | Pending |
| CARD-01 – CARD-06 | Phase 3 | Pending |
| VIOL-01 – VIOL-02 | Phase 3 | Pending |
| FLAG-01 – FLAG-05 | Phase 3 | Pending |
| FORM-01 – FORM-05 | Phase 4 | Pending |
| PRNT-01 – PRNT-03 | Phase 4 | Pending |
| SIDE-01 – SIDE-03 | Phase 4 | Pending |
| DASH-01 – DASH-04 | Phase 4 | Pending |
| UX-01 – UX-03 | Phase 3–4 | Pending |

**Coverage:**
- v1 requirements: 66 total
- Phase 5 requirements: 15 total (AIEN-01–06, COMP-01–05, DEMO-01–03)
- Mapped to phases: 81
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-29*
*Last updated: 2026-03-29 after initial definition*

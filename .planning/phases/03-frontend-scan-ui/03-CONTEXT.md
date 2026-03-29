# Phase 3: Frontend Scan UI - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the Vanilla HTML/CSS/JS single-page application containing the Officer Login modal, Webcam feed, and the core Image Processing / Plate Detection results mapping logic. Does not include the Challan generation or History sidebar (Phase 4 scope).
</domain>

<decisions>
## Implementation Decisions

### Webcam Resolution
- **D-01: Ideal 720p Limit** — The JavaScript `getUserMedia()` call should ask for `ideal: { width: 1280, height: 720 }`. Since the backend scales down anything over 640px, pushing 1080p strictly wastes base64 encoding/decoding overhead sizes. 

### Fallback UX Position
- **D-02: Permanent Alternative** — Always display an `<input type="file" />` disguised as an "Upload File" secondary button underneath the webcam feed. If the webcam goes dark or fails permission, the officer retains functionality instantly.

### Staggered Animation Logic
- **D-03: Post-Payload Reveal** — Show a looping "Processing Pipeline..." spinner immediately upon capture. When the JSON arrives from `app.py`, hide the spinner and iterate over the 5 base64 images using `setTimeout` (500ms delays). This effectively simulates the complex "AI" running step-by-step for the officer's visual feedback.

### UI Styling Rules
- **D-04: Vanilla Framework** — Strictly use vanilla CSS structure (no Tailwind, Bootstrap, etc). Implement the Dark Theme (`#0F172A` background) mapped inside `style.css` defined recursively across DOM containers. Ensure flag pills are dynamically colored (Red = Expired/Blacklisted, Green = Clean).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md`

### Features
- `.planning/research/FEATURES.md`
- `.planning/research/ARCHITECTURE.md`
- `.planning/research/SUMMARY.md`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `backend/app.py` -> Exposes `POST /api/process-image`.

### Output Contracts
- Frontend must structure the JSON exactly as expected by `process-image` and must unpack the deeply-nested 5 dictionary schema correctly.
</code_context>

<specifics>
## Specific Ideas
- Disable the login modal's dismissability unless `officer_name` and `badge` fields contain valid String lengths.
- Assign the webcam HTML5 `.play()` securely without Audio tracks required.
</specifics>

<deferred>
## Deferred Ideas
- Issuing Challan flows and Dashboard Sidebar views.
</deferred>

---

*Phase: 03-frontend-scan-ui*
*Context gathered: 2026-03-29 via automatic fallback*

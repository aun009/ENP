# Phase 2: Flask API Layer - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire all 4 Python modules from Phase 1 (`processor.py`, `ocr_engine.py`, `database.py`, `challan.py`) into an HTTP Flask wrapper via `app.py`. Handling routing, JSON input/output schemas, static module caching across requests, single-threaded locks (if needed), and CORS configurations for localhost origins.
- No frontend files are created in this phase.
- Only `/api/process-image`, `/api/issue-challan`, `/api/history`, and `/api/stats` routes are added.

</domain>

<decisions>
## Implementation Decisions

### Session History Thread Safety
- **D-01: Locks Required** — Even though it's an academic project, use a single `threading.Lock()` wrapped around all writes to `SESSION_HISTORY` and the stats integer counters. Flask serves multiple requests, preventing random dictionary corruptions.

### "No Plate Found" HTTP Status
- **D-02: 200 OK Pipeline Output** — If an image uploads correctly, the pipeline completes, but `plate_crop` returns `None` from Haar Cascade, the API MUST still return a `200 OK` status with `{ "success": True, "plate": None, "steps": { ... } }`. This allows the UI to still render the 5 intermediate processed steps to the officer to verify the system actually ran.

### Stats Calculation Payload
- **D-03: Top Violation** — The `top_violation` string returned by `/api/stats` should strictly query the current API execution session dictionary (what the user has actively issued) to prevent iterating over `vehicles.csv`. If no new challans have been issued, return `"None"`.
- **D-04: Counters** — Keep simple global integer counters: `total_scans`, `violations_issued`, `expired_docs_found`, `blacklisted_found`, `clean_records`. Increment these inside `/api/process-image` and `/api/issue-challan`.

### Error Handling
- **D-05: Safely Reject Bad Images** — `processor.py` exceptions from malformed Base64 must be caught by a generic `400 Bad Request` wrapping the `/api/process-image` endpoint. Do NOT let Flask throw a stack trace `500` screen.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md`

### Architecture & Limitations
- `.planning/research/ARCHITECTURE.md`
- `.planning/research/STACK.md` (Crucial max upload configs and `flask-cors` requirement)
- `.planning/research/PITFALLS.md`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `backend/processor.py` -> `process_pipeline(image_np)`
- `backend/ocr_engine.py` -> `extract_text(plate_crop_np)`
- `backend/database.py` -> `lookup_plate(plate_text)`
- `backend/challan.py` -> `issue_challan(data)`

### Integration Points
- Flask `app.py` acts as the Controller. Must run cleanly via `python app.py` on default port `5000`.

</code_context>

<specifics>
## Specific Ideas
- Set `app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024` for 16MB image uploads.

</specifics>

<deferred>
## Deferred Ideas
- None
</deferred>

---

*Phase: 02-flask-api-layer*
*Context gathered: 2026-03-29 via automatic fallback*

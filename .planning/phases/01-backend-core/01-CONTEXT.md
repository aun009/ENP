# Phase 1: Backend Core - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Build 5 independent, testable Python modules: `database.py` (Pandas CSV wrapper), `processor.py` (5-step OpenCV pipeline), `ocr_engine.py` (EasyOCR module-level singleton), and `challan.py` (generating IDs and writing to CSVs), plus the backing `vehicles.csv` and `challans.csv` files.
- No HTTP/Flask logic is included here; that is Phase 2.
- The outcome is simply Python functions that succeed or raise predictable errors when run locally.

</domain>

<decisions>
## Implementation Decisions

### Fallback Behavior
- **D-01: No-plate failure** — When Haar Cascade finds no plate, return a clean `None` for the plate crop but still return the 5 step images, allowing the FE to show "Pipeline ran, but no plate found."

### Database Constraints
- **D-02: Violation history storage** — The spec requires pending violations in the response. Store them as a JSON-stringified list in the `vehicles.csv` file for simplicity (to maintain the 1-database constraint of the project overview without adding table joins).
- **D-03: Plate formatting** — `vehicles.csv` will store plates in the canonical `AA 00 AA 0000` format. The lookup function (`database.py`) must strip all whitespace from both the input string and the CSV data before comparing, to ensure robust matching even if EasyOCR output misses spaces.

### OpenCV Pipeline Processing
- **D-04: Image Resize** — Inputs to the `processor.py` pipeline MUST be resized to a maximum width of 640px before denoising. (`fastNlMeansDenoising` on 1080p takes 3-8s minimum).

### OCR Processing
- **D-05: Clean OCR Text** — Clean the output of EasyOCR to `[A-Z0-9]` using simple regex filtering. Defer complex formatting (inserting spaces) to the front end or rely on the whitespace-agnostic DB lookup in D-03.

### the agent's Discretion
- Module interfaces and internal structures are left to the planner.
- Specific Haar Cascade cascade parameters are left to standard recommendations (`scaleFactor=1.1`, `minNeighbors=5`).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Overview
- `.planning/PROJECT.md` — The global spec and restrictions.

### Research
- `.planning/research/ARCHITECTURE.md` — Defines expected API boundaries.
- `.planning/research/PITFALLS.md` — Crucial "gotchas" to avoid (EasyOCR singleton, Haar cascade paths, base64 strings).
- `.planning/research/STACK.md` — Required tech stack and Python version info.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None (Greenfield)

### Established Patterns
- None (Greenfield)

### Integration Points
- Will be called by `app.py` in Phase 2. The `processor.py` outputs MUST be standard base64 strings WITHOUT the `data:image/jpeg;base64,` prefix.

</code_context>

<specifics>
## Specific Ideas

- Ensure `vehicles.csv` covers the following specific test cases required by Phase 1 criteria:
    - 1 Clean/valid record
    - 1 Record with expired insurance
    - 1 Record with expired PUC
    - 1 Repeat offender (3+ pending violations)
    - 1 Blacklisted vehicle

</specifics>

<deferred>
## Deferred Ideas

- None — discussion stayed within phase scope
</deferred>

---

*Phase: 01-backend-core*
*Context gathered: 2026-03-29*

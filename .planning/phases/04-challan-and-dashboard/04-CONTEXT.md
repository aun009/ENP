# Phase 4: Challan & Dashboard - Context

**Gathered:** 2026-03-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the trailing logic surrounding the `process-image` results. The Slide-Up Challan issuing modal, printing a formatted physical ticket hidden from the UI using `@media print`, managing the historical session scan sidebar arrays, and mapping the Dashboard Analytics JSON structures returned natively from `app.py`.
</domain>

<decisions>
## Implementation Decisions

### Printable Challan Style
- **D-01: Realistic Design** — The ticket print logic should use pure CSS elements (`border-style: dashed`, `monospace` fonts, and a CSS-drawn mock barcode) to mirror the exact feel of a Police Mobile Thermal Printer ticket. When the user hits `Ctrl+P`, the UI must completely vanish, leaving only the Challan ticket scaled strictly to fill `margin: 0` receipt bounds.

### Statistics Tab Render Strategy
- **D-02: On-click Navigation Requesting** — To prevent draining system resources on weaker patrol endpoints, DO NOT implement a `setInterval()` auto-polling loop hitting the Flask server. `fetch('/api/stats')` should purely execute lazily exactly when the officer clicks the "Dashboard" navigation tab.

### Officer Fine Inputs
- **D-03: Strictly Locked MV Act Dict** — Hardcode an object map (`{ 'No Helmet': 1000, 'Signal Jump': 500, ... }`). Give the Officer a `<select>` dropdown. The Fine Amount field must be `readonly` and logically bound directly to their dropdown selection.

### Dashboard Stats Arrays
- **D-04: Vanilla Bar Chart** — The UI bar chart displaying the `top_violation` vs other violations should be dynamically mapped strictly using inline CSS widths (`style="width: ${percentage}%"`) injected into simple `div` block containers. DO NOT import charting libraries.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md`

### Architecture
- `.planning/research/ARCHITECTURE.md`
- `.planning/research/FEATURES.md`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/index.html` -> Contains the `#recordsView` layout waiting for the slide-up toggle to happen upon `#btnProceedToChallan` click.
- `backend/app.py` -> Exposes `/api/issue-challan`, `/api/stats`, and `/api/history`.
</code_context>

<specifics>
## Specific Ideas
- Set the Slide Up modal to strictly `position: fixed; bottom: -100%` migrating to `bottom: 0px` leveraging native CSS transitions for fluidity.
</specifics>

<deferred>
## Deferred Ideas
- None — This constitutes the final feature block.
</deferred>

---

*Phase: 04-challan-and-dashboard*
*Context gathered: 2026-03-29 via automatic fallback*

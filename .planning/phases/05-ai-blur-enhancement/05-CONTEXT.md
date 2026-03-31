# Phase 5: AI Blur Enhancement — Context

**Gathered:** 2026-03-31
**Status:** Ready for planning
**Source:** User requirements discussion — direct input on what to build

<domain>
## Phase Boundary

This phase adds a **sixth enhancement step** (AI super-resolution/deblurring) layered on top of the existing 5-step OpenCV pipeline — it does **not** replace or modify the existing pipeline. The plate crop produced by Step 5 (detection) is passed through an AI model to produce a sharper, upscaled version. OCR runs on both the classical output and the AI-enhanced output and the better result wins. The frontend gains a 4-panel comparison grid and a drag slider for officers and project reviewers to see the improvement visually.

**Academic significance:** The project topic is "Blur Image Enhancement in Vehicle Number Plate Recognition." Reviewers expect to see a visual comparison proving that AI enhancement outperforms classical methods. This phase delivers that proof.

</domain>

<decisions>
## Implementation Decisions

### AI Model Choice (LOCKED)
- Use **Real-ESRGAN ONNX** (RealESRGAN_x4plus.onnx) as the primary model — free, CPU-capable, 4× upscale of plate crops
- **Fallback**: OpenCV DNN super-resolution (`cv2.dnn_superres.DnnSuperResImpl`) with the EDSR_x4 model (also ONNX-based, bundled with opencv-contrib)
- Do NOT use DeBlurGAN-v2 (too heavy for CPU lab machines) or GFPGAN (face-optimised, not plates)
- Do NOT use Ollama or any LLM — not suitable for image-to-image enhancement
- Model must be CPU-only — no CUDA/GPU dependency (lab machine constraint from GEMINI.md)

### Model Loading (LOCKED)
- Module-level singleton pattern (same as EasyOCR in `ocr_engine.py`) — loaded once at import, never per-request
- New file: `backend/enhancer.py` — isolated from existing `processor.py` (no modification to existing pipeline)
- Graceful degradation: if model file not found at `backend/models/RealESRGAN_x4plus.onnx`, log a warning and store `None` sentinel; `enhance_plate()` returns original image unchanged

### Pipeline Integration (LOCKED)
- `process_pipeline()` in `processor.py` is NOT modified
- `app.py` calls `enhancer.enhance_plate(plate_crop)` AFTER `process_pipeline()` returns
- Response adds: `enhanced_plate` (base64), `ocr_standard` (text+conf from current crop), `ocr_enhanced` (text+conf from AI-enhanced crop)
- `ocr_enhanced` is only computed if `enhanced_plate` is not None (model available)
- Main `plate_text` and `confidence` fields remain unchanged (backward compatibility)

### Dual OCR (LOCKED)
- Standard OCR already runs on `plate_crop` — keep as `ocr_standard`
- AI-enhanced OCR runs on the enhanced image — reuse `extract_text()` from `ocr_engine.py`
- Final `plate_text` used for DB lookup = whichever of `ocr_standard` / `ocr_enhanced` has higher confidence
- Both results are returned to frontend for display

### Frontend Layout (LOCKED)
- New React component: `EnhancementComparison.jsx`
- Placed in `frontend/src/components/`
- Shown **below** the existing `PipelineSteps` strip in the result area
- Layout: 4-panel horizontal grid with academic labels:
  - Panel 1: "1. Input (Blurred)" — original image passed to backend (the raw capture)
  - Panel 2: "2. Classical Enhancement" — CLAHE output (`steps.clahe`)
  - Panel 3: "3. AI Deblurring" — `enhanced_plate` image
  - Panel 4: "4. OCR Output" — text overlay on the enhanced plate with the final plate_text
- Under panels 2 and 3: confidence badge showing `ocr_standard` vs `ocr_enhanced` confidence %

### Drag Slider (LOCKED)
- A CSS-based image comparison slider between the CLAHE (panel 2) and AI-enhanced (panel 3) crops
- Implemented using a single `<input type="range">` clipping a foreground image over a background image (no external library)
- Slot constrained to the plate-crop aspect ratio (not full image) to keep it compact

### Graceful Degradation (LOCKED)
- If `enhanced_plate` field is absent from API response: panels 3 and 4 show a styled "AI Enhancement Unavailable — model not installed" placeholder
- Slider is hidden when panel 3 is unavailable
- No JS error, no blank white panel

### the Agent's Discretion
- Exact CSS styling: follow existing dark theme tokens (`--bg2`, `--accent`, `--border`, etc.) from `index.css`
- Animation: use same `fadeInUp` pattern as existing pipeline steps
- README section formatting
- Whether to use inline CSS or Tailwind classes (match existing component style — project uses Tailwind)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing Backend to Extend
- `backend/processor.py` — existing 5-step pipeline; DO NOT modify `process_pipeline()`; read to understand plate_crop data flow
- `backend/ocr_engine.py` — `extract_text()` function signature and return format; reuse in enhancer
- `backend/app.py` — existing `/api/process-image` route; understand response structure before patching
- `backend/models/` — location where model files go; Haar cascade already here

### Existing Frontend to Extend
- `frontend/src/components/PipelineSteps.jsx` — existing pipeline strip; `EnhancementComparison` goes below this
- `frontend/src/components/ResultPanel.jsx` — parent where PipelineSteps is rendered; this is where new component is inserted
- `frontend/src/index.css` — CSS custom properties and design tokens that new component must use
- `frontend/src/services/` — API call layer (understand how base64 images are passed)

### Stack Constraints (from GEMINI.md / STACK.md)
- Python 3.10/3.11, numpy==1.26.4 (pinned), CPU-only
- Frontend: React + Vite + Tailwind (despite GEMINI.md saying plain HTML — actual codebase uses React/Vite)
- No build step constraint applies only to the original spec; the actual codebase IS a Vite/React app

### Model References
- Real-ESRGAN ONNX download: https://github.com/xinntao/Real-ESRGAN/releases — `RealESRGAN_x4plus.onnx`
- OpenCV DNN SR: available in `opencv-contrib-python` — `cv2.dnn_superres.DnnSuperResImpl`

</canonical_refs>

<specifics>
## Specific Ideas

### The comparison grid (user's exact request)
From the user's message — "Grid of Intermediate Steps (Best for Academic/Tech Demo): Show four stages":
1. Input Image (Blurred Full Vehicle)
2. Preprocessing (Grayscale & Noise Reduction)
3. Preprocessing (Deblurring) → "This is your core contribution."
4. Final Output (OCR Text)

The user explicitly wants this format for their project report and academic reviewers.

### AI Model Choice Rationale
- User asked specifically about "Real-ESRGAN" and "DeBlurGAN-v2"
- Real-ESRGAN chosen for better CPU performance and ONNX portability
- DeBlurGAN-v2 rejected: PyTorch dependency, too slow on CPU
- ESRGAN and Real-ESRGAN are good for plates because they're designed for general natural image SR

### Confidence Badge Color Coding
- Green: ≥90%
- Yellow: 70–89%
- Red: <70%
This matches the existing `CONF-01` / `CONF-02` requirements in the confidence gauge.

</specifics>

<deferred>
## Deferred Ideas

- **Video-mode enhancement**: Real-time per-frame enhancement on webcam stream (MUCH too slow for CPU — single-image enhancement takes 1-3s)
- **GFPGAN**: User mentioned this but rejected it (face-specific, not useful for plates)
- **Ollama/LLaVA integration**: User asked about this but the answer is "no" — LLMs cannot perform image-to-image enhancement
- **Batch enhancement export**: Export all enhanced images from session as ZIP
- **Custom fine-tuned model**: Training a model on Indian plate data — out of academic scope

</deferred>

---
*Phase: 05-ai-blur-enhancement*
*Context gathered: 2026-03-31 from user requirements discussion*

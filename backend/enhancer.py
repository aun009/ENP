"""
enhancer.py — AI Super-Resolution plate enhancer (Phase 5)

Loads FSRCNN x4 model once at module level (singleton pattern).
If model file is missing → graceful degradation (returns original).
"""
import cv2
import numpy as np
import os

# ── Module-level Singleton ───────────────────────────────────────────────────
_SR_MODEL = None
_SR_AVAILABLE = False

def _load_model():
    global _SR_MODEL, _SR_AVAILABLE
    model_path = os.path.join(os.path.dirname(__file__), 'models', 'FSRCNN_x4.pb')
    if not os.path.exists(model_path):
        print("[ENHANCER] FSRCNN_x4.pb not found at:", model_path)
        print("[ENHANCER] AI enhancement disabled — install model to enable (see README)")
        return
    try:
        sr = cv2.dnn_superres.DnnSuperResImpl_create()
        sr.readModel(model_path)
        sr.setModel("fsrcnn", 4)
        _SR_MODEL = sr
        _SR_AVAILABLE = True
        print("[ENHANCER] FSRCNN x4 model loaded successfully — AI enhancement active")
    except Exception as e:
        print(f"[ENHANCER] Failed to load SR model: {e}")
        print("[ENHANCER] AI enhancement disabled")

_load_model()  # Runs once at import, never per-request
# ─────────────────────────────────────────────────────────────────────────────


def enhance_plate(plate_crop_np: np.ndarray) -> np.ndarray:
    """
    Upscale a plate crop 4x using FSRCNN super-resolution.

    Args:
        plate_crop_np: grayscale (H,W) or BGR (H,W,3) uint8 numpy array

    Returns:
        Enhanced BGR (H*4, W*4, 3) uint8 array if model is available,
        OR original image as BGR if model is unavailable (graceful degradation).
        NEVER raises an exception.
    """
    # Convert grayscale to BGR (all SR models expect 3-channel)
    if len(plate_crop_np.shape) == 2:
        bgr = cv2.cvtColor(plate_crop_np, cv2.COLOR_GRAY2BGR)
    else:
        bgr = plate_crop_np.copy()

    # ── Monotone guard ────────────────────────────────────────────────────────
    # If all 3 BGR channels are identical (grayscale disguised as color),
    # FSRCNN hallucinates badly. Degrade gracefully instead of mangling digits.
    if len(bgr.shape) == 3:
        b, g, r = bgr[:, :, 0], bgr[:, :, 1], bgr[:, :, 2]
        if np.array_equal(b, g) and np.array_equal(g, r):
            print("[ENHANCER] Input is monotone BGR (grayscale passed as color) — skipping SR to avoid artifacts")
            return bgr

    if not _SR_AVAILABLE or _SR_MODEL is None:
        # Graceful degradation: return original as BGR, no crash
        return bgr

    try:
        # Minimum size guard: DnnSuperRes can fail on very tiny crops
        h, w = bgr.shape[:2]
        if w < 20 or h < 10:
            bgr = cv2.resize(bgr, (max(w, 20), max(h, 10)), interpolation=cv2.INTER_CUBIC)

        # ── Denoise BEFORE upscaling ─────────────────────────────────────────
        # FSRCNN x4 amplifies every pixel difference by 4×. Microscopic JPEG
        # color grain (invisible at 1×) becomes the purple/blue blotches at 4×.
        # fastNlMeansDenoisingColored smooths color noise while keeping sharp
        # text edges, so FSRCNN sharpens letters, not background chroma noise.
        denoised = cv2.fastNlMeansDenoisingColored(bgr, None,
                                                    h=8, hColor=8,      # h=noise strength
                                                    templateWindowSize=7,
                                                    searchWindowSize=21)
        enhanced = _SR_MODEL.upsample(denoised)
        print(f"[ENHANCER] SR complete: {bgr.shape[:2]} → {enhanced.shape[:2]}")
        return enhanced

    except Exception as e:
        print(f"[ENHANCER] SR inference failed: {e} — returning original")
        return bgr


def is_available() -> bool:
    """Returns True if the SR model is loaded and functional."""
    return _SR_AVAILABLE

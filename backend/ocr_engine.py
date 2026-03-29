import re
import warnings

# Suppress warnings that easyocr might throw about CUDA/CPU
warnings.filterwarnings("ignore", category=UserWarning)

# We import easyocr conditionally so the module can at least be parsed
# if easyocr isn't installed yet (for testing or before requirements are installed)
try:
    import easyocr
    READER = easyocr.Reader(['en'], gpu=False)
except ImportError:
    READER = None
    print("WARNING: easyocr is not installed. OCR will fail.")

def extract_text(plate_crop_np) -> dict:
    """Extracts text from a cropped license plate numpy array via EasyOCR."""
    if plate_crop_np is None or plate_crop_np.size == 0 or READER is None:
        return {"text": "", "confidence": 0, "success": False, "raw": ""}

    results = READER.readtext(plate_crop_np)
    
    if not results:
        return {"text": "", "confidence": 0, "success": False, "raw": ""}

    # Pick the result with the highest confidence
    # results format is a list of tuples: (coords, text, confidence)
    best_result = max(results, key=lambda x: x[2])
    
    _, raw_text, confidence = best_result
    
    # Strip everything except A-Z and 0-9
    cleaned_text = re.sub(r'[^A-Z0-9]', '', raw_text.upper().strip())
    
    return {
        "text": cleaned_text,
        "confidence": round(confidence * 100, 1),
        "success": True,
        "raw": raw_text
    }

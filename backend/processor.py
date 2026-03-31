import cv2
import numpy as np
import base64
import os

# ── YOLOv8 Plate Detector ───────────────────────────────────────────────────
try:
    from ultralytics import YOLO

    if os.path.exists(os.path.join(os.path.dirname(__file__), 'models', 'best.pt')) or os.path.exists('best.pt'):
        _pt = (os.path.join(os.path.dirname(__file__), 'models', 'best.pt')
               if os.path.exists(os.path.join(os.path.dirname(__file__), 'models', 'best.pt'))
               else 'best.pt')
        _YOLO_MODEL = YOLO(_pt)
        USE_YOLO = True
        print(f"[DETECTOR] YOLOv8 plate-specific model loaded: {_pt}")
    else:
        _YOLO_MODEL = None
        USE_YOLO = False
        print("[DETECTOR] No plate-specific best.pt found — using HSV+Contour detection (better for Indian plates).")
        print("[DETECTOR] To enable YOLO plate detection: place best.pt in backend/models/ (see README).")

except ImportError:
    _YOLO_MODEL = None
    USE_YOLO = False
    print("[DETECTOR] ultralytics not installed — using HSV+Contour detection.")
# ────────────────────────────────────────────────────────────────────────────
def decode_base64_image(base64_str: str) -> np.ndarray:
    """Decodes a base64 string to an OpenCV BGR Numpy Array"""
    if "," in base64_str:
        base64_str = base64_str.split(",")[1]
    img_bytes = base64.b64decode(base64_str)
    img_arr = np.frombuffer(img_bytes, np.uint8)
    return cv2.imdecode(img_arr, cv2.IMREAD_COLOR)


def encode_image(img_np: np.ndarray) -> str:
    """Encodes an OpenCV image to a base64 string"""
    _, buffer = cv2.imencode('.jpg', img_np, [cv2.IMWRITE_JPEG_QUALITY, 85])
    return base64.b64encode(buffer).decode('utf-8')


def _detect_plate_yolo(clahe_bgr: np.ndarray, original_bgr: np.ndarray):
    """
    Runs YOLOv8 on the enhanced colour image.
    Returns (gray_crop, color_crop, annotated):
      - gray_crop  = from CLAHE (for OCR preprocessing)
      - color_crop = from original image (real BGR — for FSRCNN)
    """
    annotated = clahe_bgr.copy()
    results = _YOLO_MODEL(clahe_bgr, verbose=False)[0]
    
    best_box = None
    best_conf = 0.0

    for box in results.boxes:
        conf = float(box.conf[0])
        # We accept any detection (plate or vehicle) with high confidence.
        if conf > best_conf:
            best_conf = conf
            best_box  = box.xyxy[0].tolist()

    if best_box and best_conf > 0.40:
        x1, y1, x2, y2 = [int(v) for v in best_box]
        cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
        cv2.putText(annotated, f"YOLO {best_conf:.2f}", (x1, max(0, y1 - 8)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)

        raw_crop_clahe = clahe_bgr[y1:y2, x1:x2]           # monotone — ok for OCR
        raw_crop_color = original_bgr[y1:y2, x1:x2]         # real BGR — for FSRCNN
        crop_h, crop_w = raw_crop_clahe.shape[:2]
        plate_h, plate_w = clahe_bgr.shape[:2]

        # --- Plate Refiner ---
        # Use CLAHE crop for refine detection (bright plate still visible in mono)
        # Use original color crop for the FSRCNN color output
        box_area_ratio = ((x2 - x1) * (y2 - y1)) / max(plate_h * plate_w, 1)
        refined_mono  = _refine_crop_to_plate(raw_crop_clahe)
        refined_color = _refine_crop_to_plate(raw_crop_color)  # real color!

        if refined_mono is not None:
            crop_gray  = cv2.cvtColor(refined_mono, cv2.COLOR_BGR2GRAY)
            crop_color = refined_color if refined_color is not None else raw_crop_color
            rh, rw = refined_mono.shape[:2]
            print(f"[DETECTOR] YOLO→refined crop: {crop_w}x{crop_h} → {rw}x{rh} (area {box_area_ratio:.2f}) color={crop_color.shape}")
        else:
            crop_gray  = cv2.cvtColor(raw_crop_clahe, cv2.COLOR_BGR2GRAY)
            crop_color = raw_crop_color
            print(f"[DETECTOR] YOLO crop: ({x1},{y1})→({x2},{y2}) conf={best_conf:.2f} color={crop_color.shape}")

        return crop_gray, crop_color, annotated

    print("[DETECTOR] YOLO found no confident objects.")
    return None, None, annotated


def _refine_crop_to_plate(crop_bgr: np.ndarray):
    """
    Given a crop that may be a full car or a large region, find the
    tight white/yellow plate rectangle inside it using HSV masking.
    Returns a tightly-cropped BGR region, or None if not found.
    """
    if crop_bgr is None or crop_bgr.size == 0:
        return None
    h, w = crop_bgr.shape[:2]
    hsv = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2HSV)

    # White plate mask
    mask_w = cv2.inRange(hsv, np.array([0, 0, 140]), np.array([180, 70, 255]))
    # Yellow plate mask (commercial vehicles)
    mask_y = cv2.inRange(hsv, np.array([15, 60, 140]), np.array([35, 255, 255]))
    mask = cv2.bitwise_or(mask_w, mask_y)

    # Clean up noise
    k = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))

    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None

    # Sort by area, pick the most plate-like rectangle
    for c in sorted(contours, key=cv2.contourArea, reverse=True)[:5]:
        cx, cy, cw, ch = cv2.boundingRect(c)
        aspect = cw / max(ch, 1)
        area = cw * ch
        # Plates are wider than tall, minimum 800px², aspect 1.5–6.0
        if 1.5 <= aspect <= 6.0 and area > 800:
            # Tiny padding to avoid cutting edge characters
            pad_x = max(2, int(cw * 0.02))
            pad_y = max(2, int(ch * 0.05))
            rx1 = max(0, cx - pad_x)
            ry1 = max(0, cy - pad_y)
            rx2 = min(w, cx + cw + pad_x)
            ry2 = min(h, cy + ch + pad_y)
            refined = crop_bgr[ry1:ry2, rx1:rx2]
            if refined.size > 0:
                return refined
    return None


def _detect_plate_hsv(clahe_gray: np.ndarray, original_bgr: np.ndarray, detected_color: np.ndarray):
    """
    Extremely robust detector for Indian plates using HSV color masking.
    Finds bright White or Yellow rectangular blobs in the image.
    Works perfectly on red scooters, dark cars, etc.
    """
    hsv = cv2.cvtColor(original_bgr, cv2.COLOR_BGR2HSV)
    
    # 1. White Mask (Low saturation, high value)
    lower_white = np.array([0, 0, 140])
    upper_white = np.array([180, 70, 255])
    mask_white = cv2.inRange(hsv, lower_white, upper_white)
    
    # 2. Yellow Mask (Hue ~15-35)
    lower_yellow = np.array([15, 60, 140])
    upper_yellow = np.array([35, 255, 255])
    mask_yellow = cv2.inRange(hsv, lower_yellow, upper_yellow)
    
    # Combine and clean up
    mask = cv2.bitwise_or(mask_white, mask_yellow)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)))
    
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:5]
    
    for c in contours:
        x, y, w, h = cv2.boundingRect(c)
        aspect_ratio = float(w) / max(h, 1)
        area = w * h
        # Plates are min ~2500px, AR between 1.1 (two-line) and 5.5 (long)
        if 1.1 <= aspect_ratio <= 5.5 and area > 2500:
            # Expand the crop slightly to ensure borders don't cut text
            pad_x, pad_y = int(w * 0.05), int(h * 0.05)
            x1 = max(0, x - pad_x)
            y1 = max(0, y - pad_y)
            x2 = min(original_bgr.shape[1], x + w + pad_x)
            y2 = min(original_bgr.shape[0], y + h + pad_y)
            
            cv2.rectangle(detected_color, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(detected_color, "COLOR", (x1, max(0, y1 - 8)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
            print(f"[DETECTOR] HSV Color crop: ({x1},{y1}) w={x2-x1} h={y2-y1} AR={aspect_ratio:.2f}")
            color_crop = original_bgr[y1:y2, x1:x2]  # real BGR
            return clahe_gray[y1:y2, x1:x2], color_crop, detected_color

    print("[DETECTOR] HSV color search missed.")
    return None, None, detected_color


def _detect_plate_contours(clahe_gray: np.ndarray, detected_color: np.ndarray, original_bgr: np.ndarray = None):
    """
    Classic OpenCV Edge & Contour Plate Locator.
    Returns (gray_crop, color_crop, annotated).
    """
    # 1. Edge detection
    edges = cv2.Canny(clahe_gray, 50, 150)
    
    # 2. Find contours
    contours, _ = cv2.findContours(edges.copy(), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:15]
    
    for c in contours:
        peri = cv2.arcLength(c, True)
        approx = cv2.approxPolyDP(c, 0.03 * peri, True)
        
        # A plate is roughly rectangular (4 to 8 vertices taking noise into account)
        if 4 <= len(approx) <= 8:
            x, y, w, h = cv2.boundingRect(c)
            aspect_ratio = float(w) / h
            # Indian plates are either long (1.8 - 5.0) or two-row (1.2 - 2.0)
            if 1.2 <= aspect_ratio <= 5.5 and w > 100 and h > 30:
                cv2.rectangle(detected_color, (x, y), (x+w, y+h), (0, 255, 0), 2)
                cv2.putText(detected_color, "CONTOUR", (x, max(0, y - 8)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
                print(f"[DETECTOR] Contour plate crop: ({x},{y}) w={w} h={h} AR={aspect_ratio:.2f}")
                gray_crop  = clahe_gray[y:y+h, x:x+w]
                # Use original color image if available; else fall back to CLAHE gray-as-BGR
                if original_bgr is not None:
                    color_crop = original_bgr[y:y+h, x:x+w]
                else:
                    color_crop = cv2.cvtColor(gray_crop, cv2.COLOR_GRAY2BGR)
                return gray_crop, color_crop, detected_color

    print("[DETECTOR] Contour search missed.")
    return None, None, detected_color


def _detect_plate_haar(clahe_gray: np.ndarray, detected_color: np.ndarray, original_bgr: np.ndarray = None):
    """Haar cascade fallback. Returns (gray_crop, color_crop, annotated)."""
    cascade_path = os.path.join(os.path.dirname(__file__), 'models', 'haarcascade_russian_plate_number.xml')
    try:
        cascade = cv2.CascadeClassifier(cascade_path)
    except Exception:
        return None, detected_color
    
    if cascade.empty():
        return None, detected_color

    plates = cascade.detectMultiScale(clahe_gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 20))
    if len(plates) > 0:
        x, y, w, h = plates[0]
        cv2.rectangle(detected_color, (x, y), (x+w, y+h), (0, 200, 255), 2)
        print(f"[DETECTOR] Haar plate crop: ({x},{y}) w={w} h={h}")
        gray_crop = clahe_gray[y:y+h, x:x+w]
        if original_bgr is not None:
            color_crop = original_bgr[y:y+h, x:x+w]
        else:
            color_crop = cv2.cvtColor(gray_crop, cv2.COLOR_GRAY2BGR)
        return gray_crop, color_crop, detected_color

    print("[DETECTOR] Haar cascade missed.")
    return None, None, detected_color


def process_pipeline(image_np: np.ndarray) -> dict:
    """
    5-step enhancement pipeline:
      1. Grayscale
      2. Denoise  (fastNlMeans)
      3. Sharpen  (unsharp mask)
      4. CLAHE    (local contrast)
      5. Detect   (YOLOv8 → Haar → full-image fallback)
    Returns base64 step snapshots + plate_crop numpy array for OCR.
    """
    # Resize to max 800px wide for speed
    if image_np.shape[1] > 800:
        ratio = 800 / image_np.shape[1]
        image_np = cv2.resize(image_np, (800, int(image_np.shape[0] * ratio)))

    # ── Step 1: Grayscale ────────────────────────────────────────────────────
    gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)

    # ── Step 2: Denoise ──────────────────────────────────────────────────────
    denoised = cv2.fastNlMeansDenoising(gray, h=10, templateWindowSize=7, searchWindowSize=21)

    # ── Step 3: Sharpen (unsharp mask is gentler than raw Laplacian) ─────────
    blurred   = cv2.GaussianBlur(denoised, (0, 0), 3)
    sharpened = cv2.addWeighted(denoised, 1.5, blurred, -0.5, 0)

    # ── Step 4: CLAHE ────────────────────────────────────────────────────────
    clahe_obj = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    clahe_img = clahe_obj.apply(sharpened)

    # ── Step 5: Plate Detection ──────────────────────────────────────────────
    clahe_bgr      = cv2.cvtColor(clahe_img, cv2.COLOR_GRAY2BGR)
    detected_color = clahe_bgr.copy()
    plate_crop       = None
    plate_crop_color = None   # real BGR crop — fed to FSRCNN enhancer

    # Step 5A: Neural Net Localization
    if USE_YOLO:
        plate_crop, plate_crop_color, detected_color = _detect_plate_yolo(clahe_bgr, image_np)

    # Step 5B: HSV Color Segmentation
    if plate_crop is None:
        plate_crop, plate_crop_color, detected_color = _detect_plate_hsv(clahe_img, image_np, detected_color)

    # Step 5C: Contour Refining
    if plate_crop is None:
        plate_crop, plate_crop_color, detected_color = _detect_plate_contours(clahe_img, detected_color, image_np)

    # Step 5D: Haar cascade
    if plate_crop is None:
        plate_crop, plate_crop_color, detected_color = _detect_plate_haar(clahe_img, detected_color, image_np)

    # Final fallback: full enhanced image
    if plate_crop is None:
        plate_crop       = clahe_img
        plate_crop_color = clahe_bgr
        print("[PROCESSOR] All detectors missed — passing full CLAHE image to OCR.")

    return {
        "steps": {
            "grayscale":      encode_image(gray),
            "denoised":       encode_image(denoised),
            "sharpened":      encode_image(sharpened),
            "clahe":          encode_image(clahe_img),
            "plate_detected": encode_image(detected_color)
        },
        "plate_crop":       plate_crop,        # grayscale — for standard OCR
        "plate_crop_color": plate_crop_color,  # BGR color — for FSRCNN enhancer
        "full_clahe":       clahe_img
    }

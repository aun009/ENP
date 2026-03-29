import cv2
import numpy as np
import base64
import os

def decode_base64_image(base64_str: str) -> np.ndarray:
    """Decodes a base64 string to an OpenCV BGR Numpy Array"""
    if "," in base64_str:
        base64_str = base64_str.split(",")[1]
    img_bytes = base64.b64decode(base64_str)
    img_arr = np.frombuffer(img_bytes, np.uint8)
    return cv2.imdecode(img_arr, cv2.IMREAD_COLOR)

def encode_image(img_np: np.ndarray) -> str:
    """Encodes an OpenCV image to a base64 string"""
    _, buffer = cv2.imencode('.jpg', img_np, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buffer).decode('utf-8')

def process_pipeline(image_np: np.ndarray) -> dict:
    """Runs the 5-step enhancement pipeline and returns base64 snapshots and crop"""
    
    # 1. Resize if too large
    if image_np.shape[1] > 640:
        ratio = 640 / image_np.shape[1]
        new_dim = (640, int(image_np.shape[0] * ratio))
        image_np = cv2.resize(image_np, new_dim)
        
    # Step 1: Grayscale
    gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    
    # Step 2: Denoise
    denoised = cv2.fastNlMeansDenoising(gray, h=10, templateWindowSize=7, searchWindowSize=21)
    
    # Step 3: Sharpen
    kernel = np.array([[-1, -1, -1], [-1, 9, -1], [-1, -1, -1]])
    sharpened = cv2.filter2D(denoised, -1, kernel)
    
    # Step 4: CLAHE
    clahe_obj = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    clahe_img = clahe_obj.apply(sharpened)
    
    # Step 5: Haar Detection
    cascade_path = os.path.join(os.path.dirname(__file__), 'models', 'haarcascade_russian_plate_number.xml')
    try:
        cascade = cv2.CascadeClassifier(cascade_path)
    except Exception:
        cascade = None
        
    detected_color = cv2.cvtColor(clahe_img, cv2.COLOR_GRAY2BGR)
    plate_crop = None
    
    if cascade and not cascade.empty():
        plates = cascade.detectMultiScale(clahe_img, scaleFactor=1.1, minNeighbors=5, minSize=(60, 20))
        if len(plates) > 0:
            x, y, w, h = plates[0]
            plate_crop = clahe_img[y:y+h, x:x+w]
            cv2.rectangle(detected_color, (x, y), (x+w, y+h), (0, 255, 0), 2)
            
    return {
        "steps": {
            "grayscale": encode_image(gray),
            "denoised": encode_image(denoised),
            "sharpened": encode_image(sharpened),
            "enhanced": encode_image(clahe_img),
            "plate_detected": encode_image(detected_color)
        },
        "plate_crop": plate_crop
    }

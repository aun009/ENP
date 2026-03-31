"""
cloud_ocr.py — Premium Enterprise API Integration for PlateRecognizer
"""
import requests
import cv2
import numpy as np

# Paste your free PlateRecognizer API token here
API_TOKEN = '4ab2ab7cf76fbf1d847596c4013ae6f8d6c16444' 

def read_plate_cloud(img_np: np.ndarray):
    """
    Sends the raw image to PlateRecognizer API.
    Returns the detected plate, confidence, and the bounding box.
    """
    url = 'https://api.platerecognizer.com/v1/plate-reader/'
    headers = {'Authorization': f'Token {API_TOKEN}'}
    
    # We tell the API to specifically look for Indian formatting
    data = {'regions': 'in'} 

    # Convert the numpy image back to a compressed JPEG file in memory
    success, encoded_image = cv2.imencode('.jpg', img_np)
    if not success:
        return {"success": False, "error": "Could not encode image for upload"}

    # Send the JPEG file securely to the Cloud API
    files = {'upload': ('image.jpg', encoded_image.tobytes(), 'image/jpeg')}
    
    try:
        response = requests.post(url, headers=headers, data=data, files=files)
        response.raise_for_status() # Check for 403 Forbidden or network errors
        data = response.json()
        
        # Check if the API actually found a vehicle/plate
        if 'results' in data and len(data['results']) > 0:
            best_result = data['results'][0] # Get the most confident plate
            
            # Extract data
            plate_text = best_result['plate'].upper() # API returns lowercase
            confidence = best_result['score'] * 100   # Convert 0.95 to 95.0%
            box = best_result['box']                  # {ymin, xmin, ymax, xmax}
            
            return {
                "success": True,
                "text": plate_text,
                "confidence": round(confidence, 1),
                "box": box
            }
        else:
            return {"success": False, "error": "No plates detected by cloud engine"}

    except Exception as e:
        print(f"[CLOUD API] Connection Failed: {e}")
        return {"success": False, "error": str(e)}

# Blur Image Enhancement in Vehicle Number Plate Recognition (ANPR)

A full-stack web application designed for traffic officers to scan vehicle number plates in the field using a webcam, run a real-time 5-step image enhancement pipeline, extract plate text via EasyOCR, and instantly retrieve owner details, document validity, and violation history from a mock system. Officers can seamlessly issue digital MVA challans, view session history, and generate live CSS-printable thermal receipts natively from the browser.

**Academic context:** B.Tech project for G H Raisoni College of Engineering and Management, Pune — Electronics & Telecommunication, 2025-2026.
**Team Members:** 
- Kiran Sutar (A-32)
- Mallinath Mudugule (A-34)
- Prachi Ghogare (A-46)
- Trimurti Mudugule (B-69)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
Ensure you have Python 3.10 or 3.11 installed. (Note: **Avoid Python 3.12** due to EasyOCR PyTorch incompatibilities).

### 2. Environment Setup
Install the critically pinned dependencies to avoid binary conflicts between OpenCV and EasyOCR:
```bash
python -m pip install -r requirements.txt
```

### 3. Model Dependency
You must manually download `haarcascade_russian_plate_number.xml` and place it strictly inside `backend/models/`.
Without this Haar Cascade XML, the 5th pipeline step mapping bounding boxes will fail.

### 4. Running the Project
The application is entirely portable and requires zero frontend build steps (`npm`, `webpack`, etc.).

**Terminal 1:** Boot the Flask REST API Backend
```bash
python backend/app.py
```
*(Leave this terminal running in the background. It mounts on `localhost:5000` with CORS natively enabled).*

**Terminal 2:** Launch the Officer Dashboard
Simply double-click `frontend/index.html` to open it in Chrome, Edge, or Firefox. 
Alternatively, serve it lightly:
```bash
cd frontend
python -m http.server 8080
```
Then navigate your browser to `http://localhost:8080`.

---

## 🖥 Application Workflow

1. **Authentication:** Enter any Mock Officer Name and Badge Number to instantiate a session context. The webcam attempts to lock down a 720p hardware constraint to conserve bandwidth implicitly.
2. **Webcam Scan:** Hold a physical image of a license plate up to the webcam and click **Capture Frame**. Or, use the alternate `Upload File` button if local hardware fails.
3. **Pipeline Staggering:** Visually observe the 5-step Python enhancement pipeline returned in Real-Time (Grayscale → Denoise → Sharpen → CLAHE → Haar Bounds).
4. **Digital Forms:** The UI parses missing dictionary contexts generating Red/Green conditional flag pills (e.g., `Insurance Expired`, `Clean Record`).
5. **Challan Issuance:** Click `Proceed to Challan`. The Motor Vehicles Act violations are strictly dict-locked. Issue the ticket to dynamically generate a CSS-bounded, printable `@media print` thermal ticket.
6. **Analytics Tracker:** Click `Session Dashboard` to lazy-load accurate `/api/stats` metrics.

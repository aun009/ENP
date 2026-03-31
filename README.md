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
cd backend
source .venv/bin/activate
python app.py
```
*(Ensure you have run `./setup_env.sh` first to create the compliant Python 3.11 environment).*

**Terminal 2:** Launch the Agency-Grade React Dashboard
```bash
cd frontend
npm install
npm run dev
```
Then navigate your browser to `http://localhost:5173`.

---

## 🖥 Application Workflow

1. **Integrated Biometric Login:** An officer must capture a photo to initiate a session, which is stored in the local command context.
2. **HUD-Enhanced Scanning:** The webcam feed features an ISRO-style HUD (Brackets, Crosshairs, Scanlines) to assist in targeting.
3. **5-Step AI Pipeline:** Visually observe the staggered enhancement stages (Grayscale → Denoise → Sharpen → CLAHE → Haar Detachment).
4. **Compliance Dossier:** The system performs a real-time RTO registry lookup to flag insurance/PUC expiry or blacklisted vehicle nodes.
5. **Mission-Critical Alerts:** Blacklisted vehicles trigger a full-screen red takeover with an audible chime and protocol protocols.
6. **E-Challan Issuance:** Officers can summon a slide-up panel to issue citations based on the MV Act and print thermal-style receipts.
7. **Intelligence Dashboard:** Interactive Recharts provide session-wide analytics on violation types and scan volumes.
8. **AI Enhancement Comparison:** After each scan, a 4-panel academic grid shows Input → Classical (CLAHE) → AI Deblurring (FSRCNN) → OCR Output, with a drag slider to compare before/after.

---

## 🤖 Phase 5: AI Blur Enhancement (Optional Add-on)

This phase adds deep-learning super-resolution (FSRCNN x4) to demonstrate measurable OCR improvement on blurred plates, directly proving the project thesis topic.

### Dependency Change

Phase 5 requires `opencv-contrib-python-headless` instead of `opencv-python-headless` (contrib includes `cv2.dnn_superres`):

```bash
# In backend/ with venv active:
pip uninstall opencv-python-headless opencv-python -y
pip install opencv-contrib-python-headless==4.10.0.84
```

> **Note:** The two packages conflict — do NOT have both installed simultaneously.

### Download the FSRCNN Model (~40 KB)

```bash
# The .pb files in opencv_contrib are Git LFS — use Saafke's repo instead:
wget -O backend/models/FSRCNN_x4.pb \
  "https://raw.githubusercontent.com/Saafke/FSRCNN_Tensorflow/master/models/FSRCNN_x4.pb"

# Manual download alternative:
# Visit: https://github.com/Saafke/FSRCNN_Tensorflow/tree/master/models
# Download FSRCNN_x4.pb and save it to: backend/models/FSRCNN_x4.pb
```

After downloading, restart Flask — look for:
```
[ENHANCER] FSRCNN x4 model loaded successfully — AI enhancement active
```

### Verification

```bash
cd backend && source .venv/bin/activate
python -c "import enhancer; print('AI available:', enhancer.is_available())"
# Expected: AI available: True
```

### Graceful Degradation (Without Model)

If the model file is not installed:
- API still processes all images via the 5-step classical pipeline
- The Enhancement Comparison panel 3 shows "AI Model Not Installed"
- All scans, OCR, DB lookups, and challan functions work normally

### Academic Report Screenshots

For best "before/after" content in your B.Tech project report:

1. Use a **blurry plate image** (motion blur or out-of-focus)
2. Run the scan — the 4-panel grid appears automatically above the results
3. **Screenshot the comparison widget** showing all 4 panels:
   - Panel 1: Input (Blurred)
   - Panel 2: Classical Enhancement (CLAHE)
   - Panel 3: AI Deblurring (FSRCNN 4× super-resolution)
   - Panel 4: OCR Output with extracted text
4. Use the **drag slider** to show reviewers live improvement between CLAHE and AI
5. Capture the **OCR confidence comparison** (standard % vs AI %) as quantitative proof


# 🚔 ANPR Intelligence — Blur Image Enhancement & Vehicle Number Plate Recognition

> **B.Tech Project | G H Raisoni College of Engineering and Management, Pune**  
> Department of Electronics & Telecommunication | Academic Year 2025–2026

A production-grade, full-stack web application for traffic officers to scan vehicle number plates using a webcam or uploaded image, run a real-time 5-step image enhancement pipeline, extract plate text via EasyOCR & Cloud OCR, and instantly retrieve the owner & vehicle details from a live **MySQL** database.

---

## 📸 Screenshots

```
┌───────────────────────────────────────────────────────────────┐
│  SCANNER              DASHBOARD         HISTORY        ABOUT  │
├────────────┬──────────────────────────────────────────────────┤
│ SCAN       │                                                   │
│ HISTORY    │   [  IND | MH 46 M 6429  ]  ← PLATE RENDER      │
│            │                                                   │
│ MH46M6429  │   OWNER FORENSICS        VEHICLE REGISTRY        │
│ ● Ajay...  │   Ajay Tiwari            HERO HONDA MOTORS LTD  │
│            │   Panvel, Maharashtra    Pleasure (2WN Scooter)  │
│            │                          Insurance ✅ [2026-12-29]│
│            │                          PUC       ✅ [2026-04-26]│
└────────────┴──────────────────────────────────────────────────┘
```

---

## ⚙️ System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                     REACT FRONTEND                       │
│   Vite + Tailwind CSS + Framer Motion + Recharts         │
│   ScannerPage → ResultPanel → DashboardPage              │
└────────────────────┬─────────────────────────────────────┘
                     │  HTTP REST (JSON)
                     ▼
┌──────────────────────────────────────────────────────────┐
│                  FLASK BACKEND (Python)                  │
│                                                          │
│  ① Decode Base64 Image                                   │
│  ② OpenCV 5-Step Enhancement Pipeline:                   │
│     Grayscale → Denoise → Sharpen → CLAHE → Detection   │
│  ③ EasyOCR Multi-Variant Recognition (9 presets)         │
│  ④ Cloud OCR (PlateRecognizer API) — enterprise grade    │
│  ⑤ State Code Validation Engine                          │
│  ⑥ Database Lookup → Response JSON                       │
└────────────┬─────────────────────┬───────────────────────┘
             │                     │
             ▼                     ▼
┌────────────────────┐   ┌─────────────────────────────────┐
│  MySQL Database    │   │   RapidAPI / VAHAN Live Lookup  │
│  (anpr_db)         │   │   (Fallback: Local MySQL DB)    │
│  vehicles table    │   └─────────────────────────────────┘
│  challans table    │
└────────────────────┘
```

---

## 🎓 Team

| Name | Roll No. | Role |
|---|---|---|
| Kiran Sutar | A-32 | Algorithm & Model Triage |
| Mallinath Mudugule | A-34 | Full-Stack Architecture |
| Prachi Ghogare | A-46 | UI/UX & Frontend |
| Trimurti Mudugule | B-69 | Backend & Database |

---

## 🛠️ Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend Framework | React + Vite | 18.x / 5.x |
| CSS | Tailwind CSS | 3.x |
| State Management | Zustand (with persist) | 4.x |
| Animations | Framer Motion | 11.x |
| Charts | Recharts | 2.x |
| Icons | Lucide React | — |
| Backend | Python + Flask | 3.11 / 3.1.x |
| CORS | flask-cors | 5.0.x |
| Computer Vision | OpenCV (contrib) | 4.10.x |
| OCR | EasyOCR | 1.7.x |
| AI Super-Res | OpenCV FSRCNN DNN | — |
| Data | Pandas + MySQL | 2.2.x / 8.x |
| MySQL Driver | mysql-connector-python | 9.6.x |
| Numpy | numpy | **1.26.4** (pinned!) |

> ⚠️ **CRITICAL:** Do NOT use `numpy 2.0+` — it breaks EasyOCR. Use Python **3.10 or 3.11** (not 3.12).

---

## 🪟 Windows Setup Guide (From Scratch)

> Follow these steps exactly in order on a **fresh Windows 10/11** machine.

### Step 1 — Install Required Software

Download and install all of the following:

| Software | Download Link | Notes |
|---|---|---|
| Python 3.11 | [python.org/downloads](https://www.python.org/downloads/release/python-3116/) | ✅ Check "Add to PATH" during install |
| Node.js 20 LTS | [nodejs.org](https://nodejs.org/en/download) | Includes npm automatically |
| Git | [git-scm.com](https://git-scm.com/download/win) | Use default options |
| MySQL Community Server 8.x | [dev.mysql.com/downloads/mysql](https://dev.mysql.com/downloads/mysql/) | Set root password: `Arun@123` |
| MySQL Workbench (optional GUI) | [dev.mysql.com/downloads/workbench](https://dev.mysql.com/downloads/workbench/) | For viewing database visually |
| DBeaver Community (optional GUI) | [dbeaver.io](https://dbeaver.io/download/) | Alternative database browser |

After installing MySQL, make sure the service is running:
- Open **Services** (search in Start Menu)
- Find **MySQL80** → right-click → **Start**

---

### Step 2 — Clone / Copy the Project

Open **Command Prompt** or **PowerShell** and navigate to where you want to place the project:

```bash
cd C:\Users\YourName\Desktop
```

If you have a ZIP, extract it. If cloning from Git:
```bash
git clone <your-repo-url> Traffic-ANPR
cd Traffic-ANPR
```

---

### Step 3 — Backend Setup (Python + Flask)

> All Python commands run from the `backend` folder.

```bash
cd backend
```

**3a. Create a virtual environment:**
```bash
python -m venv .venv
```

**3b. Activate the virtual environment:**
```bash
.venv\Scripts\activate
```
> You should see `(.venv)` appear at the start of your prompt.

**3c. Install all Python dependencies:**
```bash
pip install Flask==3.1.0 flask-cors==5.0.0 easyocr==1.7.0 numpy==1.26.4 pandas==2.2.0 requests==2.31.0 mysql-connector-python==9.6.0 opencv-contrib-python-headless==4.10.0.84
```

> ⏱️ EasyOCR will download AI models (~400MB) on first run. This is normal!

---

### Step 4 — Set Up the MySQL Database

Make sure MySQL is running, then run the automated setup script:

```bash
python setup_mysql.py
```

This script will:
1. Connect to your MySQL at `localhost` with `root` / `Arun@123`
2. Create the `anpr_db` database
3. Create the `vehicles` and `challans` tables
4. Import all demo vehicle entries from `db/vehicles.csv`

Expected output:
```
Initiating MySQL Database Setup...
[anpr_db] Database ensured.
[vehicles] Table ensured.
[challans] Table ensured.
MySQL Migration Complete! Inserted 10 new records from CSV.
```

---

### Step 5 — Start the Backend Server

Make sure your virtual environment is still **activated**, then:

```bash
python app.py
```

Expected output:
```
[ENHANCER] FSRCNN x4 model loaded successfully — AI enhancement active
 * Running on http://127.0.0.1:5000
 * Debug mode: on
```

> 🟢 Keep this terminal **open**. The backend must keep running while you use the app.

---

### Step 6 — Frontend Setup (React + Vite)

Open a **second** Command Prompt window and navigate to the frontend:

```bash
cd C:\Users\YourName\Desktop\Traffic-ANPR\frontend
```

**6a. Install Node.js packages:**
```bash
npm install
```

**6b. Start the development server:**
```bash
npm run dev
```

Expected output:
```
  VITE  v5.x.x  ready in 500ms

  ➜  Local:   http://localhost:5173/
```

---

### Step 7 — Open the App!

Open your browser and go to:

**http://localhost:5173**

You will see the ANPR Intelligence login screen. Enter any officer name and badge number to continue.

---

## 🔄 How the Image Processing Pipeline Works

When you upload or capture a number plate image, your backend runs it through 5 sequential enhancement steps:

```
Original Image
      │
      ▼
① GRAYSCALE CONVERSION
  (Removes color noise, isolates plate region)
      │
      ▼
② BILATERAL DENOISING
  (Preserves edges while smoothing blur artifacts)
      │
      ▼
③ UNSHARP MASK SHARPENING
  (Mathematically enhances edge definition)
      │
      ▼
④ CLAHE (Contrast Limited Adaptive Histogram Equalization)
  (Local contrast enhancement — critical for blurry images)
      │
      ▼  
⑤ HAAR CASCADE / HSV CONTOUR DETECTION
  (Locates and crops the number plate bounding box)
      │
      ▼
EASYOCR + CLOUD OCR (9 Multi-Variant Attempts)
      │
      ▼
STATE CODE VALIDATION ENGINE
  (Validates Indian format: MH 12 AB 1234)
      │
      ▼
MYSQL DATABASE LOOKUP / DATABASE NOT FOUND
```

---

## 🗄️ Database Tables

### `vehicles` Table

| Column | Type | Example |
|---|---|---|
| `plate` | VARCHAR | `MH 46 M 6429` |
| `clean_plate` | VARCHAR (indexed) | `MH46M6429` |
| `owner_name` | VARCHAR | `Ajay Tiwari` |
| `owner_address` | TEXT | `Panvel, Maharashtra` |
| `vehicle_type` | VARCHAR | `M-Cycle/Scooter(2WN)` |
| `vehicle_make` | VARCHAR | `HERO HONDA MOTORS LTD` |
| `vehicle_model` | VARCHAR | `PLEASURE` |
| `vehicle_year` | INT | `2011` |
| `registration_date` | DATE | `2011-04-27` |
| `insurance_expiry` | DATE | `2026-12-29` |
| `puc_expiry` | DATE | `2026-04-26` |
| `pending_violations` | JSON | `[]` |
| `blacklisted` | BOOLEAN | `FALSE` |

### `challans` Table

| Column | Type | Example |
|---|---|---|
| `challan_id` | VARCHAR | `MH-2026-00001` |
| `date` | DATE | `2026-03-31` |
| `plate` | VARCHAR | `MH46M6429` |
| `violation_type` | VARCHAR | `Signal Jump` |
| `fine_amount` | INT | `1000` |
| `officer_name` | VARCHAR | `Arun Kumar` |
| `payment_status` | VARCHAR | `Pending` |

---

## 📋 Adding New Test Plates (For Demo Day!)

Use the interactive tool before your presentation to register the specific plates you will be scanning:

```bash
cd backend
.venv\Scripts\activate        # Windows
python add_test_plate.py
```

Follow the prompts:
```
==================================================
 🚗 ANPR DEMO: REGISTER A CUSTOM TEST PLATE
==================================================
1. Enter Exact Number Plate (e.g. MH 12 AB 1234): MH 12 AB 1234
2. Enter Owner Name (e.g. Arun Kumar): Rahul Sharma
3. Enter Vehicle Make (e.g. Tata): Maruti Suzuki
4. Enter Vehicle Model (e.g. Nexon EV): Swift Dzire
5. Enter Vehicle Color (e.g. Black): White
```

The system will insert a fully valid record into MySQL. When you scan that plate image during your demo, the owner details appear instantly! ✅

---

## 🌐 API Reference

| Endpoint | Method | Description |
|---|---|---|
| `GET /` | GET | Health check — returns `{"status": "running"}` |
| `POST /api/process-image` | POST | Accepts `{"image": "<base64>"}`, returns full scan result |
| `POST /api/issue-challan` | POST | Creates new challan record in MySQL |
| `GET /api/history` | GET | Returns all scans from the current server session |
| `GET /api/stats` | GET | Returns patrol statistics for dashboard |

---

## 🚨 Common Troubleshooting

| Problem | Fix |
|---|---|
| `ModuleNotFoundError: cv2` | Run `pip install opencv-contrib-python-headless==4.10.0.84` |
| EasyOCR fails on install | Make sure Python is **3.11**, not 3.12 |
| `numpy` conflict error | Run `pip install numpy==1.26.4 --force-reinstall` |
| MySQL connection refused | Open Services → Start **MySQL80** |
| `anpr_db` not found | Run `python setup_mysql.py` from the backend folder |
| Frontend shows blank page | Make sure backend is running on port **5000** |
| `npm install` fails | Make sure Node.js 20 is installed: `node -v` |
| Flask CORS error | Both servers running? Backend on `:5000`, Frontend on `:5173` |
| Port 5000 in use (Windows) | Windows uses 5000 for AirPlay. Run Flask on port 5001: `app.run(port=5001)` |

---

## 🏁 Quick Start Checklist

Before your college demo, verify all of the following:

- [ ] MySQL service is **Running** on your laptop
- [ ] `.venv` is activated (`(.venv)` prefix visible in terminal)
- [ ] `python app.py` is running (port 5000) — keep terminal open!
- [ ] `npm run dev` is running (port 5173) — keep terminal open!
- [ ] You have run `python add_test_plate.py` for every plate image you plan to scan
- [ ] Open `http://localhost:5173` in browser — login as any officer
- [ ] Test with **ABOUT** tab to confirm student names display correctly

---

## 📁 Project File Structure

```
Traffic Photo Enhance/
├── README.md                  ← This file
├── requirements.txt           ← Python packages (root level)
│
├── backend/
│   ├── app.py                 ← Flask API server (main entry point)
│   ├── processor.py           ← 5-Step Image Enhancement Pipeline
│   ├── ocr_engine.py          ← EasyOCR + State Code Validation
│   ├── cloud_ocr.py           ← PlateRecognizer Cloud API bridge
│   ├── enhancer.py            ← FSRCNN AI Super-Resolution
│   ├── database.py            ← MySQL lookup logic (vehicles table)
│   ├── challan.py             ← MySQL insert logic (challans table)
│   ├── setup_mysql.py         ← One-time DB initialization script
│   ├── add_test_plate.py      ← Demo helper: register plates before demo
│   ├── requirements.txt       ← Backend-specific pip packages
│   ├── db/
│   │   └── vehicles.csv       ← Legacy mock data (imported into MySQL)
│   └── models/
│       └── (place YOLO best.pt here for better plate detection)
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx            ← Root layout + Navigation
        ├── App.css            ← Global cyber-dark design system
        ├── store/
        │   └── useStore.js    ← Zustand state (persists officer session)
        ├── components/
        │   ├── ResultPanel.jsx  ← Scan results: Owner + Vehicle cards
        │   ├── PlateRender.jsx  ← Indian number plate visualizer
        │   ├── ChallanModal.jsx ← Issue digital e-challan modal
        │   ├── LeftSidebar.jsx  ← Scan history panel
        │   └── LoginModal.jsx   ← Officer login gate
        ├── pages/
        │   ├── ScannerPage.jsx  ← Live webcam / upload scanning
        │   ├── DashboardPage.jsx← Analytics + compliance rate charts
        │   ├── HistoryPage.jsx  ← Full searchable scan log
        │   └── AboutPage.jsx    ← Team & project info
        └── services/
            └── api.js           ← Axios API calls to Flask
```

---

*Built with ❤️ by Team A-32, A-34, A-46, B-69 — G H Raisoni College, Pune*

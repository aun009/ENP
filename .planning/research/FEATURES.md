# Features Research — ANPR Traffic Enforcement System

## Table Stakes Features

These are the minimum features a traffic enforcement ANPR system must have. Missing any of these makes the demo non-functional.

### Vehicle & Owner Data Fields (Indian Context)

| Field | Category | Notes |
|---|---|---|
| License Plate (RC Number) | Vehicle | Primary lookup key |
| Registration Certificate (RC) Status | Vehicle | Active / Suspended / Expired |
| Vehicle Class | Vehicle | LMV, HMV, Two-Wheeler, Commercial |
| Make / Model / Year / Color | Vehicle | Identification |
| Registration Date / RTO | Vehicle | Jurisdiction info |
| Insurance Validity | Document | MITP (Motor Insurance) — mandatory |
| PUC Certificate Validity | Document | Pollution Under Control — mandatory |
| Owner Name / Age / Address | Owner | Identity |
| Driving License Number | Owner | Type: LMV / HMV / LMV+HMV |
| DL Validity Date | Owner | Expiry check |
| Pending Violations Count | History | For repeat offender detection |
| Blacklist Status | Flags | Stolen / Court order / Wanted |

### Indian Traffic Violations & Fines (Motor Vehicles Act 2019)

| Violation | Fine Amount | Notes |
|---|---|---|
| Over-speeding (LMV, 1st offence) | ₹1,000 | ₹2,000 for repeat |
| Signal Jumping | ₹1,000–₹5,000 | Varies by state |
| No Helmet (Two-wheeler rider) | ₹1,000 + DL suspension (3 months) | |
| No Seat Belt | ₹1,000 | |
| Drunk Driving (BAC > 0.03%) | ₹10,000 + imprisonment up to 6 months | |
| Expired Insurance | ₹2,000 (1st) / ₹4,000 (repeat) | |
| Expired PUC | ₹10,000 | Up from ₹1,000 under 2019 Act |
| No Parking | ₹500 | |
| Overloading | ₹20,000 + ₹2,000/tonne | |
| Dangerous Driving | ₹1,000–₹5,000 | |

### E-Challan Required Fields (Maharashtra Traffic Police)

- Unique Challan Number (e.g., `MH-YYYY-NNNNN`)
- Date & Time of Offence
- Location / Police Station
- Vehicle Registration Number
- Owner Name & Address
- Violation Type
- Fine Amount
- Payment deadline (30 days)
- Officer Name, Badge Number, Station
- Payment URL (e.g., `traffic.maharashtra.gov.in`)

---

## Differentiating Features

Features that elevate this from a basic lookup tool to an impressive demo:

### 5-Step Pipeline Visualization
- Display each intermediate image (grayscale → denoised → sharpened → CLAHE → detected)
- Staggered 500ms animation with active/complete states
- Makes the image processing "visible" — strong academic demo value

### Confidence Gauge
- Circular progress meter (CSS or Canvas) showing OCR confidence %
- Color-coded: green ≥90%, yellow 70–89%, red <70%
- Humanizes the AI accuracy concept for non-technical reviewers

### Officer Login with Photo Capture
- Webcam-based photo at session start
- Officer avatar shown in header throughout session
- Adds authenticity to the demo as a real field tool

### Auto-Flagging System
- Computed flags from DB data (not OCR) — reliable and demonstrable
- Blacklist alert with full-screen overlay + visual alarm
- Makes the "so what" of ANPR clear: not just reading plates, but acting on data

### Session Statistics Dashboard
- Total scans, violations issued, expired docs found in this session
- Bar chart of violations by type
- Demonstrates the analytical value of an ANPR system at scale

### Printable E-Challan
- `@media print` CSS to isolate challan card
- Official-looking challan format with all required fields
- High-value demo artifact: "you can actually print this"

---

## Anti-Features (Deliberately Excluded)

| Feature | Reason for Exclusion |
|---|---|
| Real-time video streaming / continuous detection | Complexity far exceeds academic scope; single-frame capture sufficient for demo |
| Cloud OCR APIs (Google Vision, AWS Rekognition) | Defeats the purpose of demonstrating local OpenCV/EasyOCR pipeline |
| GPU inference | Avoid CUDA setup dependency on lab machines; CPU EasyOCR is fine |
| Real police database integration | Legal constraints; CSV mock is appropriate for academic project |
| SQL/NoSQL database | Pandas CSV explicitly required by project spec |
| Mobile-responsive layout | Traffic officers use laptops/tablets; not a priority |
| Multi-officer sessions | Single-session login adequate for demo |
| Persistent scan history (survives restart) | In-memory list is sufficient; stated as acceptable in spec |

---

## Indian Traffic Context

### Number Plate Formats

**Standard Format (State-code based):**
```
SS DD LL NNNN
MH 12 AB 1234
```
- `SS` = State code (MH = Maharashtra, DL = Delhi, KA = Karnataka, etc.)
- `DD` = District code (01–99)
- `LL` = Series letters (A–ZZ)
- `NNNN` = 4-digit number (0001–9999)

**BH Series (Bharat Series — pan-India):**
```
YY BH NNNN LL
22 BH 1234 AA
```
- Introduced 2021 for transferable registration
- Cannot coexist with state plates on same vehicle

**Validation Regex:**
```regex
Standard: /^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}$/
BH Series: /^\d{2}BH\d{4}[A-Z]{1,2}$/
```

**Common OCR Misreadings on Indian Plates:**
- `0` ↔ `O` (in series letters position)
- `1` ↔ `I`
- `8` ↔ `B`
- `D` ↔ `0` (in number positions)

**Post-processing fix:** Use position-based correction — characters in letter positions (1-2, 5-6) should be alphabetic; characters in number positions (3-4, 7-10) should be numeric.

### Required Vehicle Documents (India)

| Document | Issuing Authority | Validity |
|---|---|---|
| Registration Certificate (RC) | RTO | 15 years (new), renewable |
| Driving Licence (DL) | RTO | 20 years or age 50, whichever earlier |
| Insurance (MITP) | Insurance company | 1 year (mandatory; 3rd-party minimum) |
| PUC Certificate | Authorized PUC centre | 6 months–1 year depending on vehicle age |

### Maharashtra Vehicle Data Fields in Mock CSV

For realistic mock data, use:
- Pune area addresses (Kothrud, Baner, Viman Nagar, Aundh, Hadapsar, etc.)
- Pune district code: `MH 12` or `MH 11` etc.
- Realistic license format: `MH-YYYY-NNNNN`
- randomuser.me for owner photos (cross-origin friendly for demo)

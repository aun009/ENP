import re
import warnings
import numpy as np

warnings.filterwarnings("ignore", category=UserWarning)

# ── Pillow 10+ Compatibility Patch ─────────────────────────────────────────
import PIL.Image
if not hasattr(PIL.Image, 'ANTIALIAS'):
    PIL.Image.ANTIALIAS = PIL.Image.LANCZOS
# ───────────────────────────────────────────────────────────────────────────

try:
    import easyocr
    # Also include Hindi ('hi') to handle IND label on Indian plates without confusing main text
    READER = easyocr.Reader(['en'], gpu=False, recognizer=True)
except ImportError:
    READER = None
    print("WARNING: easyocr is not installed.")

# ─── Advanced Validation Dictionaries ───
STATE_CODES = {
    "AN", "AP", "AR", "AS", "BR", "CH", "CG", "DD", "DL",
    "GA", "GJ", "HR", "HP", "JH", "JK", "KA", "KL", "LA", "LD", "MH",
    "ML", "MN", "MP", "MZ", "NL", "OD", "PB", "PY", "RJ", "SK",
    "TN", "TR", "TG", "UK", "UP", "WB"
}
LEGACY_CODES = {"TS", "OR", "DN", "UA"}
ALL_STATE_CODES = STATE_CODES | LEGACY_CODES

DIGIT_TO_LETTER = {'0': 'O', '1': 'I', '2': 'Z', '4': 'A', '5': 'S', '6': 'G', '7': 'T', '8': 'B'}
LETTER_TO_DIGIT = {'O': '0', 'I': '1', 'S': '5', 'B': '8', 'Z': '2', 'G': '6', 'D': '0', 'Q': '0', 'T': '7', 'A': '4', 'L': '1', 'J': '1'}
STRICT_DIGIT_LIKES = {'O': '0', 'I': '1', 'S': '5', 'B': '8', 'Z': '2', 'G': '6', 'D': '0', 'Q': '0'}

STATE_OCR_FIXES = {
    "XA": "KA", "X4": "KA", "K4": "KA", "DI": "DL", "D1": "DL", "0L": "DL", "OL": "DL",
    "0D": "OD", "O0": "OD", "01": "OD", "6A": "GA", "G4": "GA", "6J": "GJ", "8R": "BR",
    "8K": "BR", "N1": "NL", "C6": "CG", "T5": "TS", "7N": "TN", "7R": "TR", "76": "TG",
    "T6": "TG", "5K": "SK", "M2": "MZ", "HA": "HR", "0O": "OD"
}

RE_STANDARD = re.compile(r'^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$')
RE_BH = re.compile(r'^[0-9]{2}BH[0-9]{1,4}[A-Z]{1,2}$')

MAX_RTO = {
    "AN": 2, "AP": 40, "AR": 22, "AS": 34, "BR": 78, "CH": 4, "CG": 30, "DD": 6, "DL": 16,
    "GA": 12, "GJ": 39, "HR": 99, "HP": 99, "JH": 23, "JK": 22, "KA": 70, "KL": 99, "LA": 3,
    "LD": 9, "MH": 53, "ML": 10, "MN": 7, "MP": 76, "MZ": 8, "NL": 11, "OD": 35, "PB": 99,
    "PY": 5, "RJ": 53, "SK": 8, "TN": 99, "TR": 8, "TG": 38, "UK": 20, "UP": 95, "WB": 99,
    "TS": 38, "OR": 35, "DN": 6, "UA": 20,
}

_PATTERNS = [RE_STANDARD, RE_BH]

def _plate_score(plate):
    if plate in ("INVALID", "UNREADABLE"): return -1
    score = len(plate)
    m = re.match(r'^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$', plate)
    if m:
        state, rto, series, num = m.groups()
        if len(num) == 4: score += 5
        if len(rto) == 2: score += 2
        if 1 <= len(series) <= 2: score += 2
        max_rto = MAX_RTO.get(state)
        if max_rto is not None:
            if 1 <= int(rto) <= max_rto: score += 3
            else: score -= 5
    return score

def _try_bharat_series(raw):
    if RE_BH.match(raw): return raw
    bh_pos = raw.find("BH")
    if bh_pos >= 2:
        before, after = raw[:bh_pos], raw[bh_pos + 2:]
        year_part = ''.join(c if c.isdigit() else LETTER_TO_DIGIT.get(c, c) for c in before[-2:])
        if year_part.isdigit():
            cand = year_part + "BH" + after
            if RE_BH.match(cand): return cand
    return None

def _fix_state_codes(raw):
    prefix = raw[:2]
    if prefix in ALL_STATE_CODES: return [raw]
    results, seen = [], set()
    if prefix in STATE_OCR_FIXES:
        fixed = STATE_OCR_FIXES[prefix]
        results.append(fixed + raw[2:])
        seen.add(fixed)
    
    c0_opt = [raw[0]] + ([DIGIT_TO_LETTER[raw[0]]] if raw[0] in DIGIT_TO_LETTER else [])
    c1_opt = [raw[1]] + ([DIGIT_TO_LETTER[raw[1]]] if raw[1] in DIGIT_TO_LETTER else [])
    if raw[0] == '0': c0_opt.append('D')
    if raw[1] == '0': c1_opt.extend(['D', 'L'])
    
    extra = {'X':'K', 'N':'H', 'H':'N', 'W':'M', 'V':'U', 'U':'V', 'R':'P', 'P':'R'}
    if raw[0] in extra: c0_opt.append(extra[raw[0]])
    if raw[1] in extra: c1_opt.append(extra[raw[1]])
    
    for c0 in c0_opt:
        for c1 in c1_opt:
            code = c0 + c1
            if code in ALL_STATE_CODES and code != prefix and code not in seen:
                results.append(code + raw[2:])
                seen.add(code)
    return results if results else [raw]

def _is_valid_rto(state, rto_str):
    if not rto_str.isdigit() or int(rto_str) == 0: return False
    return int(rto_str) <= MAX_RTO.get(state, 99)

def _try_parse_with_rto(state, rest, rto_len):
    if rto_len > len(rest): return None
    rto_chars = list(rest[:rto_len])
    for i in range(len(rto_chars)):
        if rto_chars[i] in STRICT_DIGIT_LIKES: rto_chars[i] = STRICT_DIGIT_LIKES[rto_chars[i]]
    rto = ''.join(rto_chars)
    if not rto.isdigit() or not _is_valid_rto(state, rto): return None
    
    remaining = rest[rto_len:]
    if not remaining: return None
    
    num_start = len(remaining)
    for j in range(len(remaining) - 1, -1, -1):
        if remaining[j].isdigit() or remaining[j] in STRICT_DIGIT_LIKES: num_start = j
        else: break
        
    if num_start == len(remaining): return None
    series_raw, number_raw = remaining[:num_start], remaining[num_start:]
    
    number = ''.join(LETTER_TO_DIGIT.get(c, c) for c in number_raw)
    if not number.isdigit() or len(number) > 4 or len(number) == 0: return None
    number = number.zfill(4)
    
    series_chars = []
    for ch in series_raw:
        if ch.isdigit():
            rep = DIGIT_TO_LETTER.get(ch, ch)
            if rep in ('O', 'I'): return None
            series_chars.append(rep)
        elif ch in ('O', 'I'): return None
        else: series_chars.append(ch)
        
    series = ''.join(series_chars)
    if (series and not series.isalpha()) or len(series) > 3: return None
    
    cand = state + rto + series + number
    return cand if RE_STANDARD.match(cand) else None

def _reparse_flexible(state, rest):
    candidates = []
    for rto_len in (2, 1):
        if rto_len > len(rest) or (rto_len == 1 and state != "DL"): continue
        rto = ''.join(LETTER_TO_DIGIT.get(c, c) for c in rest[:rto_len])
        if not rto.isdigit() or not _is_valid_rto(state, rto): continue
        
        tail = rest[rto_len:]
        for slen in range(0, min(4, len(tail))):
            series_raw, num_raw = tail[:slen], tail[slen:]
            if not num_raw: continue
            
            valid_series, series_chars = True, []
            for ch in series_raw:
                if ch.isdigit():
                    rep = DIGIT_TO_LETTER.get(ch, ch)
                    if rep in ('O', 'I'): valid_series = False; break
                    series_chars.append(rep)
                elif ch.isalpha() and ch not in ('O', 'I'): series_chars.append(ch)
                else: valid_series = False; break
            if not valid_series: continue
            series = ''.join(series_chars)
            
            number = ''.join(LETTER_TO_DIGIT.get(c, c) for c in num_raw)
            if not number.isdigit() or len(number) > 4 or len(number) == 0: continue
            number = number.zfill(4)
            
            cand = state + rto + series + number
            if RE_STANDARD.match(cand): candidates.append(cand)
            
    return max(candidates, key=_plate_score) if candidates else None

def _parse_plate_body(state, rest):
    if len(rest) < 3: return None
    leading_digits = sum(1 for c in rest[:2] if c.isdigit())
    if leading_digits == 0: return None
    
    rto_attempts = []
    if state == "DL":
        if leading_digits >= 1: rto_attempts.append(1)
        if leading_digits >= 2: rto_attempts.append(2)
    else:
        if leading_digits >= 2: rto_attempts.append(2)
        elif leading_digits == 1 and len(rest) > 1 and rest[1] in STRICT_DIGIT_LIKES:
            rto_attempts.append(2)
            
    candidates = []
    for rlen in rto_attempts:
        res = _try_parse_with_rto(state, rest, rlen)
        if res: candidates.append(res)
        
    if not candidates: return _reparse_flexible(state, rest)
    return max(candidates, key=_plate_score)

def _extract_plate_pattern(text: str) -> str:
    """Smart post processing ported from advanced OCR mapping engine"""
    text = re.sub(r'(?i)\b(?:IND|INDIA|BHARAT|IN)\b', '', text)
    text = re.sub(r"(?i)I\s*N\s*[D0O'`\|.,]*", "", text)
    raw = re.sub(r'[^A-Z0-9]', '', text.upper())
    
    if len(raw) < 4: return raw
    
    bh_cand = _try_bharat_series(raw)
    if bh_cand: return bh_cand
    
    offset_raw = raw
    if raw[:2] not in ALL_STATE_CODES:
        for i in range(1, min(4, len(raw)-4)):
            if raw[i:i+2] in ALL_STATE_CODES:
                offset_raw = raw[i:]
                break
                
    candidates_raw = _fix_state_codes(offset_raw)
    if raw != offset_raw: candidates_raw.extend(_fix_state_codes(raw))
    
    all_cands = []
    for fixed in candidates_raw:
        if len(fixed) < 5 or fixed[:2] not in ALL_STATE_CODES: continue
        cand = _parse_plate_body(fixed[:2], fixed[2:])
        if cand: all_cands.append(cand)
        
    if all_cands:
        return max(all_cands, key=_plate_score)
    return raw  # Fallback to pure string so caller still has *something*



def _preprocess_variants(img_gray: np.ndarray):
    """
    Generate multiple preprocessing variants of the image.
    Returns a list of numpy arrays to try with EasyOCR.
    """
    import cv2
    h, w = img_gray.shape[:2]

    # Ensure colour-safe
    if len(img_gray.shape) == 3:
        img_gray = cv2.cvtColor(img_gray, cv2.COLOR_BGR2GRAY)

    variants = []

    # --- Variant A: upscale + bilateral filter (keeps edges, removes emboss noise) ---
    scale = max(1, 300 // max(h, 1))
    up = cv2.resize(img_gray, (w * scale, h * scale), interpolation=cv2.INTER_CUBIC)
    bilateral = cv2.bilateralFilter(up, 11, 17, 17)
    variants.append(('bilateral', bilateral))

    # --- Variant B: upscale + Otsu threshold ---
    _, otsu = cv2.threshold(up, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    variants.append(('otsu', otsu))

    # --- Variant C: upscale + inverted Otsu (dark bg plates) ---
    variants.append(('otsu_inv', cv2.bitwise_not(otsu)))

    # --- Variant D: CLAHE on upscaled (local contrast boost) ---
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(4, 4))
    clahe_img = clahe.apply(up)
    variants.append(('clahe', clahe_img))

    # --- Variant E: Unsharp mask — sharpens digit edges (fixes 9↔0, 8↔0 confusion) ---
    blurred = cv2.GaussianBlur(up, (0, 0), 3)
    sharpened = cv2.addWeighted(up, 1.8, blurred, -0.8, 0)
    variants.append(('sharp', sharpened))

    # --- Variant F: Morphological close → Otsu (fills gaps in broken digits like 9, 4, 8) ---
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    closed = cv2.morphologyEx(up, cv2.MORPH_CLOSE, kernel)
    _, otsu_closed = cv2.threshold(closed, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    variants.append(('morph_close', otsu_closed))

    # --- Variant G: Gamma correction (brightens dark plates, separates digit strokes) ---
    gamma = 1.4
    lut = np.array([min(255, int((i / 255.0) ** (1.0 / gamma) * 255)) for i in range(256)], dtype=np.uint8)
    gamma_img = cv2.LUT(up, lut)
    variants.append(('gamma', gamma_img))

    # --- Variant H: Adaptive Gaussian Threshold (THE most powerful fix for digit confusion) ---
    # Forces each pixel strictly black/white based on local neighbourhood.
    # Eliminates shadow gradients from bumper/grille that cause 9→0, 8→B misreads.
    # blockSize must be odd; C=10 removes background texture without cutting thin strokes.
    block = max(11, (w * scale // 20) | 1)  # ~5% of width, forced odd
    adapt = cv2.adaptiveThreshold(up, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                   cv2.THRESH_BINARY, block, 10)
    variants.append(('adapt_thresh', adapt))
    # Also try inverted (dark text on bright bg plates vs bright text on dark bg)
    variants.append(('adapt_thresh_inv', cv2.bitwise_not(adapt)))

    return variants


# Valid characters on Indian number plates — restricts EasyOCR hallucinations
_PLATE_ALLOWLIST = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

def _run_ocr_on(img_np: np.ndarray, label: str) -> tuple:
    """Run EasyOCR on one image variant. Return (best_clean_text, confidence)."""
    results = READER.readtext(
        img_np,
        detail=1,
        paragraph=False,
        batch_size=1,
        allowlist=_PLATE_ALLOWLIST,   # Only plate-valid chars — kills special char hallucinations
        contrast_ths=0.1,             # Read lower-contrast regions (catches faded digits)
        adjust_contrast=0.5,          # Auto-boost contrast before recognition
        text_threshold=0.6,           # Stricter threshold — rejects low-confidence detections
        low_text=0.3,                 # Minimum text confidence per pixel group
    )
    if not results:
        return '', 0.0

    # Sort by X-center of each bounding box — gives correct L→R reading order
    # on single-line plates even when slightly tilted. The old (Y, X) sort treated
    # tiny tilt as multi-line text, producing scrambled output like 'EE0MH20'.
    results_sorted = sorted(results, key=lambda r: (r[0][0][0] + r[0][2][0]) / 2)
    joined_raw = ' '.join(r[1] for r in results_sorted)
    avg_conf   = sum(r[2] for r in results_sorted) / len(results_sorted)

    # Try to extract plate pattern
    plate = _extract_plate_pattern(joined_raw)
    print(f"[OCR/{label}] raw='{joined_raw}' → plate='{plate}' conf={avg_conf:.2f}")
    return plate, avg_conf


def extract_text(plate_crop_np) -> dict:
    """
    Extracts number plate text from an image using multi-variant EasyOCR strategy.
    Works best on Indian HSRP plates (white/yellow background, embossed characters).
    """
    if plate_crop_np is None or plate_crop_np.size == 0 or READER is None:
        print("[OCR] No image provided")
        return {"text": "", "confidence": 0, "success": False, "raw": ""}

    variants = _preprocess_variants(plate_crop_np)

    best_text = ""
    best_conf = 0.0

    _VALID_STATES = {
        'AP', 'AR', 'AS', 'BR', 'CG', 'GA', 'GJ', 'HR', 'HP', 'JH', 'KA', 'KL', 'MP', 'MH', 
        'MN', 'ML', 'MZ', 'NL', 'OD', 'PB', 'RJ', 'SK', 'TN', 'TS', 'TR', 'UP', 'UK', 'WB', 
        'AN', 'CH', 'DH', 'DD', 'DL', 'JK', 'LA', 'LD', 'PY'
    }

    for label, img in variants:
        text, conf = _run_ocr_on(img, label)
        if not text:
            continue

        # Score: confidence + bonus if it matches Indian plate regex
        is_valid = any(p.fullmatch(text) for p in _PATTERNS)
        
        # Super-bonus for valid Indian State Code (fixes LH/MI hallucinations)
        state_bonus = 0.0
        if is_valid and len(text) >= 2:
            if text[:2] in _VALID_STATES or text[2:4] == 'BH':
                state_bonus = 0.5
                
        score = conf + (0.4 if is_valid else 0.0) + state_bonus
        print(f"[OCR/{label}] score={score:.2f} valid={is_valid} state_bonus={state_bonus}")

        if score > best_conf:
            best_conf = score
            best_text = text

    if not best_text:
        print("[OCR] No plate text detected across all variants")
        return {"text": "", "confidence": 0, "success": False, "raw": ""}

    final_conf = min(round((best_conf / 1.9) * 100, 1), 99.9)  # normalise regex + state bonus out
    print(f"[OCR] ✅ Final: '{best_text}' ({final_conf}%)")

    return {
        "text": best_text,
        "confidence": final_conf,
        "success": True,
        "raw": best_text
    }

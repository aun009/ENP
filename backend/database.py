import pandas as pd
import json
import datetime
import os

_df_vehicles = None

def _get_vehicles_df():
    global _df_vehicles
    if _df_vehicles is None:
        csv_path = os.path.join(os.path.dirname(__file__), 'db', 'vehicles.csv')
        _df_vehicles = pd.read_csv(csv_path)
    return _df_vehicles

def lookup_plate(plate_text: str) -> dict:
    """Looks up a vehicle by plate and computes dynamic flags."""
    df = _get_vehicles_df()
    
    # 1. Clean query
    plate_query = plate_text.replace(" ", "").upper()
    
    # 2. Clean df plates for comparison safely without SettingWithCopyWarning
    df = df.copy()
    df['clean_plate'] = df['plate'].str.replace(' ', '', regex=False).str.upper()
    
    # Locate row
    match = df[df['clean_plate'] == plate_query]
    
    # 3. Handle not found
    if match.empty:
        return {
            "success": True,
            "vehicle": None,
            "owner": None,
            "flags": {"not_found": True}
        }
        
    row = match.iloc[0]
    
    # Extract Expiries
    insurance_expiry = row['insurance_expiry']
    puc_expiry = row['puc_expiry']
    license_expiry = row['license_expiry']
    
    # Safe parse JSON
    try:
        pending_violations = json.loads(row['pending_violations'])
    except Exception:
        pending_violations = []
        
    # Check boolean values correctly
    is_blacklisted = str(row['blacklisted']).strip().lower() in ['true', '1', 'yes']

    # 7. Compute Flags Dynamically
    today_str = datetime.date.today().isoformat()
    
    flags = {
        "not_found": False,
        "insurance_expired": insurance_expiry < today_str,
        "puc_expired": puc_expiry < today_str,
        "license_expired": license_expiry < today_str,
        "repeat_offender": len(pending_violations) >= 3,
        "blacklisted": is_blacklisted
    }
    
    # 4. Parse row data
    vehicle = {
        "plate": row['plate'],
        "vehicle_type": row['vehicle_type'],
        "vehicle_make": row['vehicle_make'],
        "vehicle_model": row['vehicle_model'],
        "vehicle_year": int(row['vehicle_year']),
        "vehicle_color": row['vehicle_color'],
        "registration_date": row['registration_date'],
        "insurance_expiry": insurance_expiry,
        "puc_expiry": puc_expiry
    }
    
    owner = {
        "owner_name": row['owner_name'],
        "owner_age": int(row['owner_age']),
        "owner_address": row['owner_address'],
        "owner_photo_url": row['owner_photo_url'],
        "license_number": row['license_number'],
        "license_type": row['license_type'],
        "license_expiry": license_expiry
    }
    
    return {
        "success": True,
        "vehicle": vehicle,
        "owner": owner,
        "violations": pending_violations,
        "flags": flags
    }

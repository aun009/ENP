import mysql.connector
import json
import datetime
import requests

# MySQL Deployment Credentials
DB_HOST = "localhost"
DB_USER = "root"
DB_PASS = "Arun@123"
DB_NAME = "anpr_db"

def _get_db_connection():
    """Generates a fresh MySQL connection to prevent timeout drops during demos."""
    return mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASS,
        database=DB_NAME
    )

def _fetch_rapidapi_vahan(plate_query: str) -> dict:
    """Live API configuration (Retained from pristine codebase)."""
    url = "https://rto-vehicle-details.p.rapidapi.com/api4"
    payload = {"reg": plate_query}
    headers = {
        'x-rapidapi-key': "dfb3823c62mshcf0fca667601dd4p1e00cdjsn239d9a7f4f58",
        'x-rapidapi-host': "rto-vehicle-details.p.rapidapi.com",
        'Content-Type': "application/json"
    }
    
    # Fast timeout to allow MySQL fallback
    response = requests.post(url, json=payload, headers=headers, timeout=5)
    response.raise_for_status() 
    
    data = response.json()
    if not isinstance(data, dict) or "ownerName" not in str(data):
        raise ValueError("Invalid RapidAPI format")
    return data

def lookup_plate(plate_text: str) -> dict:
    """
    Executes a Multi-Tier Architecture:
    1. Attempts Live RapidAPI lookup.
    2. Falls back to executing parameterized SELECT queries against the MySQL RDBMS.
    """
    plate_query = plate_text.replace(" ", "").upper()
    today_str = datetime.date.today().isoformat()
    
    # ─── PHASE 1: LIVE RTO INTEGRATION ───
    try:
        live_data = _fetch_rapidapi_vahan(plate_query)
        
        vehicle = {
            "plate": plate_query,
            "vehicle_class": live_data.get("rcClass", live_data.get("vehicleCategory", "LMV")),
            "make": live_data.get("makerDescription", "UNKNOWN"),
            "model": live_data.get("makerModel", ""),
            "year": int(str(live_data.get("registrationDate", "2020"))[:4]) if live_data.get("registrationDate") else 2020,
            "color": live_data.get("color", "UNKNOWN"),
            "registration_date": str(live_data.get("registrationDate", today_str)),
            "insurance_expiry": str(live_data.get("insuranceUpto", "2099-01-01")),
            "puc_expiry": str(live_data.get("puccUpto", "2099-01-01"))
        }
        owner = {
            "name": str(live_data.get("ownerName", "LIVE IDENTIFIED")),
            "age": 99,
            "address": str(live_data.get("presentAddress", "LIVE PROTECTED")),
            "photo_url": "/api/static/mock_owner.jpg",
            "license_number": "REDACTED",
            "type": vehicle["vehicle_class"],
            "license_expiry": "2099-01-01"
        }
        
        ins_expr = vehicle["insurance_expiry"] < today_str if '-' in vehicle["insurance_expiry"] else False
        puc_expr = vehicle["puc_expiry"] < today_str if '-' in vehicle["puc_expiry"] else False
        
        return {
            "success": True,
            "vehicle": vehicle,
            "owner": owner,
            "violations": [],
            "flags": {
                "not_found": False,
                "insurance_expired": ins_expr,
                "puc_expired": puc_expr,
                "license_expired": False,
                "repeat_offender": False, 
                "blacklisted": live_data.get("blackListStatus", "") != ""
            },
            "datasource": "LIVE_RAPID_API"
        }
    except Exception as e:
        print(f"[API FALLBACK] RapidAPI offline or limited for {plate_query}. Routing to Local MySQL Cluster.")

    # ─── PHASE 2: LOCAL MySQL RDBMS EXECUTION ───
    try:
        conn = _get_db_connection()
        cursor = conn.cursor(dictionary=True) # Return rows as dicts
        
        # Execute Parameterized SQL to prevent Injection attacks
        cursor.execute("SELECT * FROM vehicles WHERE clean_plate = %s LIMIT 1", (plate_query,))
        row = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        # Determine strict DB miss
        if not row:
            return {
                "success": True,
                "vehicle": None,
                "owner": None,
                "flags": {"not_found": True}
            }
            
        # Parse Dates safely
        ins_date = str(row['insurance_expiry']) if row.get('insurance_expiry') else '2099-01-01'
        puc_date = str(row['puc_expiry']) if row.get('puc_expiry') else '2099-01-01'
        lic_date = str(row['license_expiry']) if row.get('license_expiry') else '2099-01-01'
            
        # Parse JSON
        try:
            pending_violations = json.loads(row['pending_violations']) if row.get('pending_violations') else []
        except:
            pending_violations = []
            
        flags = {
            "not_found": False,
            "insurance_expired": ins_date < today_str,
            "puc_expired": puc_date < today_str,
            "license_expired": lic_date < today_str,
            "repeat_offender": len(pending_violations) >= 3,
            "blacklisted": bool(row.get('blacklisted', False))
        }
        
        return {
            "success": True,
            "datasource": "MYSQL_INTERNAL_DB",
            "vehicle": {
                "plate": row.get('plate', ''),
                "vehicle_class": row.get('vehicle_type', ''),
                "make": row.get('vehicle_make', ''),
                "model": row.get('vehicle_model', ''),
                "year": int(row['vehicle_year']) if row.get('vehicle_year') else 2020,
                "color": row.get('vehicle_color', ''),
                "registration_date": str(row['registration_date']) if row.get('registration_date') else '2020-01-01',
                "insurance_expiry": ins_date,
                "puc_expiry": puc_date
            },
            "owner": {
                "name": row['owner_name'],
                "age": int(row['owner_age']) if row['owner_age'] else 30,
                "address": row['owner_address'],
                "photo_url": row['owner_photo_url'],
                "license_number": row['license_number'],
                "type": row['license_type'],
                "license_expiry": lic_date
            },
            "violations": pending_violations,
            "flags": flags
        }
        
    except mysql.connector.Error as err:
        print(f"[MYSQL FATAL] Database Error: {err}")
        # In a hard crash, return gracefully rather than crashing the API
        return {
            "success": False,
            "error": "CRITICAL: Database Offline. Ensure MySQL is running via Control Panel."
        }

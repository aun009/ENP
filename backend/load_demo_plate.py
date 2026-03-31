import mysql.connector

try:
    conn = mysql.connector.connect(host="localhost", user="root", password="Arun@123", database="anpr_db")
    cursor = conn.cursor()
    
    insert_sql = """
    INSERT INTO vehicles (
        plate, clean_plate, owner_name, owner_age, owner_address, owner_photo_url,
        license_number, license_type, license_expiry, vehicle_type, vehicle_make,
        vehicle_model, vehicle_year, vehicle_color, registration_date, 
        insurance_expiry, puc_expiry, pending_violations, blacklisted
    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    ON DUPLICATE KEY UPDATE 
        owner_name=VALUES(owner_name), vehicle_make=VALUES(vehicle_make), vehicle_model=VALUES(vehicle_model),
        vehicle_type=VALUES(vehicle_type), registration_date=VALUES(registration_date), insurance_expiry=VALUES(insurance_expiry)
    """
    
    values = (
        "MH 46 M 6429",
        "MH46M6429",
        "Ajay Tiwari", # Fills the *****A *******I ***I mask from VAHAN perfectly
        34,
        "Panvel, Maharashtra",
        "https://randomuser.me/api/portraits/men/45.jpg",
        "MH462011000123",
        "MCWG",
        "2030-04-26",
        "Two-Wheeler",
        "HERO HONDA",
        "PLEASURE",
        2011,
        "Grey",
        "2011-04-27",
        "2026-12-29",
        "2026-04-26",
        "[]",
        False
    )
    
    cursor.execute(insert_sql, values)
    conn.commit()
    print("SUCCESS")
except Exception as e:
    print(f"FAILED: {e}")
finally:
    if 'cursor' in locals(): cursor.close()
    if 'conn' in locals(): conn.close()

import mysql.connector
import datetime

DB_HOST = "localhost"
DB_USER = "root"
DB_PASS = "Arun@123"
DB_NAME = "anpr_db"

def add_demo_plate():
    print("="*50)
    print(" 🚗 ANPR DEMO: REGISTER A CUSTOM TEST PLATE")
    print("="*50)
    print("Enter the details of the vehicle you want to test in your demo.")
    
    plate = input("1. Enter Exact Number Plate (e.g. MH 12 AB 1234): ").strip()
    owner = input("2. Enter Owner Name (e.g. Arun Kumar): ").strip()
    make  = input("3. Enter Vehicle Make (e.g. Tata): ").strip()
    model = input("4. Enter Vehicle Model (e.g. Nexon EV): ").strip()
    color = input("5. Enter Vehicle Color (e.g. Black): ").strip()
    
    # Auto-generate a really clean, demo-ready profile
    clean_plate = plate.replace(" ", "").upper()
    
    try:
        conn = mysql.connector.connect(host=DB_HOST, user=DB_USER, password=DB_PASS, database=DB_NAME)
        cursor = conn.cursor()
        
        insert_sql = """
        INSERT INTO vehicles (
            plate, clean_plate, owner_name, owner_age, owner_address, owner_photo_url,
            license_number, license_type, license_expiry, vehicle_type, vehicle_make,
            vehicle_model, vehicle_year, vehicle_color, registration_date, 
            insurance_expiry, puc_expiry, pending_violations, blacklisted
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE 
            owner_name=VALUES(owner_name), vehicle_make=VALUES(vehicle_make), vehicle_model=VALUES(vehicle_model)
        """
        
        # We future-date expiries so they show "VALID" in the dashboard.
        values = (
            plate,
            clean_plate,
            owner if owner else "DEMO OWNER",
            25,
            "G H Raisoni College, Pune",
            "https://randomuser.me/api/portraits/lego/1.jpg", 
            "MH122026DEMO", 
            "LMV", 
            "2030-01-01", 
            "LMV", 
            make if make else "DEMO CAR", 
            model if model else "PROTOTYPE", 
            2026, 
            color if color else "Unknown", 
            "2026-01-01", 
            "2030-01-01", # Insurance
            "2030-01-01", # PUC
            "[]", 
            False # Not blacklisted
        )
        
        cursor.execute(insert_sql, values)
        conn.commit()
        
        print("\n✅ SUCCESS! Plate Registered in MySQL.")
        print(f"When you scan '{plate}' in your React dashboard, it will now show up instantly!")
        
    except Exception as e:
        print(f"\n❌ ERROR saving to Database: {e}")
    finally:
        if 'cursor' in locals(): cursor.close()
        if 'conn' in locals(): conn.close()

if __name__ == "__main__":
    add_demo_plate()

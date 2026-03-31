import mysql.connector
import pandas as pd
import json
import os
import math

DB_HOST = "localhost"
DB_USER = "root"
DB_PASS = "Arun@123"
DB_NAME = "anpr_db"

def connect(use_db=True):
    return mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASS,
        database=DB_NAME if use_db else None
    )

def setup_database():
    print("Initiating MySQL Database Setup...")
    
    # 1. Create DB
    conn = connect(use_db=False)
    cursor = conn.cursor()
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME}")
    print(f"[{DB_NAME}] Database ensured.")
    cursor.close()
    conn.close()

    # 2. Reconnect and Create Tables
    conn = connect()
    cursor = conn.cursor()

    create_vehicles_sql = """
    CREATE TABLE IF NOT EXISTS vehicles (
        plate VARCHAR(100) PRIMARY KEY,
        clean_plate VARCHAR(100) UNIQUE NOT NULL,
        owner_name VARCHAR(255),
        owner_age INT,
        owner_address TEXT,
        owner_photo_url TEXT,
        license_number VARCHAR(100),
        license_type VARCHAR(100),
        license_expiry DATE,
        vehicle_type VARCHAR(100),
        vehicle_make VARCHAR(100),
        vehicle_model VARCHAR(100),
        vehicle_year INT,
        vehicle_color VARCHAR(100),
        registration_date DATE,
        insurance_expiry DATE,
        puc_expiry DATE,
        pending_violations JSON,
        blacklisted BOOLEAN
    )
    """
    cursor.execute(create_vehicles_sql)
    print("[vehicles] Table ensured.")

    create_challans_sql = """
    CREATE TABLE IF NOT EXISTS challans (
        challan_id VARCHAR(100) PRIMARY KEY,
        date DATE,
        time TIME,
        plate VARCHAR(100),
        owner_name VARCHAR(255),
        violation_type VARCHAR(255),
        fine_amount INT,
        officer_name VARCHAR(255),
        officer_badge VARCHAR(100),
        officer_station VARCHAR(255),
        payment_status VARCHAR(100)
    )
    """
    cursor.execute(create_challans_sql)
    print("[challans] Table ensured.")

    # 3. Import CSV Data into MySQL safely
    vehicles_csv_path = os.path.join(os.path.dirname(__file__), 'db', 'vehicles.csv')
    if os.path.exists(vehicles_csv_path):
        print(f"Found CSV mock database. Synchronizing to MySQL...")
        df = pd.read_csv(vehicles_csv_path)
        
        insert_sql = """
        INSERT IGNORE INTO vehicles (
            plate, clean_plate, owner_name, owner_age, owner_address, owner_photo_url,
            license_number, license_type, license_expiry, vehicle_type, vehicle_make,
            vehicle_model, vehicle_year, vehicle_color, registration_date, 
            insurance_expiry, puc_expiry, pending_violations, blacklisted
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        
        inserted = 0
        for _, row in df.iterrows():
            clean_plate = str(row['plate']).replace(" ", "").upper()
            
            # Handle NaN parsing for INT
            owner_age = int(row['owner_age']) if pd.notna(row['owner_age']) else 0
            vehicle_year = int(row['vehicle_year']) if pd.notna(row['vehicle_year']) else 2020
            
            # Handle NaN strings
            def s(val): return str(val) if pd.notna(val) else ""
            
            # Handle JSON parsing
            try:
                # Some CSV boolean/list parsing
                violations_str = str(row['pending_violations'])
                if violations_str == '[]' or pd.isna(row['pending_violations']):
                    pending_violations = '[]'
                else: 
                    # Attempt to ensure it's valid JSON
                    parsed = json.loads(violations_str)
                    pending_violations = json.dumps(parsed)
            except:
                pending_violations = '[]'
                
            # Handle Boolean
            blacklisted = str(row['blacklisted']).strip().lower() in ['true', '1', 'yes']
            
            values = (
                s(row['plate']),
                clean_plate,
                s(row['owner_name']),
                owner_age,
                s(row['owner_address']),
                s(row['owner_photo_url']),
                s(row['license_number']),
                s(row['license_type']),
                s(row['license_expiry']) if pd.notna(row['license_expiry']) else '2099-01-01',
                s(row['vehicle_type']),
                s(row['vehicle_make']),
                s(row['vehicle_model']),
                vehicle_year,
                s(row['vehicle_color']),
                s(row['registration_date']) if pd.notna(row['registration_date']) else '2020-01-01',
                s(row['insurance_expiry']) if pd.notna(row['insurance_expiry']) else '2099-01-01',
                s(row['puc_expiry']) if pd.notna(row['puc_expiry']) else '2099-01-01',
                pending_violations,
                blacklisted
            )
            
            try:
                cursor.execute(insert_sql, values)
                if cursor.rowcount > 0:
                    inserted += 1
            except Exception as e:
                print(f"Skipping plate {clean_plate} - Error: {e}")

        conn.commit()
        print(f"MySQL Migration Complete! Inserted {inserted} new records from CSV.")
    
    cursor.close()
    conn.close()

if __name__ == "__main__":
    setup_database()

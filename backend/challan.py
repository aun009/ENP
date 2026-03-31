import mysql.connector
import datetime

# MySQL Credentials Source
DB_HOST = "localhost"
DB_USER = "root"
DB_PASS = "Arun@123"
DB_NAME = "anpr_db"

def issue_challan(data: dict) -> str:
    """
    Creates a new challan record dynamically inside the MySQL Relational DB.
    """
    conn = mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASS,
        database=DB_NAME
    )
    cursor = conn.cursor()
    
    # 1. Compute Base Date Metrics
    now = datetime.datetime.now()
    year = now.year
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")
    
    # 2. Count existing challans THIS YEAR to pad the ID logically
    count_sql = f"SELECT COUNT(*) FROM challans WHERE challan_id LIKE 'MH-{year}-%'"
    cursor.execute(count_sql)
    this_year_count = cursor.fetchone()[0]
    
    # Pad to 5 digits (e.g. 00001)
    new_index = str(this_year_count + 1).zfill(5)
    challan_id = f"MH-{year}-{new_index}"
    
    # 3. Create the row
    insert_sql = """
    INSERT INTO challans (
        challan_id, date, time, plate, owner_name, violation_type,
        fine_amount, officer_name, officer_badge, officer_station, payment_status
    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    
    # Safety parse integers 
    try:
        fine = int(data.get('fine_amount', 0))
    except:
        fine = 0
        
    values = (
        challan_id,
        date_str,
        time_str,
        data.get('plate', 'UNKNOWN'),
        data.get('owner_name', 'NOT REGISTERED'),
        data.get('violation_type', 'UNSPECIFIED'),
        fine,
        data.get('officer_name', 'SYSTEM GENERATED'),
        data.get('officer_badge', 'A-0000'),
        data.get('officer_station', 'HQ COMMAND'),
        'Pending'
    )
    
    # 4. Execute atomic transaction
    try:
        cursor.execute(insert_sql, values)
        conn.commit()
    except Exception as e:
        print(f"[CHALLAN DB FATAL] Could not save MySQL ticket: {e}")
        conn.rollback()
        
    cursor.close()
    conn.close()
    
    # 5. Return success ID tracking metric
    return challan_id

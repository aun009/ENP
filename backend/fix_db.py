import mysql.connector

try:
    conn = mysql.connector.connect(host='localhost', user='root', password='Arun@123', database='anpr_db')
    cursor = conn.cursor()
    cursor.execute("""
    UPDATE vehicles SET 
        vehicle_make='HERO HONDA MOTORS LTD', 
        vehicle_model='PLEASURE', 
        vehicle_type='M-Cycle/Scooter(2WN)', 
        registration_date='2011-04-27', 
        insurance_expiry='2026-12-29', 
        puc_expiry='2026-04-26' 
    WHERE clean_plate='MH46M6429'
    """)
    conn.commit()
    print('UPDATED:', cursor.rowcount)
except Exception as e:
    print('ERROR:', e)
finally:
    if 'cursor' in locals(): cursor.close()
    if 'conn' in locals(): conn.close()

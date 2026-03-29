import pandas as pd
import os
import datetime

def issue_challan(data: dict) -> str:
    """Creates a new challan record, generates a tracking ID, and saves to CSV."""
    
    csv_path = os.path.join(os.path.dirname(__file__), 'db', 'challans.csv')
    
    # 1. Create file if missing
    columns = [
        'challan_id', 'date', 'time', 'plate', 'owner_name', 'violation_type', 
        'fine_amount', 'officer_name', 'officer_badge', 'officer_station', 'payment_status'
    ]
    if not os.path.exists(csv_path):
        os.makedirs(os.path.dirname(csv_path), exist_ok=True)
        pd.DataFrame(columns=columns).to_csv(csv_path, index=False)
        
    # 2. Read existing payload
    df = pd.read_csv(csv_path)
    
    # 3. Compute new ID
    now = datetime.datetime.now()
    year = now.year
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")
    
    # Count rows matching this year exactly. 
    # Use pandas str attributes safely
    if not df.empty and 'challan_id' in df.columns:
        # Filter for rows that start with MH-{year}-
        this_year_count = df[df['challan_id'].str.startswith(f"MH-{year}-", na=False)].shape[0]
    else:
        this_year_count = 0
        
    new_index = str(this_year_count + 1).zfill(5)
    
    # 4. Create tracking string
    challan_id = f"MH-{year}-{new_index}"
    
    # 5. Prepare row dictionary
    new_row = {
        'challan_id': challan_id,
        'date': date_str,
        'time': time_str,
        'plate': data.get('plate', ''),
        'owner_name': data.get('owner_name', ''),
        'violation_type': data.get('violation_type', ''),
        'fine_amount': data.get('fine_amount', 0),
        'officer_name': data.get('officer_name', ''),
        'officer_badge': data.get('officer_badge', ''),
        'officer_station': data.get('officer_station', ''),
        'payment_status': 'Pending'
    }
    
    # 6. Append and save
    new_df = pd.DataFrame([new_row])
    df = pd.concat([df, new_df], ignore_index=True)
    df.to_csv(csv_path, index=False)
    
    # 7. Return generated ID
    return challan_id

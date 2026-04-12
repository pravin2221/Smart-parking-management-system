import os
from sqlalchemy import create_engine, inspect
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

def check_schema():
    inspector = inspect(engine)
    columns = inspector.get_columns('parking_area')
    column_names = [c['name'] for c in columns]
    print(f"Columns in 'parking_area': {column_names}")
    if 'is_online' in column_names:
        print("SUCCESS: 'is_online' column exists.")
    else:
        print("FAILURE: 'is_online' column is MISSING.")

if __name__ == "__main__":
    check_schema()

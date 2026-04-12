import os, sys
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

def check_status():
    try:
        with engine.connect() as conn:
            res = conn.execute(text("SELECT area_name, is_online FROM parking_area"))
            rows = res.fetchall()
            print("Current Parking Area Statuses:")
            for row in rows:
                print(f"- {row[0]}: Online={row[1]}")
    except Exception as e:
        print(f"Error checking status: {e}")

if __name__ == "__main__":
    check_status()

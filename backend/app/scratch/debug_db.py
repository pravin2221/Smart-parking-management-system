import os, sys
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

def debug_db():
    try:
        with engine.connect() as conn:
            # Check columns in parking_area
            res = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name = 'parking_area'"))
            cols = [r[0] for r in res]
            print(f"Columns in 'parking_area': {cols}")
            
            # Check owner counts
            res = conn.execute(text("SELECT count(*) FROM owners"))
            owners_count = res.fetchone()[0]
            print(f"Total owners in DB: {owners_count}")
            
            # Check parking_area counts
            res = conn.execute(text("SELECT count(*) FROM parking_area"))
            area_count = res.fetchone()[0]
            print(f"Total parking areas in DB: {area_count}")
            
            # Check if is_online is missing
            if 'is_online' not in cols:
                print("CRITICAL: 'is_online' column is MISSING in Postgres!")
            
    except Exception as e:
        print(f"Error during DB debug: {e}")

if __name__ == "__main__":
    debug_db()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes.user_routes import user_router
from .routes.owner_routes import owner_router
from .routes.admin_routes import admin_router
from .routes import slot_router, entry_exit_router
from .db.db_connection import engine
from .models.sqlalchemy_models import Base

from .services.task_service import start_scheduler

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Smart Parking System API")

@app.on_event("startup")
async def startup_event():
    start_scheduler()

# --- CORS MIDDLEWARE ---
# Allow your React frontend (port 5173, 5174, 5175) to communicate with this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174", "http://localhost:5175", "http://127.0.0.1:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- ROUTES ---
app.include_router(user_router, prefix="/api/users", tags=["Users"])
app.include_router(owner_router, prefix="/api/owners", tags=["Owners"])
app.include_router(admin_router, prefix="/api/admin", tags=["Admin"])
app.include_router(slot_router, prefix="/api/slots", tags=["Slots"])
app.include_router(entry_exit_router, prefix="/api/entry-exit", tags=["Logs"])

@app.get("/")
def home():
    return {"status": "Smart Parking API is Running"}

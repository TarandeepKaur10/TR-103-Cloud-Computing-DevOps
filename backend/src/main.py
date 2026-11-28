
import logging
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from src.database import check_database_connection

from src.routes.auth import router as auth_router
from src.routes.departments import router as department_router
from src.routes.clubs import router as club_router
from src.routes.events import router as event_router
from src.routes.registration import router as registration_router
from src.routes.attendance import router as attendance_router
from src.routes.certificates import router as certificate_router
from src.routes.gallery import router as gallery_router
from src.routes.dashboard import router as dashboard_router


logger = logging.getLogger(__name__)


app = FastAPI(
    title="CAMPORA API",
    description="Where Campus Life Comes Together.",
    version="1.0.0"
)


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routes
app.include_router(auth_router, prefix="/api")
app.include_router(department_router, prefix="/api")
app.include_router(club_router, prefix="/api")
app.include_router(event_router, prefix="/api")
app.include_router(registration_router, prefix="/api")
app.include_router(attendance_router, prefix="/api")
app.include_router(certificate_router, prefix="/api")
app.include_router(gallery_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")


# Serve uploaded gallery images
UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to CAMPORA!"
    }


@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "message": "CAMPORA Python backend is running!"
    }


@app.get("/api/db-check")
def database_check():
    try:
        database_name = check_database_connection()

        return {
            "success": True,
            "message": "Python connected to PostgreSQL successfully!",
            "database": database_name
        }

    except Exception:
        logger.exception("Database connection check failed")

        raise HTTPException(
            status_code=503,
            detail="Database connection unavailable."
        ) from None

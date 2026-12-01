import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from .database import init_db
from .seed_data import seed_project_data
from .routers import (
    auth_router,
    schedule_router,
    progress_router,
    material_router,
    labour_router,
    safety_router,
    demo_router,
    notification_router
)

app = FastAPI(
    title="SIH26122 Intelligent Data Capture & Schedule-Linking Layer",
    description="Bridge execution reality to master project plans in Indian Infrastructure Construction",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Domain Routers
app.include_router(auth_router.router)
app.include_router(schedule_router.router)
app.include_router(progress_router.router)
app.include_router(material_router.router)
app.include_router(labour_router.router)
app.include_router(safety_router.router)
app.include_router(demo_router.router)
app.include_router(notification_router.router)

# Mount Frontend Files (React Build or Static)
BASE_DIR = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"
FRONTEND_STATIC = BASE_DIR / "frontend" / "static"

if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

if FRONTEND_STATIC.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_STATIC)), name="static")

@app.get("/")
def serve_frontend_index():
    if (FRONTEND_DIST / "index.html").exists():
        return FileResponse(FRONTEND_DIST / "index.html")
    if (FRONTEND_STATIC / "index.html").exists():
        return FileResponse(FRONTEND_STATIC / "index.html")
    return {"status": "Frontend ready, awaiting build"}

@app.get("/login")
def serve_frontend_login():
    if (FRONTEND_DIST / "index.html").exists():
        return FileResponse(FRONTEND_DIST / "index.html")
    if (FRONTEND_STATIC / "login.html").exists():
        return FileResponse(FRONTEND_STATIC / "login.html")
    return {"status": "Login page not found"}

@app.on_event("startup")
def on_startup():
    init_db()
    seed_project_data()

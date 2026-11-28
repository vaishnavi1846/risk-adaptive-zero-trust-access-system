"""
Risk-Adaptive Zero-Trust Access Control System
FastAPI Application Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database import engine
from app.models import *  # Import all models to register with Base
from app.database import Base

# Import all routers
from app.routers import auth, users, devices, resources, access, risk, events, policies, dashboard

# Create all database tables on startup (use Alembic for production migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Risk-Adaptive Zero-Trust Access Control System",
    description="""
## Zero Trust Security Platform

This API implements a **Risk-Adaptive Zero-Trust Access Control** system.

**Core Principle**: Never trust automatically. Every access request is evaluated
against identity, device posture, location, time, and behavioral signals to
calculate a dynamic risk score and determine the appropriate access decision.

### Decision Outcomes
- **ALLOW** — Risk score 0–29, conditions met
- **RESTRICT** — Risk score 30–59, step-up authentication required  
- **DENY** — Risk score 60–100, or hard security rule triggered

### Risk Factors
- Identity (account status, failed logins)
- Device (trust level, security posture)
- Location (normal / new / suspicious)
- Time (business hours vs off-hours)
- Behavioral context (repeated denials)
- Resource sensitivity (low → critical)
    """,
    version="1.0.0-midterm",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"https://.*\.vercel\.app|https://.*\.netlify\.app|http://localhost:.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers with their tags
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(devices.router)
app.include_router(resources.router)
app.include_router(access.router)
app.include_router(risk.router)
app.include_router(events.router)
app.include_router(policies.router)
app.include_router(dashboard.router)


@app.on_event("startup")
def auto_seed_on_startup():
    """Ensure baseline schema and default demo users exist on launch."""
    Base.metadata.create_all(bind=engine)
    from app.database import SessionLocal
    from app.models.user import User
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.username == "admin").first():
            import seed
            seed.run_seed(clear=False)
    except Exception as e:
        print(f"Startup initialization notice: {e}")
    finally:
        db.close()


@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "operational",
        "system": "Risk-Adaptive Zero-Trust Access Control System",
        "version": "1.0.0-midterm",
        "docs": "/docs",
    }


# Mount production frontend static assets and SPA fallback
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "../static"))
if not os.path.exists(frontend_dist) or not os.path.exists(os.path.join(frontend_dist, "index.html")):
    frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend/dist"))

if os.path.exists(frontend_dist) and os.path.exists(os.path.join(frontend_dist, "index.html")):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        # Static asset directly inside dist (e.g. favicon.svg, icons.svg)
        target_file = os.path.join(frontend_dist, full_path)
        if full_path and os.path.isfile(target_file):
            return FileResponse(target_file)
        # Default SPA entry point
        index_file = os.path.join(frontend_dist, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        return {"error": "Frontend build not found"}
else:
    @app.get("/", tags=["Health"])
    def root_health():
        return health_check()

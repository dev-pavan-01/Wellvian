"""
Wellvian FastAPI Application Entry Point
"""
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.config import settings
from app.database import check_db_health, get_database
from app.limiter import limiter
from app.routes import admin, auth, meals, saved_meals, tracking, workouts

is_prod = settings.ENV == "production"
allowed_origins = [o.strip() for o in settings.ALLOWED_ORIGINS.split(",") if o.strip()]

app = FastAPI(
    title="Wellvian API",
    description="Backend API for Wellvian — Indian Food & Everyday Wellness Planner with AI",
    version="1.0.0",
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith("/api"):
        response.headers["Cache-Control"] = "no-store"
    if is_prod:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

# Register API Routers
app.include_router(meals.router)
app.include_router(saved_meals.router)
app.include_router(workouts.router)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(tracking.router)

frontend_dir = Path(__file__).resolve().parent.parent.parent / "frontend"
if frontend_dir.is_dir():
    app.mount("/site", StaticFiles(directory=str(frontend_dir), html=True), name="site")


@app.on_event("startup")
async def startup_event():
    print("=" * 60)
    print("[WELLVIAN] Backend Server Started")
    print(f"[WELLVIAN] API Documentation (Swagger UI): http://127.0.0.1:{settings.PORT}/docs")
    print("=" * 60)
    # Attempt DB connection
    get_database()


@app.get("/", tags=["Health"])
async def root():
    return RedirectResponse(url="/site/pages/intro.html", status_code=307)


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "mongodb": check_db_health()}


"""
Wellvian FastAPI Application Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import check_db_health, get_database
from app.routes import admin, auth, meals, saved_meals, workouts

app = FastAPI(
    title="Wellvian API",
    description="Backend API for Wellvian — Indian Food & Everyday Wellness Planner with AI",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins (localhost, file:///, custom domains)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(meals.router)
app.include_router(saved_meals.router)
app.include_router(workouts.router)
app.include_router(auth.router)
app.include_router(admin.router)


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
    return {
        "app": "Wellvian API",
        "status": "online",
        "version": "1.0.0",
        "docs_url": f"http://127.0.0.1:{settings.PORT}/docs",
        "mongodb": check_db_health()
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "mongodb": check_db_health()}


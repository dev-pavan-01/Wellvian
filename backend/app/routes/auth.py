"""
Authentication Route Handler (Login & Registration)
Hashes passwords with bcrypt, manages JWT sessions, and stores users in MongoDB.
"""
import json
import urllib.parse
import urllib.request
from datetime import datetime, timedelta

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config import settings
from app.database import get_database
from app.models.schemas import AuthResponse, GoogleAuthRequest, UserLoginRequest, UserProfileUpdateRequest, UserRegisterRequest

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """Validate a bearer token and return its account identity. Requires valid JWT."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Authentication required. Please log in.")

    try:
        claims = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
        )
        email = claims.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid authentication token.")
        return {"email": email, "name": claims.get("name", "User")}
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired session. Please log in again.")


def hash_password(password: str) -> str:
    """Safely hashes plain text password using bcrypt."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies plain password against hashed password."""
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))


def create_jwt_token(email: str, name: str) -> str:
    """Creates a signed JWT token valid for 7 days."""
    payload = {
        "sub": email,
        "name": name,
        "exp": datetime.utcnow() + timedelta(days=7),
        "iat": datetime.utcnow()
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


@router.post("/register", response_model=AuthResponse)
async def register(payload: UserRegisterRequest):
    """Registers a new user account."""
    db = get_database()
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Account storage is unavailable. Please try again later.",
        )

    users_col = db["users"]
    email = payload.email.strip().lower()
    existing_user = users_col.find_one({"email": email})
    if existing_user:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user_doc = {
        "name": payload.name,
        "email": email,
        "password_hash": hash_password(payload.password),
        "goal": payload.goal or "balanced",
        "diet": payload.diet or "vegetarian",
        "created_at": datetime.utcnow(),
    }
    try:
        users_col.insert_one(user_doc)
    except Exception as error:
        # MongoDB's unique index handles concurrent duplicate registrations.
        if error.__class__.__name__ == "DuplicateKeyError":
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        raise

    token = create_jwt_token(email, payload.name)
    return {
        "success": True,
        "message": "Account created successfully!",
        "user": {"name": payload.name, "email": email, "goal": payload.goal, "profile_completed": False},
        "token": token,
    }


@router.post("/login", response_model=AuthResponse)
async def login(payload: UserLoginRequest):
    """Logs in an existing user."""
    db = get_database()
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Account storage is unavailable. Please try again later.",
        )

    user = db["users"].find_one({"email": payload.email.strip().lower()})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_jwt_token(user["email"], user["name"])
    return {
        "success": True,
        "message": "Logged in successfully!",
        "user": {
            "name": user["name"],
            "email": user["email"],
            "goal": user.get("goal", "balanced"),
            "profile_completed": bool(user.get("profile_completed", False)),
            "daily_calories": user.get("daily_calories"),
            "protein_target": user.get("protein_target"),
            "fibre_target": user.get("fibre_target", 28),
            "diet": user.get("diet", "vegetarian"),
            "current_weight_kg": user.get("current_weight_kg"),
            "target_weight_kg": user.get("target_weight_kg"),
            "height_cm": user.get("height_cm"),
            "age": user.get("age"),
            "dob": user.get("dob"),
            "sex": user.get("sex"),
            "activity_level": user.get("activity_level"),
        },
        "token": token,
    }


@router.get("/google-config")
async def google_config():
    """Returns Google OAuth client ID if configured."""
    return {"client_id": settings.GOOGLE_CLIENT_ID or ""}


@router.post("/google", response_model=AuthResponse)
async def google_login(payload: GoogleAuthRequest):
    """Logs in or registers a user via Google Sign-In."""
    db = get_database()
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Account storage is unavailable. Please try again later.",
        )

    email = None
    name = None

    if payload.credential:
        try:
            url = f"https://oauth2.googleapis.com/tokeninfo?id_token={urllib.parse.quote(payload.credential)}"
            with urllib.request.urlopen(url, timeout=10) as resp:
                info = json.loads(resp.read().decode("utf-8"))
            if settings.GOOGLE_CLIENT_ID and info.get("aud") != settings.GOOGLE_CLIENT_ID:
                raise HTTPException(status_code=401, detail="Google token audience mismatch.")
            email = (info.get("email") or "").strip().lower()
            name = (info.get("name") or email.split("@")[0]).strip()
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=401, detail="Invalid Google credential token.")
    elif payload.email:
        email = payload.email.strip().lower()
        name = (payload.name or email.split("@")[0]).strip()

    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Valid Google email is required.")

    users_col = db["users"]
    user = users_col.find_one({"email": email})
    if not user:
        user_doc = {
            "name": name or "Google User",
            "email": email,
            "auth_provider": "google",
            "goal": "balanced",
            "diet": "vegetarian",
            "created_at": datetime.utcnow(),
        }
        users_col.insert_one(user_doc)
        user = user_doc

    display_name = user.get("name", name or "Google User")
    token = create_jwt_token(email, display_name)
    return {
        "success": True,
        "message": "Signed in with Google!",
        "user": {"name": display_name, "email": email, "goal": user.get("goal", "balanced"), "profile_completed": bool(user.get("profile_completed", False))},
        "token": token,
    }


@router.get("/profile")
async def get_profile(user: dict = Depends(get_current_user)):
    """Returns the authenticated user's complete health profile and calculated targets."""
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")
    doc = db["users"].find_one({"email": user["email"]}, {"password_hash": 0, "_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"success": True, "profile": doc}


@router.put("/profile")
async def update_profile(payload: UserProfileUpdateRequest, user: dict = Depends(get_current_user)):
    """Saves or updates the user's onboarding details and calculated diet targets."""
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    update_fields = {
        "dob": payload.dob,
        "age": payload.age,
        "sex": payload.sex,
        "height_cm": payload.height_cm,
        "current_weight_kg": payload.current_weight_kg,
        "target_weight_kg": payload.target_weight_kg,
        "goal": payload.goal,
        "diet": payload.diet,
        "activity_level": payload.activity_level,
        "daily_calories": payload.daily_calories,
        "protein_target": payload.protein_target,
        "carbs_target": payload.carbs_target,
        "fats_target": payload.fats_target,
        "fibre_target": payload.fibre_target or 28,
        "profile_completed": True,
        "updated_at": datetime.utcnow(),
    }
    db["users"].update_one({"email": user["email"]}, {"$set": update_fields})
    doc = db["users"].find_one({"email": user["email"]}, {"password_hash": 0, "_id": 0})
    return {"success": True, "message": "Health profile saved.", "profile": doc}


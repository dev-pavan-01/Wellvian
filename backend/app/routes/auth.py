"""
Authentication Route Handler (Login & Registration)
Hashes passwords with bcrypt, manages JWT sessions, and stores users in MongoDB.
"""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config import settings
from app.database import get_database
from app.limiter import limiter
from app.models.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserLoginRequest,
    UserProfileUpdateRequest,
    UserRegisterRequest,
)
from app.services.email_service import send_password_reset_email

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
        if claims.get("role") == "admin":
            return {"email": email, "name": claims.get("name", "Admin"), "role": "admin"}
        db = get_database()
        if db is not None:
            user_doc = db["users"].find_one({"email": email}, {"_id": 1, "password_changed_at": 1})
            if not user_doc:
                raise HTTPException(status_code=401, detail="Invalid or expired session. Please log in again.")
            pwd_changed_at = user_doc.get("password_changed_at")
            if isinstance(pwd_changed_at, datetime):
                pwd_ts = (
                    pwd_changed_at.replace(tzinfo=timezone.utc).timestamp()
                    if pwd_changed_at.tzinfo is None
                    else pwd_changed_at.timestamp()
                )
                iat_ts = float(claims.get("iat") or 0)
                if int(pwd_ts) > int(iat_ts):
                    raise HTTPException(status_code=401, detail="Session invalidated by password change. Please log in again.")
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
    """Creates a signed JWT token valid for 24 hours."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": email,
        "name": name,
        "exp": now + timedelta(hours=24),
        "iat": now
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


@router.post("/register", response_model=AuthResponse)
@limiter.limit("5/minute")
async def register(request: Request, payload: UserRegisterRequest):
    """Registers a new user account."""
    email = payload.email.strip().lower()
    if settings.ADMIN_EMAIL and email == settings.ADMIN_EMAIL.strip().lower():
        raise HTTPException(status_code=403, detail="This email address cannot be registered.")

    db = get_database()
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Account storage is unavailable. Please try again later.",
        )

    users_col = db["users"]
    existing_user = users_col.find_one({"email": email})
    if existing_user:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user_doc = {
        "name": payload.name,
        "email": email,
        "password_hash": hash_password(payload.password),
        "goal": payload.goal or "balanced",
        "diet": payload.diet or "vegetarian",
        "created_at": datetime.now(timezone.utc),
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
@limiter.limit("5/minute")
async def login(request: Request, payload: UserLoginRequest):
    """Logs in an existing user or admin."""
    email = payload.email.strip().lower()
    if settings.ADMIN_EMAIL and settings.ADMIN_PASSWORD:
        email_match = secrets.compare_digest(email, settings.ADMIN_EMAIL.strip().lower())
        pass_match = secrets.compare_digest(payload.password, settings.ADMIN_PASSWORD)
        if email_match and pass_match:
            now = datetime.now(timezone.utc)
            token_payload = {
                "sub": settings.ADMIN_EMAIL.strip().lower(),
                "role": "admin",
                "exp": now + timedelta(hours=8),
                "iat": now,
            }
            token = jwt.encode(token_payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
            return {
                "success": True,
                "message": "Admin authenticated.",
                "user": {"email": settings.ADMIN_EMAIL.strip().lower(), "role": "admin"},
                "token": token,
            }

    db = get_database()
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Account storage is unavailable. Please try again later.",
        )

    user = db["users"].find_one({"email": email})
    password_hash = user.get("password_hash") if user else None
    if not user or not password_hash or not verify_password(payload.password, password_hash):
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
        "updated_at": datetime.now(timezone.utc),
    }
    db["users"].update_one({"email": user["email"]}, {"$set": update_fields})
    doc = db["users"].find_one({"email": user["email"]}, {"password_hash": 0, "_id": 0})
    return {"success": True, "message": "Health profile saved.", "profile": doc}


@router.post("/forgot-password")
@limiter.limit("3/minute")
async def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
):
    """Generates a single-use reset token and emails it if the account exists."""
    generic_msg = {"success": True, "message": "If an account with that email exists, a password reset link has been sent."}
    db = get_database()
    if db is None:
        return generic_msg

    email = payload.email.strip().lower()
    user = db["users"].find_one({"email": email}, {"_id": 1})
    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    if not user:
        db["password_resets"].find_one({"email": email}, {"_id": 1})
        return generic_msg

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=30)

    db["password_resets"].delete_many({"email": email})
    db["password_resets"].insert_one({
        "email": email,
        "token_hash": token_hash,
        "expires_at": expires_at,
        "created_at": now,
    })

    reset_link = f"{settings.FRONTEND_URL.rstrip('/')}/site/pages/reset.html?token={raw_token}"
    background_tasks.add_task(send_password_reset_email, email, reset_link)
    return generic_msg


@router.post("/reset-password")
@limiter.limit("5/minute")
async def reset_password(request: Request, payload: ResetPasswordRequest):
    """Validates a reset token, updates password_hash, and invalidates older user JWTs."""
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    reset_doc = db["password_resets"].find_one({"token_hash": token_hash})
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset link.")

    expires_at = reset_doc.get("expires_at")
    now = datetime.now(timezone.utc)
    if not isinstance(expires_at, datetime):
        raise HTTPException(status_code=400, detail="Invalid or expired password reset link.")
    exp_aware = expires_at.replace(tzinfo=timezone.utc) if expires_at.tzinfo is None else expires_at
    if exp_aware <= now:
        db["password_resets"].delete_one({"_id": reset_doc["_id"]})
        raise HTTPException(status_code=400, detail="Invalid or expired password reset link.")

    db["users"].update_one(
        {"email": reset_doc["email"]},
        {"$set": {"password_hash": hash_password(payload.password), "password_changed_at": now}},
    )
    db["password_resets"].delete_one({"_id": reset_doc["_id"]})
    return {"success": True, "message": "Password reset successfully. You can now log in."}


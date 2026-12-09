"""
Admin Monitoring Route Handler
Protected with separate admin credentials (ADMIN_EMAIL / ADMIN_PASSWORD) and role="admin" JWT.
"""
from datetime import datetime, timedelta
import secrets
import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config import settings
from app.database import check_db_health, get_database
from app.models.schemas import AdminLoginRequest

router = APIRouter(prefix="/api/admin", tags=["Admin Monitoring"])
admin_bearer = HTTPBearer(auto_error=False)


def get_admin_user(credentials: HTTPAuthorizationCredentials | None = Depends(admin_bearer)) -> dict:
    """Strictly requires a valid JWT with role == 'admin'."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    try:
        claims = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
        )
        if claims.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Access denied. Admin privileges required.")
        return {"email": claims.get("sub"), "role": "admin"}
    except HTTPException:
        raise
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired admin session.")


@router.post("/login")
async def admin_login(payload: AdminLoginRequest):
    """Authenticates using separate Admin credentials from backend/.env."""
    if not settings.ADMIN_EMAIL or not settings.ADMIN_PASSWORD:
        raise HTTPException(status_code=503, detail="Admin credentials are not configured on this server.")

    email_match = secrets.compare_digest(payload.email.strip().lower(), settings.ADMIN_EMAIL.strip().lower())
    pass_match = secrets.compare_digest(payload.password, settings.ADMIN_PASSWORD)

    if not (email_match and pass_match):
        raise HTTPException(status_code=401, detail="Invalid admin credentials.")

    token_payload = {
        "sub": settings.ADMIN_EMAIL,
        "role": "admin",
        "exp": datetime.utcnow() + timedelta(hours=8),
        "iat": datetime.utcnow(),
    }
    token = jwt.encode(token_payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return {
        "success": True,
        "message": "Admin authenticated.",
        "admin": {"email": settings.ADMIN_EMAIL, "role": "admin"},
        "token": token,
    }


@router.get("/overview")
async def admin_overview(_admin: dict = Depends(get_admin_user)):
    """Returns system metrics, registered users, saved meals, and recent AI queries."""
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    users = list(
        db["users"]
        .find({}, {"password_hash": 0, "_id": 0})
        .sort("created_at", -1)
        .limit(100)
    )
    for u in users:
        if isinstance(u.get("created_at"), datetime):
            u["created_at"] = u["created_at"].isoformat()
        if isinstance(u.get("updated_at"), datetime):
            u["updated_at"] = u["updated_at"].isoformat()

    saved_meals = list(db["saved_meals"].find({}, {"_id": 0}).sort("created_at", -1).limit(50))
    for m in saved_meals:
        if isinstance(m.get("created_at"), datetime):
            m["created_at"] = m["created_at"].isoformat()

    meal_queries = list(db["meal_queries"].find({}, {"_id": 0}).sort("created_at", -1).limit(50))
    for q in meal_queries:
        if isinstance(q.get("created_at"), datetime):
            q["created_at"] = q["created_at"].isoformat()

    return {
        "success": True,
        "db_health": check_db_health(),
        "counts": {
            "users": db["users"].count_documents({}),
            "saved_meals": db["saved_meals"].count_documents({}),
            "meal_queries": db["meal_queries"].count_documents({}),
        },
        "users": users,
        "saved_meals": saved_meals,
        "meal_queries": meal_queries,
    }


@router.delete("/users/{email}")
async def delete_user(email: str, _admin: dict = Depends(get_admin_user)):
    """Deletes a user account and their saved meals."""
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    clean_email = email.strip().lower()
    res = db["users"].delete_one({"email": clean_email})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found.")
    db["saved_meals"].delete_many({"owner_email": clean_email})
    return {"success": True, "message": f"Deleted user {clean_email} and their saved meals."}

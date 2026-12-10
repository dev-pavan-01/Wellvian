"""
Daily Tracking Route Handler
Persists per-user, per-day water, food diary, and workout burn logs in MongoDB.
"""
from datetime import datetime, timedelta, timezone
import re
from typing import Any, Dict, List, Optional, Union
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator
from starlette.concurrency import run_in_threadpool
from app.database import get_database
from app.limiter import limiter
from app.routes.auth import get_current_user

router = APIRouter(prefix="/api/tracking", tags=["Daily Tracking"])

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
MAX_BODY_BYTES = 50 * 1024


def _validate_date_str(date_str: str) -> str:
    if not DATE_RE.match(date_str):
        raise HTTPException(status_code=422, detail="Invalid date format. Expected YYYY-MM-DD.")
    try:
        datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(status_code=422, detail="Invalid calendar date.")
    return date_str


def _check_strings(obj: Any) -> None:
    if isinstance(obj, str):
        if len(obj) > 100:
            raise ValueError("String fields must not exceed 100 characters.")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if not isinstance(k, str) or len(k) > 100:
                raise ValueError("Dictionary keys must be strings of at most 100 characters.")
            _check_strings(v)
    elif isinstance(obj, list):
        for item in obj:
            _check_strings(item)


class BurnLogItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: Optional[str] = Field(default=None, max_length=100)
    exerciseId: Optional[str] = Field(default=None, max_length=100)
    name: str = Field(..., max_length=100)
    category: Optional[str] = Field(default=None, max_length=100)
    durationSeconds: Optional[Union[int, float]] = Field(default=0, ge=0)
    caloriesBurned: Union[int, float] = Field(default=0, ge=0)
    timestamp: Optional[str] = Field(default=None, max_length=100)


class DayTrackingPayload(BaseModel):
    model_config = ConfigDict(extra="ignore")
    water_glasses: int = Field(default=0, ge=0, le=50)
    diary: Dict[str, List[Dict[str, Any]]] = Field(default_factory=dict)
    burn_log: List[BurnLogItem] = Field(default_factory=list, max_length=100)

    @field_validator("diary")
    @classmethod
    def validate_diary(cls, v: Dict[str, List[Dict[str, Any]]]) -> Dict[str, List[Dict[str, Any]]]:
        for slot, items in v.items():
            if len(items) > 50:
                raise ValueError(f"Meal slot '{slot}' cannot have more than 50 items.")
        _check_strings(v)
        return v


@router.get("/range")
def get_tracking_range(
    end: str = Query(..., description="End date YYYY-MM-DD"),
    days: int = Query(default=30, ge=1, le=60),
    user: dict = Depends(get_current_user),
):
    """Returns persisted daily logs for [end - days + 1, end] for the authenticated user."""
    end_clean = _validate_date_str(end)
    end_dt = datetime.strptime(end_clean, "%Y-%m-%d").date()
    start_str = (end_dt - timedelta(days=days - 1)).isoformat()

    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    owner = user["email"].strip().lower()
    cursor = db["daily_logs"].find(
        {"owner_email": owner, "date": {"$gte": start_str, "$lte": end_clean}},
        {"_id": 0, "date": 1, "water_glasses": 1, "diary": 1, "burn_log": 1},
    )
    days_map: Dict[str, Dict[str, Any]] = {}
    for doc in cursor:
        d = doc.get("date")
        if d:
            days_map[d] = {
                "water_glasses": doc.get("water_glasses", 0),
                "diary": doc.get("diary", {}),
                "burn_log": doc.get("burn_log", []),
            }
    return {"days": days_map}


@router.put("/day/{date}")
@limiter.limit("60/minute")
async def upsert_tracking_day(
    request: Request,
    date: str,
    user: dict = Depends(get_current_user),
):
    """Upserts a single day's water, food diary, and burn log for the authenticated user."""
    date_clean = _validate_date_str(date)

    raw_body = await request.body()
    if len(raw_body) > MAX_BODY_BYTES:
        raise HTTPException(status_code=413, detail="Request body exceeds 50 KB limit.")

    try:
        payload = DayTrackingPayload.model_validate_json(raw_body)
    except ValidationError as err:
        raise HTTPException(status_code=422, detail=err.errors(include_context=False))

    db = await run_in_threadpool(get_database)
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    owner = user["email"].strip().lower()
    await run_in_threadpool(
        db["daily_logs"].update_one,
        {"owner_email": owner, "date": date_clean},
        {
            "$set": {
                "owner_email": owner,
                "date": date_clean,
                "water_glasses": payload.water_glasses,
                "diary": payload.diary,
                "burn_log": [item.model_dump() for item in payload.burn_log],
                "updated_at": datetime.now(timezone.utc),
            }
        },
        True,
    )
    return {"success": True, "date": date_clean}

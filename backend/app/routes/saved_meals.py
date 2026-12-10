"""
CRUD Operations for Saved Meals
Demonstrates full RESTful CRUD: Create, Read, Update, Delete with MongoDB.
"""
from datetime import datetime, timezone
from typing import List
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, status
from app.models.schemas import CreateSavedMealRequest, UpdateSavedMealRequest, SavedMealResponse
from app.database import get_database
from app.routes.auth import get_current_user

router = APIRouter(prefix="/api/saved-meals", tags=["Saved Meals (CRUD)"])


def serialize_meal(doc: dict) -> dict:
    """Helper to convert MongoDB document to JSON-compatible dictionary."""
    created_at = doc.get("created_at")

    return {
        "id": str(doc["_id"]),
        "title": doc.get("title", "Untitled Meal"),
        "meal_type": doc.get("meal_type", "INDIAN MEAL"),
        "prep_time": doc.get("prep_time", "20 mins"),
        "calories": doc.get("calories", 300),
        "protein": doc.get("protein", "12g"),
        "fibre": doc.get("fibre", "6g"),
        "ingredients": doc.get("ingredients", []),
        "notes": doc.get("notes", ""),
        "status": doc.get("status", "planned"),
        "created_at": created_at.isoformat() if created_at else datetime.now(timezone.utc).isoformat(),
    }


# ==================== 1. CREATE ====================


@router.post("/", response_model=SavedMealResponse, status_code=status.HTTP_201_CREATED)
async def create_saved_meal(payload: CreateSavedMealRequest, user: dict = Depends(get_current_user)):
    """
    [CREATE] Saves a new Indian meal to the user's weekly meal plan in MongoDB.
    """
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    meal_doc = {
        "title": payload.title,
        "meal_type": payload.meal_type,
        "prep_time": payload.prep_time,
        "calories": payload.calories or 300,
        "protein": payload.protein or "12g",
        "fibre": payload.fibre or "6g",
        "ingredients": payload.ingredients,
        "notes": payload.notes or "",
        "status": "planned",
        "owner_email": user["email"],
        "created_at": datetime.now(timezone.utc)
    }

    result = db["saved_meals"].insert_one(meal_doc)
    meal_doc["_id"] = result.inserted_id
    return serialize_meal(meal_doc)


# ==================== 2. READ (ALL) ====================


@router.get("/", response_model=List[SavedMealResponse])
async def get_all_saved_meals(user: dict = Depends(get_current_user)):
    """
    [READ ALL] Retrieves all saved meals from MongoDB, sorted by newest first.
    """
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    cursor = db["saved_meals"].find({"owner_email": user["email"]}).sort("created_at", -1)
    return [serialize_meal(doc) for doc in cursor]


# ==================== 2. READ (ONE) ====================


@router.get("/{meal_id}", response_model=SavedMealResponse)
async def get_single_meal(meal_id: str, user: dict = Depends(get_current_user)):
    """
    [READ ONE] Retrieves a single meal by its unique MongoDB ObjectId.
    """
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    try:
        obj_id = ObjectId(meal_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid MongoDB ID format.")

    doc = db["saved_meals"].find_one({"_id": obj_id, "owner_email": user["email"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Meal not found.")

    return serialize_meal(doc)


# ==================== 3. UPDATE ====================


@router.put("/{meal_id}", response_model=SavedMealResponse)
async def update_saved_meal(meal_id: str, payload: UpdateSavedMealRequest, user: dict = Depends(get_current_user)):
    """
    [UPDATE] Updates the notes or status (e.g. marked as 'completed' or 'cooking') of a saved meal.
    """
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    try:
        obj_id = ObjectId(meal_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid MongoDB ID format.")

    update_fields = {}
    if payload.notes is not None:
        update_fields["notes"] = payload.notes
    if payload.status is not None:
        update_fields["status"] = payload.status

    if not update_fields:
        raise HTTPException(status_code=400, detail="No fields provided to update.")

    update_fields["updated_at"] = datetime.now(timezone.utc)

    result = db["saved_meals"].update_one(
        {"_id": obj_id, "owner_email": user["email"]}, {"$set": update_fields}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Meal not found.")

    updated_doc = db["saved_meals"].find_one({"_id": obj_id, "owner_email": user["email"]})
    return serialize_meal(updated_doc)


# ==================== 4. DELETE ====================


@router.delete("/{meal_id}")
async def delete_saved_meal(meal_id: str, user: dict = Depends(get_current_user)):
    """
    [DELETE] Permanently removes a saved meal from MongoDB.
    """
    db = get_database()
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not connected.")

    try:
        obj_id = ObjectId(meal_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid MongoDB ID format.")

    result = db["saved_meals"].delete_one({"_id": obj_id, "owner_email": user["email"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Meal not found.")

    return {
        "success": True,
        "message": f"Meal with ID '{meal_id}' deleted successfully from MongoDB."
    }


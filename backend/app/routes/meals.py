"""
Meals Route Handler
Receives user ingredients, goals, and diet preferences, then returns Indian recipes.
Optionally logs the history into MongoDB if connected.
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from app.limiter import limiter
from app.models.schemas import FoodEstimateRequest, FoodEstimateResponse, MealRecommendationRequest, MealRecommendationResponse
from app.routes.auth import get_current_user
from app.services.ai_service import ai_service
from app.database import get_database

router = APIRouter(prefix="/api/meals", tags=["Meals & Nutrition"])


@router.post("/recommend", response_model=MealRecommendationResponse)
@limiter.limit("20/minute")
async def recommend_meals(
    request: Request,
    payload: MealRecommendationRequest,
    _user: dict = Depends(get_current_user),
):
    """
    Main AI endpoint:
    Accepts comma-separated ingredients, health goal, and diet preference.
    Returns 3 tailored Indian dishes.
    """
    if not payload.ingredients or len(payload.ingredients.strip()) == 0:
        raise HTTPException(status_code=400, detail="Please provide at least one ingredient.")

    # Call AI or Smart Engine
    result = ai_service.get_meal_recommendations(
        ingredients=payload.ingredients,
        goal=payload.goal,
        diet=payload.diet
    )

    # Optional: Save history to MongoDB if available
    db = get_database()
    if db is not None:
        try:
            db["meal_queries"].insert_one({
                "ingredients": payload.ingredients,
                "goal": payload.goal,
                "diet": payload.diet,
                "source": result["source"],
                "recipe_count": len(result["recipes"]),
                "created_at": datetime.now(timezone.utc)
            })
        except Exception as e:
            print(f"Failed to log meal query to MongoDB: {e}")

    return result


@router.get("/sample-pantry")
async def get_sample_pantry():
    """Provides common Indian pantry ingredients to help user start."""
    return {
        "staples": ["moong dal", "toor dal", "rice", "atta (wheat flour)", "poha"],
        "vegetables": ["spinach (palak)", "tomato", "onion", "methi", "potatoes", "peas"],
        "proteins": ["paneer", "eggs", "kala chana", "sprouts", "curd (dahi)"],
        "spices": ["jeera (cumin)", "haldi (turmeric)", "garlic", "ginger", "coriander"]
    }


@router.post("/estimate", response_model=FoodEstimateResponse)
@limiter.limit("20/minute")
async def estimate_food(
    request: Request,
    payload: FoodEstimateRequest,
    _user: dict = Depends(get_current_user),
):
    """Estimates calories, protein, carbs, fats, and dietary fibre for a logged food item using Groq AI."""
    if not payload.food_name or len(payload.food_name.strip()) < 2:
        raise HTTPException(status_code=400, detail="Please enter a dish name.")
    return ai_service.estimate_food_nutrition(payload.food_name)


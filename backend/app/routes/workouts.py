"""
Workouts & Yoga Route Handler
Recommends tailored Indian Yoga and home movement routines based on user goals.
"""
from fastapi import APIRouter, Depends, Request
from app.limiter import limiter
from app.models.schemas import WorkoutRecommendationRequest, WorkoutRecommendationResponse
from app.routes.auth import get_current_user
from app.services.ai_service import ai_service

router = APIRouter(prefix="/api/workouts", tags=["Workouts & Yoga"])


@router.post("/recommend", response_model=WorkoutRecommendationResponse)
@limiter.limit("20/minute")
async def recommend_workouts(
    request: Request,
    payload: WorkoutRecommendationRequest,
    _user: dict = Depends(get_current_user),
):
    """Returns Yoga and home movement routines based on energy, time, and goal."""
    return ai_service.get_workout_recommendations(
        goal=payload.goal,
        time_minutes=payload.time_minutes
    )


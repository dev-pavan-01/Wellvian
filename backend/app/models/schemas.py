"""
Pydantic Schemas (Data Models)
Defines the structure and validation for requests and responses.
"""
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


# ==================== MEAL SCHEMAS ====================


class MealRecommendationRequest(BaseModel):
    """Input payload sent from the dashboard ingredient form."""
    ingredients: str = Field(
        ...,
        example="moong dal, spinach, ginger, tomato",
        description="Comma-separated ingredients on hand",
    )
    goal: str = Field(
        default="balanced",
        example="balanced",
        description="Goal: balanced, protein, lighter, or energy",
    )
    diet: str = Field(
        default="any",
        example="vegetarian",
        description="Diet: any, vegetarian, vegan, or eggetarian",
    )


class RecipeItem(BaseModel):
    """Single Indian recipe recommendation card."""
    id: str
    title: str
    meal_type: str = Field(..., example="LUNCH · VEGETARIAN")
    diet: str
    prep_time: str = Field(default="25 mins")
    calories: Optional[int] = Field(default=None, example=320)
    protein: Optional[str] = Field(default=None, example="15g")
    fibre: Optional[str] = Field(default="6g", example="6g")
    description: str
    ingredients_used: List[str]
    additional_needed: List[str] = Field(default_factory=list)
    tags: List[str]
    benefits: str
    instructions: List[str] = Field(default_factory=list)


class MealRecommendationResponse(BaseModel):
    """Output payload returned to the frontend."""
    success: bool
    source: str = Field(..., description="'groq_ai' or 'smart_engine_fallback'")
    recipes: List[RecipeItem]
    personalized_note: str


class FoodEstimateRequest(BaseModel):
    """Input for estimating calories, macros, and fibre of a logged dish."""
    food_name: str = Field(..., min_length=2, example="2 Ragi Dosa with Sambar")


class FoodEstimateResponse(BaseModel):
    """Estimated nutrition values for a dish."""
    success: bool
    source: str
    food_name: str
    calories: int
    protein: int
    carbs: int
    fats: int
    fibre: int


# ==================== CRUD MEAL SCHEMAS ====================


class CreateSavedMealRequest(BaseModel):
    """CREATE: Request to save a meal to the user's plan."""
    title: str = Field(..., example="Palak Moong Dal")
    meal_type: str = Field(default="LUNCH · VEGETARIAN", example="LUNCH · VEGETARIAN")
    prep_time: str = Field(default="20 mins", example="20 mins")
    calories: Optional[int] = Field(default=300, example=320)
    protein: Optional[str] = Field(default="12g", example="15g")
    fibre: Optional[str] = Field(default="6g", example="6g")
    ingredients: List[str] = Field(
        default_factory=list,
        example=["spinach", "moong dal", "ghee"],
    )
    notes: Optional[str] = Field(default="Eat with 2 phulkas", example="Eat with 2 phulkas")


class UpdateSavedMealRequest(BaseModel):
    """UPDATE: Request to update notes or status of a saved meal."""
    notes: Optional[str] = Field(None, example="Cooked with extra garlic")
    status: Optional[Literal["planned", "cooking", "completed"]] = Field(
        None,
        example="completed",
        description="planned, cooking, or completed",
    )


class SavedMealResponse(BaseModel):
    """READ: Single saved meal representation."""
    id: str
    title: str
    meal_type: str
    prep_time: str
    calories: Optional[int] = 300
    protein: Optional[str] = "12g"
    ingredients: List[str]
    notes: str
    status: str
    created_at: str


# ==================== WORKOUT SCHEMAS ====================


class WorkoutRecommendationRequest(BaseModel):
    """Input payload for movement and yoga recommendations."""
    goal: str = Field(default="energy", example="energy")
    time_minutes: int = Field(default=15, ge=5, le=180, example=15)
    experience: str = Field(default="beginner", example="beginner")


class WorkoutExercise(BaseModel):
    name: str
    duration: str
    cues: str
    rest: Optional[str] = "30s rest"


class WorkoutItem(BaseModel):
    title: str
    type: str = Field(..., example="Yoga Flow / Bodyweight")
    duration: str
    difficulty: str
    focus: str
    steps: List[str]
    benefits: str


class WorkoutRecommendationResponse(BaseModel):
    success: bool
    title: Optional[str] = "Personalized Movement Plan"
    type: Optional[str] = "Yoga & Movement"
    duration: Optional[str] = "20 mins"
    difficulty: Optional[str] = "Beginner friendly"
    calories: Optional[str] = "~120 kcal"
    focus: Optional[str] = "Full body"
    description: Optional[str] = ""
    exercises: Optional[List[WorkoutExercise]] = []
    workouts: Optional[List[WorkoutItem]] = []
    routine_tip: str


# ==================== AUTH SCHEMAS ====================


class UserRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, example="Aarav Sharma")
    email: str = Field(..., example="aarav@example.com")
    password: str = Field(..., min_length=8, example="secret123")
    goal: Optional[str] = "balanced"
    diet: Optional[str] = "vegetarian"


class UserLoginRequest(BaseModel):
    email: str = Field(..., example="aarav@example.com")
    password: str = Field(..., example="secret123")


class GoogleAuthRequest(BaseModel):
    credential: Optional[str] = None
    email: Optional[str] = None
    name: Optional[str] = None


class AuthResponse(BaseModel):
    success: bool
    message: str
    user: Optional[dict] = None
    token: Optional[str] = None


class UserProfileUpdateRequest(BaseModel):
    dob: Optional[str] = None
    age: int = Field(..., ge=13, le=100)
    sex: str = Field(..., example="male")
    height_cm: float = Field(..., ge=100, le=240)
    current_weight_kg: float = Field(..., ge=30, le=250)
    target_weight_kg: float = Field(..., ge=30, le=250)
    goal: str = Field(..., example="weight_loss")
    diet: str = Field(default="vegetarian")
    activity_level: float = Field(default=1.375)
    daily_calories: int = Field(..., ge=1000, le=6000)
    protein_target: int = Field(..., ge=20, le=400)
    carbs_target: int = Field(..., ge=20, le=800)
    fats_target: int = Field(..., ge=15, le=300)
    fibre_target: Optional[int] = Field(default=28, ge=10, le=100)


class AdminLoginRequest(BaseModel):
    email: str
    password: str


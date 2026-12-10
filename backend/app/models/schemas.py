"""
Pydantic Schemas (Data Models)
Defines the structure and validation for requests and responses.
"""
from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


# ==================== MEAL SCHEMAS ====================


class MealRecommendationRequest(BaseModel):
    """Input payload sent from the dashboard ingredient form."""
    ingredients: str = Field(
        ...,
        max_length=300,
        example="moong dal, spinach, ginger, tomato",
        description="Comma-separated ingredients on hand",
    )
    goal: Literal["balanced", "protein", "lighter", "energy"] = Field(
        default="balanced",
        example="balanced",
        description="Goal: balanced, protein, lighter, or energy",
    )
    diet: Literal["any", "vegetarian", "vegan", "eggetarian"] = Field(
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
    food_name: str = Field(..., min_length=2, max_length=100, example="2 Ragi Dosa with Sambar")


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
    title: str = Field(..., max_length=100, example="Palak Moong Dal")
    meal_type: str = Field(default="LUNCH · VEGETARIAN", example="LUNCH · VEGETARIAN")
    prep_time: str = Field(default="20 mins", example="20 mins")
    calories: Optional[int] = Field(default=300, example=320)
    protein: Optional[str] = Field(default="12g", example="15g")
    fibre: Optional[str] = Field(default="6g", example="6g")
    ingredients: List[str] = Field(
        default_factory=list,
        example=["spinach", "moong dal", "ghee"],
    )
    notes: Optional[str] = Field(default="Eat with 2 phulkas", max_length=300, example="Eat with 2 phulkas")


class UpdateSavedMealRequest(BaseModel):
    """UPDATE: Request to update notes or status of a saved meal."""
    notes: Optional[str] = Field(None, max_length=300, example="Cooked with extra garlic")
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
    goal: Literal["flexibility", "strength", "stress_relief", "energy", "weight_loss"] = Field(default="energy", example="energy")
    time_minutes: int = Field(default=15, ge=5, le=180, example=15)
    experience: str = Field(default="beginner", max_length=30, example="beginner")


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
    name: str = Field(..., min_length=2, max_length=60, example="Aarav Sharma")
    email: EmailStr = Field(..., example="aarav@example.com")
    password: str = Field(..., min_length=8, example="secret123")
    goal: Optional[Literal["weight_loss", "muscle_gain", "maintain", "eat_healthier", "balanced", "energy"]] = "balanced"
    diet: Optional[Literal["any", "vegetarian", "vegan", "eggetarian"]] = "vegetarian"

    @field_validator("email")
    @classmethod
    def validate_email_chars(cls, v: EmailStr) -> str:
        s = str(v).strip()
        if "'" in s or '"' in s:
            raise ValueError("Email contains invalid characters")
        return s

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 bytes")
        return v


class UserLoginRequest(BaseModel):
    email: EmailStr = Field(..., example="aarav@example.com")
    password: str = Field(..., example="secret123")

    @field_validator("email")
    @classmethod
    def validate_email_chars(cls, v: EmailStr) -> str:
        s = str(v).strip()
        if "'" in s or '"' in s:
            raise ValueError("Email contains invalid characters")
        return s

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 bytes")
        return v


class ForgotPasswordRequest(BaseModel):
    email: EmailStr = Field(..., example="aarav@example.com")

    @field_validator("email")
    @classmethod
    def validate_email_chars(cls, v: EmailStr) -> str:
        s = str(v).strip()
        if "'" in s or '"' in s:
            raise ValueError("Email contains invalid characters")
        return s


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10, max_length=200)
    password: str = Field(..., min_length=8, example="newSecret123")

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 bytes")
        return v


class AuthResponse(BaseModel):
    success: bool
    message: str
    user: Optional[dict] = None
    token: Optional[str] = None


class UserProfileUpdateRequest(BaseModel):
    dob: Optional[str] = None
    age: int = Field(..., ge=13, le=100)
    sex: Literal["male", "female", "other"] = Field(..., example="male")
    height_cm: float = Field(..., ge=100, le=240)
    current_weight_kg: float = Field(..., ge=30, le=250)
    target_weight_kg: float = Field(..., ge=30, le=250)
    goal: Literal["weight_loss", "muscle_gain", "maintain", "eat_healthier", "balanced", "energy"] = Field(..., example="weight_loss")
    diet: Literal["any", "vegetarian", "vegan", "eggetarian"] = Field(default="vegetarian")
    activity_level: float = Field(default=1.375)
    daily_calories: int = Field(..., ge=1000, le=6000)
    protein_target: int = Field(..., ge=20, le=400)
    carbs_target: int = Field(..., ge=20, le=800)
    fats_target: int = Field(..., ge=15, le=300)
    fibre_target: Optional[int] = Field(default=28, ge=10, le=100)


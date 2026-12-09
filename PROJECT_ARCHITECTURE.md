# Wellvian — System Architecture & Project Documentation

> Reference document for Project Reports, Technical Documentation, and Presentations (PPT).

---

## 1. Project Overview

**Wellvian** is a full-stack Indian nutrition, AI meal planning, hydration, and guided fitness web platform. Users create an account, complete a personalized health onboarding profile (age/DOB, biological sex, height, current weight, target weight, and primary objective such as weight loss or muscle gain), and receive tailored daily calorie and macronutrient targets, regional Indian recipes (including South Indian millet/ragi dishes), and MET-based calorie burn tracking.

---

## 2. Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend UI** | Semantic HTML5, Tailwind CSS (CDN), Custom CSS Variables (`#2a7d6e` Teal Bento Grid + Dark/Light Mode), Google Fonts (`Plus Jakarta Sans`, `Inter`), Lucide Icons, Chart.js |
| **Client Logic** | Vanilla JavaScript (ES6+), `localStorage` per-user state isolation, 30-minute inactivity session timeout |
| **Backend API** | Python 3.14, FastAPI, Uvicorn (ASGI), Pydantic v2 |
| **AI Inference** | Groq Official Python SDK (`openai/gpt-oss-120b` with JSON mode) + deterministic Smart Indian Culinary & Yoga Engine fallback |
| **Database** | MongoDB Atlas (Cloud NoSQL via `pymongo`), `certifi` TLS CA verification, `dnspython` public DNS SRV fallback (`8.8.8.8`, `1.1.1.1`) |
| **Security & Auth** | `bcrypt` password hashing, `PyJWT` (`HS256`) bearer tokens, separate role-based Admin JWT (`role: "admin"`), optional Google OAuth 2.0 |

---

## 3. System Architecture Diagram

```mermaid
flowchart LR
    User["User Browser\n(HTML5 / Tailwind / JS)"] -->|HTTPS / REST JSON| API["FastAPI Backend\n(Port 8000)"]
    Admin["Admin Console\n(admin.html)"] -->|Admin JWT| API
    API -->|Groq SDK| Groq["Groq Cloud LLM\n(openai/gpt-oss-120b)"]
    API -->|Fallback| Engine["Smart Indian Culinary\n& Yoga Engine"]
    API -->|PyMongo + TLS + DNS| Atlas[("MongoDB Atlas\nwellvian DB")]
```

---

## 4. Key Features & Algorithms

1. **Multi-User Authentication & Session Management:**
   - Secure registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcrypt` salted password hashes and 7-day JWTs.
   - Automatic session resumption when returning within the active window, paired with automatic **30-minute inactivity logout**.
   - Strict frontend and backend auth guards (no unauthenticated guest access).
2. **Personalized Health Onboarding & BMR/TDEE Engine:**
   - Collects Date of Birth / Age, Biological Sex, Height, Current Weight, Target Weight, Activity Level, Dietary Preference, and Primary Objective (`weight_loss`, `muscle_gain`, `maintain`, `eat_healthier`).
   - Uses the **Mifflin-St Jeor Equation**:
     - Male: `BMR = 10W + 6.25H - 5A + 5`
     - Female: `BMR = 10W + 6.25H - 5A - 161`
     - `TDEE = BMR × ActivityMultiplier`
     - Adjusts calories (`-450 kcal` for weight loss, `+300 kcal` for muscle gain) and protein (`1.2g–1.8g/kg`).
3. **Indian Diet AI & Food Diary Integration:**
   - Generates 3 structured Indian recipes (North & South Indian, including Ragi/millet dishes) with calories, protein, ingredients, and step-by-step cooking instructions.
   - Full CRUD meal plan synced to MongoDB Atlas. Marking a saved dish as **Cooked & Eaten** automatically logs its calories into Today's Food Diary (`Breakfast`, `Lunch`, `Evening Snacks`, or `Dinner`).
4. **50-Exercise Library & MET Calorie Burn:**
   - 30 functional bodyweight workouts + 20 classical yoga & pranayama poses.
   - Guided countdown timer with breath/tempo pacers and MET-based calorie calculation:
     - `Burned kcal = MET × Weight(kg) × (Duration_seconds / 3600)`
   - Automatically syncs burned calories with Daily Net Calorie Intake (`Intake - Burned`) and Progress charts.
5. **Protected Admin Monitoring Panel:**
   - Accessible only via separate administrator credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD` in `backend/.env`) issuing a `role: "admin"` JWT.
   - Monitors registered users, health profiles, saved meals, AI query logs, and MongoDB Atlas connectivity.

---

## 5. Complete File-by-File Description

### Backend (`d:\wellvian\backend\`)

| File Path | Purpose & Responsibilities |
|---|---|
| `backend/run.py` | Uvicorn ASGI launcher reading `HOST` and `PORT` from settings. |
| `backend/requirements.txt` | Python dependencies (`fastapi`, `uvicorn`, `pymongo`, `groq`, `bcrypt`, `pyjwt`, `certifi`, `dnspython`, `pydantic`). |
| `backend/.env` / `.env.example` | Environment configuration (MongoDB URI, Groq API key, JWT secret, Admin credentials). |
| `backend/app/main.py` | FastAPI application setup, CORS middleware, router registration, and `/health` check. |
| `backend/app/config.py` | Loads environment variables via `python-dotenv` into `Settings`. |
| `backend/app/database.py` | MongoDB Atlas client singleton with `certifi` SSL, public DNS SRV fallback, and unique email index creation. |
| `backend/app/models/schemas.py` | Pydantic v2 request/response schemas for Meals, Saved Meals CRUD, Workouts, Auth, Profile Onboarding, and Admin. |
| `backend/app/services/ai_service.py` | Coordinates with Groq SDK (`openai/gpt-oss-120b`) for JSON recipe/workout generation plus Smart Indian Culinary & Yoga fallback. |
| `backend/app/routes/auth.py` | User registration, login, `bcrypt`/`PyJWT` helpers, `get_current_user` dependency, Google OAuth verification, and `GET/PUT /api/auth/profile`. |
| `backend/app/routes/meals.py` | `POST /api/meals/recommend` endpoint calling `AIService` and logging query metadata. |
| `backend/app/routes/saved_meals.py` | Per-user authenticated CRUD (`POST`, `GET`, `PUT`, `DELETE` on `/api/saved-meals/`) scoped by `owner_email`. |
| `backend/app/routes/workouts.py` | `POST /api/workouts/recommend` endpoint generating guided Indian yoga & movement flows. |
| `backend/app/routes/admin.py` | Role-gated Admin API (`POST /api/admin/login`, `GET /api/admin/overview`, `DELETE /api/admin/users/{email}`). |

### Frontend (`d:\wellvian\frontend\`)

| File Path | Purpose & Responsibilities |
|---|---|
| `frontend/pages/intro.html` | Public Bento Grid landing page with split hero, animated counters, FAQ accordion, Dark/Light toggle, and responsive mobile drawer. |
| `frontend/pages/register.html` | Clean account creation page (Name, Email, Password) routing into Onboarding. |
| `frontend/pages/onboarding.html` | Post-signup health profile page collecting DOB/Age, Sex, Height, Current/Target Weight, Objective, and calculating daily macros. |
| `frontend/pages/login.html` | User authentication page with session auto-resume and inactivity expiry notice. |
| `frontend/pages/dashboard.html` | Authenticated home hub displaying saved meals, water glasses, burned calories, active goal target, and quick navigation. |
| `frontend/pages/meals.html` | Pantry-based Indian Diet AI recipe finder, step-by-step cooking instructions, and personal Meal Plan CRUD. |
| `frontend/pages/tracking.html` | Interactive 8-glass water tracker and 4-slot daily Food Diary with inline add forms and Net Calorie calculation. |
| `frontend/pages/workouts.html` | 50-exercise catalog (30 workouts + 20 yoga poses), guided timer player, AI routine generator, and daily burn log. |
| `frontend/pages/progress.html` | Interactive Chart.js dashboard (Macronutrient doughnut, Calories Burned line chart, Weekly Calorie Intake bar chart). |
| `frontend/pages/settings.html` | Full profile & calculated diet target editor (synced with MongoDB), app preferences, and 2-step Logout. |
| `frontend/pages/admin.html` | Separate Admin login gate and system monitoring dashboard. |
| `frontend/css/intro.css` | Bento Grid layout, Teal (`#2a7d6e`) & Dark Mode CSS custom properties, scroll animations, FAQ & sticky CTA styles. |
| `frontend/css/dashboard.css` | Shared app shell, sticky sidebar, topbar, stat cards, and responsive mobile drawer styles. |
| `frontend/css/pages.css` | Form controls, meal cards, water glasses, food diary slots, workout cards, and chart containers. |
| `frontend/css/login.css` | Clean card layout for Login, Register, Onboarding, and Admin auth screens. |
| `frontend/js/intro.js` | Landing page interactions (Dark/Light toggle, scroll reveal, animated counters, FAQ accordion, sticky CTA). |
| `frontend/js/auth.js` | Login/Register API integration, password visibility toggle, session auto-resume, and onboarding redirect. |
| `frontend/js/onboarding.js` | Real-time Mifflin-St Jeor BMR/TDEE macro calculator and `PUT /api/auth/profile` persistence. |
| `frontend/js/sidebar.js` | Auth guard, 30-minute inactivity auto-logout, active nav highlighting, mobile drawer, and topbar theme toggle. |
| `frontend/js/dashboard.js` | Populates user greeting, active goal & calorie target, water count, burned calories, and saved meals count. |
| `frontend/js/meals.js` | Calls `/api/meals/recommend`, renders step-by-step recipe cards, manages saved meals CRUD, and syncs eaten meals to Food Diary. |
| `frontend/js/tracking.js` | Per-user water tracker and inline Food Diary CRUD with Net Calorie calculation. |
| `frontend/js/exercise_library.js` | 50-exercise dataset (30 workouts + 20 yoga poses), MET calorie burn calculator, and daily burn persistence. |
| `frontend/js/workouts.js` | Renders 50-exercise catalog, filters/search, guided countdown timer, AI routine generator, and burn log. |
| `frontend/js/progress.js` | Computes live user progress bars and renders Chart.js analytics. |
| `frontend/js/settings.js` | Loads/saves full health profile & calculated targets to MongoDB + `localStorage` and handles logout. |
| `frontend/js/admin.js` | Admin authentication, system KPI rendering, user table management, and query/meal monitoring. |

---

## 6. MongoDB Database Collections (`wellvian`)

| Collection | Key Fields |
|---|---|
| `users` | `name`, `email` (unique), `password_hash`, `dob`, `age`, `sex`, `height_cm`, `current_weight_kg`, `target_weight_kg`, `goal`, `diet`, `activity_level`, `daily_calories`, `protein_target`, `carbs_target`, `fats_target`, `profile_completed`, `created_at` |
| `saved_meals` | `title`, `meal_type`, `prep_time`, `calories`, `protein`, `ingredients`, `notes`, `status` (`planned` / `completed`), `owner_email`, `created_at` |
| `meal_queries` | `ingredients`, `goal`, `diet`, `source` (`groq_ai` / `smart_engine_fallback`), `created_at` |

---

## 7. API Endpoints Summary

| Method & Path | Auth | Description |
|---|---|---|
| `GET /health` | Public | Backend and MongoDB Atlas health status |
| `POST /api/auth/register` | Public | Create new user account and issue JWT |
| `POST /api/auth/login` | Public | Authenticate user and return profile + JWT |
| `GET /api/auth/profile` | User JWT | Fetch full health profile and calculated targets |
| `PUT /api/auth/profile` | User JWT | Save onboarding details and calculated diet targets |
| `POST /api/meals/recommend` | Public | Generate 3 Indian recipes with instructions via Groq AI |
| `GET /api/saved-meals/` | User JWT | List authenticated user's saved meals |
| `POST /api/saved-meals/` | User JWT | Save a recipe to the user's meal plan |
| `PUT /api/saved-meals/{id}` | User JWT | Update meal status (`planned` / `completed`) or notes |
| `DELETE /api/saved-meals/{id}` | User JWT | Delete a saved meal |
| `POST /api/workouts/recommend` | Public | Generate guided yoga/workout routine via Groq AI |
| `POST /api/admin/login` | Admin Creds | Authenticate admin and issue `role: "admin"` JWT |
| `GET /api/admin/overview` | Admin JWT | Retrieve system counts, users, saved meals, and queries |
| `DELETE /api/admin/users/{email}` | Admin JWT | Delete a user account and their saved meals |

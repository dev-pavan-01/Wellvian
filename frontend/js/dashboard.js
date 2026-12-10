// ==========================================================================
// WELLVIAN DASHBOARD.JS — Home page overview
// Shows: today's date, personalized greeting, live stats from MongoDB & tracking
// ==========================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

document.addEventListener("DOMContentLoaded", async () => {
    if (window.wellvianSync?.ready) {
        await window.wellvianSync.ready;
    }

    // 1. Show today's date in Indian format (e.g. "Wednesday, Nov 4")
    const dateLabel = document.getElementById("todayDate");
    if (dateLabel) {
        dateLabel.textContent = new Intl.DateTimeFormat("en-IN", {
            weekday: "long",
            month: "short",
            day: "numeric"
        }).format(new Date());
    }

    // 2. Personalize user greeting & account link from per-user settings/auth
    let userScope = "guest";
    try {
        const user = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        userScope = (user.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        const settings = JSON.parse(localStorage.getItem(`wellvian_settings_${userScope}`) || "{}");

        const userName = settings.profileName || user.name || "Guest";
        const accountName = document.getElementById("accountName");
        const accountAvatar = document.getElementById("accountAvatar");
        const welcomeEyebrow = document.getElementById("welcomeEyebrow");

        if (accountName) accountName.textContent = userName;
        if (accountAvatar) accountAvatar.textContent = userName.charAt(0).toUpperCase();
        if (welcomeEyebrow) welcomeEyebrow.textContent = `WELCOME BACK, ${userName.toUpperCase()}`;

        // 3. Daily goal pill (includes Weight Loss / Muscle Gain + target kcal)
        const statDailyGoal = document.getElementById("statDailyGoal");
        if (statDailyGoal) {
            const goalKey = settings.dailyGoal || user.goal || "balanced";
            const goalLabels = {
                weight_loss: "Weight Loss",
                muscle_gain: "Muscle Gain",
                balanced: "Balanced eating",
                protein: "More protein",
                lighter: "Lighter meals",
                energy: "Everyday energy"
            };
            const label = goalLabels[goalKey] || "Balanced eating";
            statDailyGoal.textContent = settings.dailyCalories
                ? `${label} · ${Number(settings.dailyCalories).toLocaleString()} kcal`
                : label;
        }
    } catch (err) {
        console.warn("Could not load user profile:", err);
    }

    const dToday = new Date();
    const todayStr = `${dToday.getFullYear()}-${String(dToday.getMonth() + 1).padStart(2, "0")}-${String(dToday.getDate()).padStart(2, "0")}`;

    // 4. Load live water count from tracking page (per user, per day)
    const statWaterToday = document.getElementById("statWaterToday");
    if (statWaterToday) {
        const savedWater = localStorage.getItem(`wellvian_water_count_${userScope}_${todayStr}`) || "0";
        statWaterToday.innerHTML = `${savedWater} <small>glasses</small>`;
    }

    // 4a. Load real Day Streak from sync.js
    const statStreak = document.getElementById("statStreak");
    if (statStreak) {
        const streakVal = window.wellvianSync?.computeStreak ? window.wellvianSync.computeStreak(todayStr) : 0;
        statStreak.innerHTML = `${streakVal} <small>days</small>`;
    }

    // 4b. Load today's burned calories from Workouts & Yoga log (per user)
    const statBurnedToday = document.getElementById("statBurnedToday");
    if (statBurnedToday) {
        try {
            const d = new Date();
            const key = `wellvian_burn_${userScope}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            const log = JSON.parse(localStorage.getItem(key) || "[]");
            const burned = log.reduce((sum, x) => sum + (Number(x.caloriesBurned) || 0), 0);
            statBurnedToday.innerHTML = `${burned} <small>kcal</small>`;
        } catch (e) {
            statBurnedToday.innerHTML = `0 <small>kcal</small>`;
        }
    }

    // 5. Load saved meals count from MongoDB for THIS logged-in user
    const statMealsSaved = document.getElementById("statMealsSaved");
    if (statMealsSaved) {
        const token = localStorage.getItem("wellvian_token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        fetch(`${API_BASE_URL}/api/saved-meals/`, { headers })
            .then(res => {
                if (!res.ok) throw new Error("Offline");
                return res.json();
            })
            .then(meals => {
                statMealsSaved.textContent = Array.isArray(meals) ? String(meals.length) : "0";
            })
            .catch(() => {
                try {
                    const localMeals = JSON.parse(localStorage.getItem(`wellvian_saved_meals_${userScope}`) || "[]");
                    statMealsSaved.textContent = String(localMeals.length);
                } catch {
                    statMealsSaved.textContent = "0";
                }
            });
    }
});

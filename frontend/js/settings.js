// ============================================================================
// WELLVIAN SETTINGS.JS — Saves profile and wellness preferences locally.
// ============================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

function getSettingsStorageKey() {
    try {
        const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        const scope = (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        return `wellvian_settings_${scope}`;
    } catch (e) {
        return "wellvian_settings_guest";
    }
}
const SETTINGS_STORAGE_KEY = getSettingsStorageKey();

document.addEventListener("DOMContentLoaded", () => {
    const settingsForm = document.getElementById("settingsForm");
    const saveButton = document.getElementById("saveBtn");
    const saveMessage = document.getElementById("saveSuccess");
    const logoutBtn = document.getElementById("logoutBtn");
    const sessionUserDisplay = document.getElementById("sessionUserDisplay");

    if (!settingsForm) return;

    restoreSettings();

    settingsForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const settings = Object.fromEntries(
            [...settingsForm.elements]
                .filter((element) => (
                    element.id && element.matches("input, select, textarea")
                ))
                .map((element) => [element.id, element.value])
        );

        try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
            showSaveMessage("Preferences saved successfully.");

            if (sessionUserDisplay && settings.profileName) {
                sessionUserDisplay.textContent = settings.profileName;
            }

            // Also persist updated profile & targets to MongoDB Atlas
            const token = localStorage.getItem("wellvian_token");
            if (token && settings.profileAge && settings.height && settings.weight) {
                fetch(`${API_BASE_URL}/api/auth/profile`, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        dob: settings.profileDob || null,
                        age: parseInt(settings.profileAge || "22", 10) || 22,
                        sex: settings.profileSex || "male",
                        height_cm: parseFloat(settings.height || "170") || 170,
                        current_weight_kg: parseFloat(settings.weight || "65") || 65,
                        target_weight_kg: parseFloat(settings.targetWeight || settings.weight || "65") || 65,
                        goal: settings.dailyGoal || "balanced",
                        diet: settings.foodPref || "vegetarian",
                        activity_level: parseFloat(settings.activityLevel || "1.375") || 1.375,
                        daily_calories: parseInt(settings.dailyCalories || "2000", 10) || 2000,
                        protein_target: parseInt(settings.proteinTarget || "80", 10) || 80,
                        carbs_target: parseInt(settings.carbsTarget || "220", 10) || 220,
                        fats_target: parseInt(settings.fatsTarget || "60", 10) || 60,
                        fibre_target: parseInt(settings.fibreTarget || "28", 10) || 28
                    })
                }).catch(() => {});
            }
        } catch (error) {
            console.error("Could not save preferences:", error);
            showSaveMessage("Could not save preferences. Please try again.");
        }
    });

    // Logout handler (clean inline 2-step confirmation — no browser confirm popup)
    if (logoutBtn) {
        let confirmLogout = false;
        logoutBtn.addEventListener("click", () => {
            if (!confirmLogout) {
                confirmLogout = true;
                logoutBtn.textContent = "Click again to confirm log out";
                setTimeout(() => {
                    confirmLogout = false;
                    logoutBtn.textContent = "Log out";
                }, 3500);
                return;
            }
            localStorage.removeItem("wellvian_token");
            localStorage.removeItem("wellvian_user");
            localStorage.removeItem("wellvian_last_active");
            window.location.href = "login.html";
        });
    }

    function restoreSettings() {
        try {
            const savedSettings = JSON.parse(
                localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}"
            );

            Object.entries(savedSettings).forEach(([id, value]) => {
                const field = document.getElementById(id);
                if (field && typeof value === "string") {
                    field.value = value;
                }
            });
        } catch (error) {
            console.warn("Could not restore saved preferences:", error);
        }

        try {
            const user = JSON.parse(localStorage.getItem("wellvian_user") || "null");
            const nameField = document.getElementById("profileName");
            const emailField = document.getElementById("profileEmail");

            if (user?.name && nameField && !nameField.value) {
                nameField.value = user.name;
            }
            if (user?.email && emailField && !emailField.value) {
                emailField.value = user.email;
            }

            if (sessionUserDisplay) {
                sessionUserDisplay.textContent = user?.name || nameField?.value || "Account";
            }

            // Hydrate from MongoDB profile if available
            const token = localStorage.getItem("wellvian_token");
            if (token) {
                fetch(`${API_BASE_URL}/api/auth/profile`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                .then(r => r.ok ? r.json() : null)
                .then(res => {
                    const p = res?.profile;
                    if (!p) return;
                    const map = {
                        profileName: p.name,
                        profileEmail: p.email,
                        profileDob: p.dob,
                        profileAge: p.age,
                        profileSex: p.sex,
                        height: p.height_cm,
                        weight: p.current_weight_kg,
                        targetWeight: p.target_weight_kg,
                        activityLevel: p.activity_level,
                        dailyGoal: p.goal,
                        foodPref: p.diet,
                        dailyCalories: p.daily_calories,
                        proteinTarget: p.protein_target,
                        carbsTarget: p.carbs_target,
                        fatsTarget: p.fats_target,
                        fibreTarget: p.fibre_target
                    };
                    Object.entries(map).forEach(([id, val]) => {
                        const el = document.getElementById(id);
                        if (el && val !== undefined && val !== null && !el.value) {
                            el.value = String(val);
                        }
                    });
                }).catch(() => {});
            }
        } catch (error) {
            console.warn("Could not load account details:", error);
        }
    }

    function showSaveMessage(message) {
        if (!saveMessage) return;

        saveMessage.textContent = message;
        saveMessage.hidden = false;
        saveButton?.focus();

        window.setTimeout(() => {
            saveMessage.hidden = true;
        }, 2500);
    }
});

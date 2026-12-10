// ==========================================================================
// WELLVIAN ONBOARDING.JS — Calculates Personalized Diet & Fitness Plan
// Uses Mifflin-St Jeor BMR (Sex, Age/DOB, Height, Weight) + Activity + Objective
// ==========================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("onboardingForm");
    const dobInput = document.getElementById("dob");
    const ageInput = document.getElementById("age");
    const sexInput = document.getElementById("sex");
    const heightInput = document.getElementById("height_cm");
    const currentWeightInput = document.getElementById("current_weight_kg");
    const targetWeightInput = document.getElementById("target_weight_kg");
    const goalInput = document.getElementById("goal");
    const dietInput = document.getElementById("diet");
    const activityInput = document.getElementById("activity_level");
    const statusEl = document.getElementById("onboardingStatus");
    const saveBtn = document.getElementById("saveProfileBtn");

    // Set sensible default DOB matching age 22
    if (dobInput && !dobInput.value) {
        const d = new Date();
        d.setFullYear(d.getFullYear() - 22);
        dobInput.value = d.toISOString().split("T")[0];
    }

    // Auto-calculate age when DOB changes
    if (dobInput && ageInput) {
        dobInput.addEventListener("change", () => {
            if (!dobInput.value) return;
            const birth = new Date(dobInput.value);
            const today = new Date();
            let age = today.getFullYear() - birth.getFullYear();
            const m = today.getMonth() - birth.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
            if (age >= 13 && age <= 100) ageInput.value = age;
            recalculatePlan();
        });
    }

    function recalculatePlan() {
        const age = Math.max(13, Math.min(100, parseInt(ageInput?.value || "22", 10) || 22));
        const sex = sexInput?.value || "male";
        const height = Math.max(100, Math.min(240, parseFloat(heightInput?.value || "170") || 170));
        const weight = Math.max(30, Math.min(250, parseFloat(currentWeightInput?.value || "68") || 68));
        const targetWeight = Math.max(30, Math.min(250, parseFloat(targetWeightInput?.value || "63") || 63));
        const goal = goalInput?.value || "weight_loss";
        const activity = parseFloat(activityInput?.value || "1.375") || 1.375;

        // Mifflin-St Jeor BMR
        let sexOffset = -78;
        if (sex === "male") sexOffset = 5;
        else if (sex === "female") sexOffset = -161;

        const bmr = (10 * weight) + (6.25 * height) - (5 * age) + sexOffset;
        const tdee = bmr * activity;

        let dailyCalories = Math.round(tdee);
        let proteinPerKg = 1.2;
        let paceText = "Maintenance balance";

        if (goal === "weight_loss") {
            dailyCalories = Math.max(1200, Math.round(tdee - 450));
            proteinPerKg = 1.5;
            const diff = Math.max(0, weight - targetWeight);
            const weeks = diff > 0 ? Math.ceil(diff / 0.45) : 0;
            paceText = weeks > 0 ? `~0.45 kg/week · Est. ${weeks} wks to ${targetWeight} kg` : "Fat loss deficit (-450 kcal/day)";
        } else if (goal === "muscle_gain") {
            dailyCalories = Math.round(tdee + 300);
            proteinPerKg = 1.8;
            const diff = Math.max(0, targetWeight - weight);
            const weeks = diff > 0 ? Math.ceil(diff / 0.25) : 0;
            paceText = weeks > 0 ? `~0.25 kg/week · Est. ${weeks} wks to ${targetWeight} kg` : "Lean surplus (+300 kcal/day)";
        } else if (goal === "eat_healthier") {
            dailyCalories = Math.round(tdee);
            proteinPerKg = 1.3;
            paceText = "Whole-food nutrient balance";
        } else {
            dailyCalories = Math.round(tdee);
            proteinPerKg = 1.25;
            paceText = `Maintain ${weight} kg`;
        }

        const protein = Math.round(weight * proteinPerKg);
        const fats = Math.round((dailyCalories * 0.27) / 9);
        const carbs = Math.max(50, Math.round((dailyCalories - (protein * 4 + fats * 9)) / 4));
        const fibre = Math.max(22, Math.round((dailyCalories / 1000) * 14));

        const calEl = document.getElementById("calcCalories");
        const proEl = document.getElementById("calcProtein");
        const carbEl = document.getElementById("calcCarbs");
        const fatEl = document.getElementById("calcFats");
        const fibEl = document.getElementById("calcFibre");
        const paceEl = document.getElementById("calcPace");

        if (calEl) calEl.textContent = dailyCalories.toLocaleString();
        if (proEl) proEl.textContent = `${protein}g`;
        if (carbEl) carbEl.textContent = `${carbs}g`;
        if (fatEl) fatEl.textContent = `${fats}g`;
        if (fibEl) fibEl.textContent = `${fibre}g`;
        if (paceEl) paceEl.textContent = paceText;

        return {
            dob: dobInput?.value || null,
            age,
            sex,
            height_cm: height,
            current_weight_kg: weight,
            target_weight_kg: targetWeight,
            goal,
            diet: dietInput?.value || "vegetarian",
            activity_level: activity,
            daily_calories: dailyCalories,
            protein_target: protein,
            carbs_target: carbs,
            fats_target: fats,
            fibre_target: fibre
        };
    }

    [ageInput, sexInput, heightInput, currentWeightInput, targetWeightInput, goalInput, dietInput, activityInput].forEach((el) => {
        el?.addEventListener("input", recalculatePlan);
        el?.addEventListener("change", recalculatePlan);
    });
    recalculatePlan();

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const payload = recalculatePlan();
            const token = localStorage.getItem("wellvian_token");
            if (!token) {
                window.location.replace("login.html");
                return;
            }

            if (saveBtn) saveBtn.disabled = true;
            if (statusEl) {
                statusEl.textContent = "Saving your personalized plan...";
                statusEl.style.color = "#2a7d6e";
            }

            try {
                const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail || "Could not save profile.");

                const user = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
                const updatedUser = { ...user, ...payload, profile_completed: true };
                localStorage.setItem("wellvian_user", JSON.stringify(updatedUser));
                localStorage.setItem("wellvian_last_active", String(Date.now()));

                const scope = (updatedUser.email || "").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
                if (scope) {
                    localStorage.setItem(`wellvian_settings_${scope}`, JSON.stringify({
                        profileName: updatedUser.name || "",
                        profileEmail: updatedUser.email || "",
                        profileDob: payload.dob || "",
                        profileAge: String(payload.age),
                        profileSex: payload.sex,
                        height: String(payload.height_cm),
                        weight: String(payload.current_weight_kg),
                        targetWeight: String(payload.target_weight_kg),
                        dailyGoal: payload.goal,
                        foodPref: payload.diet,
                        activityLevel: String(payload.activity_level),
                        dailyCalories: String(payload.daily_calories),
                        proteinTarget: String(payload.protein_target),
                        carbsTarget: String(payload.carbs_target),
                        fatsTarget: String(payload.fats_target),
                        fibreTarget: String(payload.fibre_target)
                    }));
                }

                if (statusEl) statusEl.textContent = "Profile saved! Launching your dashboard...";
                setTimeout(() => { window.location.href = "dashboard.html"; }, 600);
            } catch (err) {
                if (statusEl) {
                    statusEl.textContent = err.message || "Failed to save profile.";
                    statusEl.style.color = "#B91C1C";
                }
                if (saveBtn) saveBtn.disabled = false;
            }
        });
    }
});

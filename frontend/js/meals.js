// ==========================================================================
// WELLVIAN MEALS.JS — Meal Ideas page
// Handles: AI meal recommendations, MongoDB CRUD for saved meals
// ==========================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

function getAuthHeaders(extraHeaders = {}) {
    const token = localStorage.getItem("wellvian_token");
    return token
        ? { ...extraHeaders, Authorization: `Bearer ${token}` }
        : extraHeaders;
}

// Store the current AI-generated recipes so we can save them
let currentRecipes = [];

// Helper toast notification
function showToast(message, type = "success") {
    let container = document.querySelector(".toast-container");
    if (!container) {
        container = document.createElement("div");
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("toast-exit");
        setTimeout(() => toast.remove(), 250);
    }, 2800);
}

document.addEventListener("DOMContentLoaded", () => {
    // Grab references to all the elements we need
    const mealForm = document.getElementById("mealForm");
    const mealMessage = document.getElementById("mealMessage");
    const mealGrid = document.querySelector(".meal-grid");
    const savedMealsList = document.getElementById("savedMealsList");
    const refreshBtn = document.getElementById("refreshMealsBtn");

    // -------------------------------------------------------------------------
    // 0. Auto-Personalize Meal Goal & Diet from User Sign-Up / Settings Profile
    // -------------------------------------------------------------------------
    try {
        const user = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        const scope = (user.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        const settings = JSON.parse(localStorage.getItem(`wellvian_settings_${scope}`) || "{}");
        const userGoal = settings.dailyGoal || user.goal || "balanced";
        const userDiet = settings.foodPref || user.diet || "vegetarian";

        const goalSelect = document.getElementById("goal");
        const dietSelect = document.getElementById("diet");
        const goalToMealMap = {
            weight_loss: "lighter",
            muscle_gain: "protein",
            energy: "energy",
            balanced: "balanced",
            protein: "protein",
            lighter: "lighter"
        };
        if (goalSelect && goalToMealMap[userGoal]) {
            goalSelect.value = goalToMealMap[userGoal];
        }
        if (dietSelect && userDiet) {
            dietSelect.value = userDiet;
        }
        if (mealMessage && (settings.dailyCalories || userGoal !== "balanced")) {
            const goalNames = {
                weight_loss: "Weight Loss",
                muscle_gain: "Muscle Gain",
                balanced: "Balanced",
                energy: "Energy"
            };
            const label = goalNames[userGoal] || userGoal;
            const targetTxt = settings.dailyCalories ? ` (${Number(settings.dailyCalories).toLocaleString()} kcal · ${settings.proteinTarget || 80}g protein)` : "";
            mealMessage.textContent = `Personalized for your ${label} plan${targetTxt}. Enter ingredients above to generate recipes.`;
            mealMessage.style.color = "#2a7d6e";
        }
    } catch (e) {}

    // -------------------------------------------------------------------------
    // 1. AI Meal Recommendations (calls FastAPI backend → Python AI engine)
    // -------------------------------------------------------------------------
    if (mealForm) {
        mealForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const ingredients = (
                document.getElementById("ingredients") ||
                document.getElementById("ingredientsInput")
            )?.value.trim();

            const goal = (
                document.getElementById("goal") ||
                document.getElementById("goalSelect")
            )?.value || "balanced";

            const diet = (
                document.getElementById("diet") ||
                document.getElementById("dietSelect")
            )?.value || "any";

            const submitButton = mealForm.querySelector("button[type='submit']");

            if (!ingredients) {
                if (mealMessage) {
                    mealMessage.textContent = "Please enter at least one ingredient (e.g., paneer, spinach, dal).";
                    mealMessage.style.color = "var(--orange)";
                }
                return;
            }

            // Show loading state
            if (mealMessage) {
                mealMessage.textContent = "Crafting your Indian meal plan from kitchen ingredients...";
                mealMessage.style.color = "#52616B";
            }
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.innerHTML = `Crafting dishes...`;
            }

            try {
                const response = await fetch(`${API_BASE_URL}/api/meals/recommend`, {
                    method: "POST",
                    headers: getAuthHeaders({ "Content-Type": "application/json" }),
                    body: JSON.stringify({ ingredients, goal, diet })
                });

                if (!response.ok) throw new Error(`Server error ${response.status}`);

                const data = await response.json();

                if (data.success && Array.isArray(data.recipes) && data.recipes.length > 0) {
                    currentRecipes = data.recipes;
                    renderRecipes(data.recipes);

                    const source = data.source === "groq_ai"
                        ? "Wellvian AI"
                        : "Wellvian Smart Indian Engine";
                    if (mealMessage) {
                        mealMessage.textContent = `${data.personalized_note} (via ${source})`;
                        mealMessage.style.color = "#2D6A4F";
                    }
                    showToast("New recipes ready!", "success");
                } else {
                    throw new Error("No recipes returned");
                }
            } catch (err) {
                console.warn("Backend offline or error:", err);
                // Smart fallback recipes directly on the client if backend server is not running
                const fallbackDishes = generateClientFallbackRecipes(ingredients, goal, diet);
                currentRecipes = fallbackDishes;
                renderRecipes(fallbackDishes);

                if (mealMessage) {
                    mealMessage.textContent = "Recipes curated from your ingredients.";
                    mealMessage.style.color = "#52616B";
                }
            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.innerHTML = `Find meal ideas <span aria-hidden="true">→</span>`;
                }
            }
        });
    }

    // Dynamic renderer for recipe cards with step-by-step cooking instructions
    function renderRecipes(recipes) {
        if (!mealGrid) return;

        mealGrid.innerHTML = recipes.map((recipe, i) => {
            const tags = (recipe.tags || []).slice(0, 3)
                .map((tag) => `<span class="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] font-medium">${escapeHtml(tag)}</span>`)
                .join("");

            const usedList = (recipe.ingredients_used || []).map(escapeHtml).join(", ");
            const extraList = (recipe.additional_needed || []).map(escapeHtml).join(", ");

            const stepsHtml = Array.isArray(recipe.instructions) && recipe.instructions.length > 0
                ? `<ol class="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)] list-decimal list-inside leading-relaxed">
                    ${recipe.instructions.map(step => `<li>${escapeHtml(step)}</li>`).join("")}
                   </ol>`
                : `<p class="mt-2 text-xs text-[var(--text-secondary)]">Prepare ingredients, temper with Indian spices, and cook on medium flame until tender.</p>`;

            const caloriesBadge = recipe.calories ? `<span class="highlight">${escapeHtml(recipe.calories)} kcal</span>` : "";
            const proteinBadge = recipe.protein ? `<span>Protein: ${escapeHtml(recipe.protein)}</span>` : "";
            const fibreBadge = recipe.fibre ? `<span>Fibre: ${escapeHtml(recipe.fibre)}</span>` : `<span>Fibre: 6g</span>`;

            return `
                <article class="meal-card" style="animation: pageEntrance 0.3s ease;">
                    <div class="meal-card-body">
                        <span class="meal-badge">${escapeHtml(recipe.meal_type || "INDIAN MEAL")}</span>
                        <h3>${escapeHtml(recipe.title)}</h3>
                        <p class="meal-desc">${escapeHtml(recipe.description)}</p>

                        ${tags ? `<div class="flex flex-wrap gap-1.5 mb-3">${tags}</div>` : ""}

                        ${(usedList || extraList) ? `
                        <div class="mb-3 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] space-y-1">
                            ${usedList ? `<p class="text-[var(--text-primary)]"><strong>Using:</strong> ${usedList}</p>` : ""}
                            ${extraList ? `<p class="text-[var(--text-secondary)]"><strong>Pantry extras:</strong> ${extraList}</p>` : ""}
                        </div>` : ""}

                        <details open class="mb-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3">
                            <summary class="text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none flex items-center justify-between">
                                <span>How to Make It (Step-by-Step)</span>
                                <span class="text-[10px] text-[var(--text-secondary)] font-normal">toggle</span>
                            </summary>
                            ${stepsHtml}
                        </details>

                        <div class="meal-meta">
                            ${caloriesBadge}
                            ${proteinBadge}
                            ${fibreBadge}
                            <span>${escapeHtml(recipe.prep_time || "20 mins")}</span>
                        </div>
                    </div>
                    <div class="meal-card-actions">
                        <button class="btn-save-meal" id="saveBtn_${i}" onclick="saveMeal(${i})">
                            + Save to Meal Plan
                        </button>
                    </div>
                </article>
            `;
        }).join("");
    }

    // Client-side smart recipe fallback generator for instant demo resilience
    function generateClientFallbackRecipes(ingredients, goal, diet) {
        const lower = ingredients.toLowerCase();
        const results = [];

        if (lower.includes("paneer")) {
            results.push({
                title: "Tawa Paneer Bhurji",
                meal_type: "LUNCH · HIGH PROTEIN",
                description: "Scrambled paneer tossed with diced onions, tomatoes, green chillies and fresh coriander.",
                prep_time: "15 mins",
                tags: ["High Protein", "Quick Prep", "Vegetarian"],
                benefits: "Rich in calcium and muscle-building milk protein.",
                ingredients_used: ["paneer", "onion", "tomato"]
            });
        }
        if (lower.includes("spinach") || lower.includes("palak")) {
            results.push({
                title: "Garlic Palak Dal",
                meal_type: "DINNER · BALANCED",
                description: "Wholesome yellow dal cooked with finely shredded spinach and tempered with golden roasted garlic.",
                prep_time: "20 mins",
                tags: ["Iron Rich", "High Fibre", "Comfort Food"],
                benefits: "Iron and folate rich dish for sustained energy.",
                ingredients_used: ["spinach", "dal", "garlic"]
            });
        }
        if (lower.includes("rice") || lower.includes("chawal")) {
            results.push({
                title: "Vegetable Moong Khichdi",
                meal_type: "LUNCH · LIGHT & SOOTHING",
                description: "Comforting one-pot meal made with fragrant rice, split moong lentils, and roasted cumin.",
                prep_time: "20 mins",
                tags: ["Pantry Friendly", "Easy to Digest", "Traditional"],
                benefits: "Complete protein combination of cereal and legume.",
                ingredients_used: ["rice", "moong dal", "spices"]
            });
        }

        // Fill up to 3 recipes if needed
        if (results.length < 3) {
            results.push({
                title: "Chatpata Kala Chana Salad",
                meal_type: "SNACK · VEGAN",
                description: "Nutritious boiled black chickpeas tossed with chopped cucumber, tomato, chaat masala, and fresh lemon.",
                prep_time: "10 mins",
                tags: ["High Fibre", "Plant Based", "No Cook"],
                benefits: "Low glycemic index and high dietary fibre for clean satiety.",
                ingredients_used: ["kala chana", "onion", "tomato", "lemon"]
            });
        }
        if (results.length < 3) {
            results.push({
                title: "Spiced Oats & Moong Cheela",
                meal_type: "BREAKFAST · BALANCED",
                description: "Golden savoury pancakes made from ground moong dal, rolled oats, and fresh ginger.",
                prep_time: "15 mins",
                tags: ["Gluten Conscious", "High Protein", "Breakfast"],
                benefits: "Complex carbohydrates and clean plant protein.",
                ingredients_used: ["moong dal", "oats", "ginger"]
            });
        }

        return results.slice(0, 3);
    }

    // -------------------------------------------------------------------------
    // 2. MONGODB CRUD — Save, Load, Update, Delete meals
    // -------------------------------------------------------------------------

    // [CREATE] — save dynamically generated recipe to MongoDB
    window.saveMeal = async function(index) {
        const recipe = currentRecipes[index];
        if (!recipe) return;

        const saveBtn = document.getElementById(`saveBtn_${index}`);
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = "Saving...";
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/saved-meals/`, {
                method: "POST",
                headers: getAuthHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({
                    title: recipe.title,
                    meal_type: recipe.meal_type || "INDIAN MEAL",
                    prep_time: recipe.prep_time || "20 mins",
                    calories: Number(recipe.calories) || 300,
                    protein: String(recipe.protein || "12g"),
                    fibre: String(recipe.fibre || "6g"),
                    ingredients: recipe.ingredients_used || [],
                    notes: recipe.benefits || "Saved from Wellvian recipe suggestions"
                })
            });

            if (!response.ok) throw new Error("Failed to save meal");

            if (saveBtn) {
                saveBtn.classList.add("saved");
                saveBtn.textContent = "Saved to Plan";
            }

            showToast(`Saved "${recipe.title}" to your meal plan.`, "success");
            loadSavedMeals();
        } catch (err) {
            console.error("Save error:", err);
            saveLocalMeal({
                id: "local_" + Date.now(),
                title: recipe.title,
                meal_type: recipe.meal_type || "INDIAN MEAL",
                prep_time: recipe.prep_time || "20 mins",
                calories: Number(recipe.calories) || 300,
                protein: String(recipe.protein || "12g"),
                status: "planned",
                notes: recipe.benefits || "Saved to your plan"
            });
            if (saveBtn) {
                saveBtn.classList.add("saved");
                saveBtn.textContent = "Saved to Plan";
            }
            showToast(`Saved "${recipe.title}" to your plan.`, "success");
            loadSavedMeals();
        }
    };

    // Save initial static cards
    window.saveInitialMeal = function(title, mealType, prepTime, ingredientsStr, btnIdx, calories = 320, protein = "14g") {
        const recipe = {
            title: title,
            meal_type: mealType,
            prep_time: prepTime,
            calories: calories,
            protein: protein,
            ingredients_used: ingredientsStr.split(",").map(s => s.trim()),
            benefits: "Everyday wholesome Indian recipe"
        };
        currentRecipes[btnIdx] = recipe;
        window.saveMeal(btnIdx);
    };

    function getLocalMealsKey() {
        try {
            const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
            const scope = (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
            return `wellvian_saved_meals_${scope}`;
        } catch {
            return "wellvian_saved_meals_guest";
        }
    }

    // Local storage fallback helper for offline demonstration
    function saveLocalMeal(meal) {
        const list = getLocalMeals();
        list.unshift(meal);
        localStorage.setItem(getLocalMealsKey(), JSON.stringify(list));
    }

    function getLocalMeals() {
        try {
            return JSON.parse(localStorage.getItem(getLocalMealsKey()) || "[]");
        } catch {
            return [];
        }
    }

    let currentSavedMeals = [];

    function syncMealToDailyDiary(meal, isEaten) {
        if (!meal) return;
        try {
            const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
            const scope = (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
            const d = new Date();
            const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            const diaryKey = `wellvian_food_diary_${scope}_${todayStr}`;
            const raw = localStorage.getItem(diaryKey);
            const diary = raw ? JSON.parse(raw) : { breakfast: [], lunch: [], dinner: [], snacks: [] };

            const entryId = `saved_${meal.id}`;
            ["breakfast", "lunch", "dinner", "snacks"].forEach((s) => {
                if (Array.isArray(diary[s])) {
                    diary[s] = diary[s].filter((item) => item.id !== entryId);
                } else {
                    diary[s] = [];
                }
            });

            if (isEaten) {
                const mt = (meal.meal_type || "").toLowerCase();
                let targetSlot = "lunch";
                if (mt.includes("breakfast")) targetSlot = "breakfast";
                else if (mt.includes("dinner")) targetSlot = "dinner";
                else if (mt.includes("snack")) targetSlot = "snacks";

                diary[targetSlot].push({
                    id: entryId,
                    name: meal.title,
                    kcal: Number(meal.calories) || 300,
                    protein: parseInt(String(meal.protein || "12"), 10) || 12,
                    fibre: parseInt(String(meal.fibre || "6"), 10) || 6
                });
            }

            localStorage.setItem(diaryKey, JSON.stringify(diary));
        } catch (e) {
            console.warn("Could not sync eaten meal to diary:", e);
        }
    }

    async function loadSavedMeals() {
        if (!savedMealsList) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/saved-meals/`, {
                headers: getAuthHeaders(),
            });
            if (!response.ok) throw new Error("Fetch failed");

            const meals = await response.json();
            renderSavedMeals(meals);
        } catch (err) {
            const localList = getLocalMeals();
            if (localList.length > 0) {
                renderSavedMeals(localList);
            } else {
                currentSavedMeals = [];
                savedMealsList.innerHTML = `
                    <p class="empty-meals-hint text-xs text-[var(--text-secondary)] py-3">
                        No meals saved yet. Click <strong>"+ Save to Meal Plan"</strong> on any recipe above to add it here.
                    </p>
                `;
            }
        }
    }

    function renderSavedMeals(meals) {
        currentSavedMeals = Array.isArray(meals) ? meals : [];
        if (currentSavedMeals.length === 0) {
            savedMealsList.innerHTML = `
                <p class="empty-meals-hint text-xs text-[var(--text-secondary)] py-3">
                    No meals saved yet. Click <strong>"+ Save to Meal Plan"</strong> on any recipe above to add it here.
                </p>
            `;
            return;
        }

        savedMealsList.innerHTML = currentSavedMeals.map((meal) => {
            const done = meal.status === "completed";
            const badgeClass = done ? "completed" : "planned";
            const statusText = done ? "eaten" : "planned";
            const actionLabel = done ? "Mark Planned" : "Mark Cooked & Eaten";
            const nextStatus = done ? "planned" : "completed";
            const kcalText = meal.calories ? `${escapeHtml(meal.calories)} kcal` : "300 kcal";
            const safeId = escapeHtml(meal.id);

            return `
                <div class="saved-meal-item ${done ? "completed" : ""}" id="meal_${safeId}">
                    <div class="saved-meal-left">
                        <h4 class="saved-meal-title font-semibold text-[var(--text-primary)]">${escapeHtml(meal.title)}</h4>
                        <div class="saved-meal-meta">
                            <span class="saved-meal-status ${badgeClass}">${statusText}</span>
                            <span>${kcalText}</span>
                            <span>${escapeHtml(meal.prep_time)}</span>
                            <span>${escapeHtml(meal.notes || "")}</span>
                        </div>
                    </div>
                    <div class="saved-meal-actions">
                        <button class="btn-tiny" onclick="updateMealStatus('${safeId}', '${nextStatus}')">
                            ${actionLabel}
                        </button>
                        <button class="btn-tiny btn-tiny-danger" onclick="deleteMeal('${safeId}')">
                            Remove
                        </button>
                    </div>
                </div>
            `;
        }).join("");
    }

    window.updateMealStatus = async function(mealId, newStatus) {
        const mealObj = currentSavedMeals.find((m) => String(m.id) === String(mealId));
        const isEaten = newStatus === "completed";

        if (mealId.startsWith("local_")) {
            const list = getLocalMeals().map(m => m.id === mealId ? { ...m, status: newStatus } : m);
            localStorage.setItem(getLocalMealsKey(), JSON.stringify(list));
            syncMealToDailyDiary(mealObj, isEaten);
            renderSavedMeals(list);
            showToast(isEaten ? `Logged "${mealObj?.title || "Meal"}" to Today's Food Diary.` : "Moved back to planned.", "success");
            return;
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/saved-meals/${mealId}`, {
                method: "PUT",
                headers: getAuthHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ status: newStatus })
            });
            if (!res.ok) throw new Error("Update failed");
            syncMealToDailyDiary(mealObj, isEaten);
            showToast(isEaten ? `Logged "${mealObj?.title || "Meal"}" (${mealObj?.calories || 300} kcal) to Today's Food Diary.` : "Meal marked as planned.", "success");
            loadSavedMeals();
        } catch (err) {
            showToast("Could not update meal status. Please try again.", "info");
        }
    };

    window.deleteMeal = async function(mealId) {
        const mealObj = currentSavedMeals.find((m) => String(m.id) === String(mealId));
        if (mealId.startsWith("local_")) {
            const list = getLocalMeals().filter(m => m.id !== mealId);
            localStorage.setItem(getLocalMealsKey(), JSON.stringify(list));
            syncMealToDailyDiary(mealObj, false);
            renderSavedMeals(list);
            showToast("Meal removed from your plan.", "info");
            return;
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/saved-meals/${mealId}`, {
                method: "DELETE",
                headers: getAuthHeaders(),
            });
            if (!res.ok) throw new Error("Delete failed");
            syncMealToDailyDiary(mealObj, false);
            showToast("Meal removed from your plan.", "info");
            loadSavedMeals();
        } catch (err) {
            showToast("Could not remove meal. Please try again.", "info");
        }
    };

    // Refresh button
    if (refreshBtn) {
        refreshBtn.addEventListener("click", () => {
            refreshBtn.textContent = "↻ Refreshing...";
            loadSavedMeals().finally(() => {
                setTimeout(() => { refreshBtn.textContent = "↻ Refresh"; }, 400);
            });
        });
    }

    // Load saved meals when the page opens
    loadSavedMeals();

    // -------------------------------------------------------------------------
    // 3. Utility
    // -------------------------------------------------------------------------
    function escapeHtml(str) {
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});

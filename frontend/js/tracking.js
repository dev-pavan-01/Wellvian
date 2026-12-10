// ==========================================================================
// WELLVIAN TRACKING.JS — Food Tracking page
// Handles: interactive water glass toggle + persistent food diary with add/delete
// ==========================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

const EMPTY_DIARY = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: []
};

function getUserScope() {
    try {
        const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        return (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
    } catch (e) {
        return "guest";
    }
}

function getTodayDateStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

document.addEventListener("DOMContentLoaded", async () => {
    if (window.wellvianSync?.ready) {
        await window.wellvianSync.ready;
    }

    const userScope = getUserScope();
    const todayStr = getTodayDateStr();
    const waterKey = `wellvian_water_count_${userScope}_${todayStr}`;
    const diaryKey = `wellvian_food_diary_${userScope}_${todayStr}`;

    // -------------------------------------------------------------------------
    // 1. Water Tracker with Per-User LocalStorage Persistence
    // -------------------------------------------------------------------------
    const glassBtns = document.querySelectorAll(".glass-btn");
    const waterLabel = document.getElementById("waterLabel");
    const waterTotalGlasses = document.getElementById("waterTotalGlasses");

    let savedWater = parseInt(localStorage.getItem(waterKey) || "0", 10);
    if (isNaN(savedWater) || savedWater < 0) savedWater = 0;
    if (savedWater > glassBtns.length) savedWater = glassBtns.length;

    function renderWater(count, shouldSync = false) {
        glassBtns.forEach((btn, index) => {
            if (index < count) {
                btn.classList.add("filled");
                btn.setAttribute("aria-pressed", "true");
            } else {
                btn.classList.remove("filled");
                btn.setAttribute("aria-pressed", "false");
            }
        });

        const litres = (count * 0.25).toFixed(2);
        if (waterLabel) {
            waterLabel.textContent = `${count} of ${glassBtns.length} glasses · ${litres} L`;
        }
        if (waterTotalGlasses) {
            waterTotalGlasses.textContent = count;
        }

        localStorage.setItem(waterKey, String(count));
        if (shouldSync) {
            window.wellvianSync?.saveDay(todayStr);
        }
    }

    glassBtns.forEach((btn, index) => {
        btn.addEventListener("click", () => {
            const currentFilled = document.querySelectorAll(".glass-btn.filled").length;
            // If user clicks on the exact last filled glass, decrement by 1
            let nextCount = (index + 1 === currentFilled) ? index : index + 1;
            renderWater(nextCount, true);
        });
    });

    // Initial render
    renderWater(savedWater, false);

    // -------------------------------------------------------------------------
    // 2. Interactive Food Diary (Load, Add, Delete, Calculate Totals)
    // -------------------------------------------------------------------------
    function loadDiaryData() {
        try {
            const raw = localStorage.getItem(diaryKey);
            return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(EMPTY_DIARY));
        } catch {
            return JSON.parse(JSON.stringify(EMPTY_DIARY));
        }
    }

    function saveDiaryData(data) {
        localStorage.setItem(diaryKey, JSON.stringify(data));
        window.wellvianSync?.saveDay(todayStr);
        renderDiary();
    }

    function renderDiary() {
        const diary = loadDiaryData();
        let grandTotalKcal = 0;
        let grandTotalProtein = 0;
        let grandTotalFibre = 0;

        const slots = ["breakfast", "lunch", "dinner", "snacks"];

        slots.forEach(slot => {
            const slotElement = document.querySelector(`.diary-slot[data-slot="${slot}"]`) ||
                findSlotByTitle(slot);

            if (!slotElement) return;

            const itemsList = slotElement.querySelector(".diary-items");
            const kcalHeader = slotElement.querySelector(".diary-slot-kcal");

            const items = diary[slot] || [];
            let slotKcal = 0;

            if (itemsList) {
                itemsList.innerHTML = items.map(item => {
                    const itemKcal = Number(item.kcal) || 0;
                    slotKcal += itemKcal;
                    const itemPro = Number(item.protein) || 0;
                    const itemFibre = Number(item.fibre) || 0;
                    grandTotalProtein += itemPro;
                    grandTotalFibre += itemFibre;
                    const macroTags = [
                        `${itemKcal} kcal`,
                        itemPro ? `${itemPro}g P` : "",
                        itemFibre ? `${itemFibre}g F` : ""
                    ].filter(Boolean).join(" · ");
                    return `
                        <li class="diary-item">
                            <span class="diary-item-name">${escapeHtml(item.name)}</span>
                            <div class="diary-item-right">
                                <span class="diary-item-kcal">${macroTags}</span>
                                <button class="diary-item-delete" type="button" title="Remove" onclick="deleteDiaryItem('${escapeHtml(slot)}', '${escapeHtml(item.id)}')">✕</button>
                            </div>
                        </li>
                    `;
                }).join("");
            }

            if (kcalHeader) {
                kcalHeader.textContent = `${slotKcal} kcal`;
            }

            grandTotalKcal += slotKcal;
        });

        // Update Daily Totals Pill if available
        const totalKcalEl = document.getElementById("dailyTotalCalories");
        if (totalKcalEl) {
            totalKcalEl.innerHTML = `${grandTotalKcal.toLocaleString()} <small>kcal</small>`;
        }
        const totalProteinEl = document.getElementById("dailyTotalProtein");
        if (totalProteinEl) {
            totalProteinEl.textContent = String(grandTotalProtein);
        }
        const totalFibreEl = document.getElementById("dailyTotalFibre");
        if (totalFibreEl) {
            totalFibreEl.textContent = String(grandTotalFibre);
        }

        const burnedEl = document.getElementById("dailyBurnedCalories");
        const netEl = document.getElementById("dailyNetCalories");
        if (burnedEl || netEl) {
            let burned = 0;
            try {
                const d = new Date();
                const key = `wellvian_burn_${userScope}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                const log = JSON.parse(localStorage.getItem(key) || "[]");
                burned = log.reduce((sum, x) => sum + (Number(x.caloriesBurned) || 0), 0);
            } catch (e) {}
            if (burnedEl) burnedEl.textContent = burned.toLocaleString();
            if (netEl) netEl.textContent = Math.max(0, grandTotalKcal - burned).toLocaleString();
        }
    }

    function findSlotByTitle(slotName) {
        const allSlots = document.querySelectorAll(".diary-slot");
        for (const s of allSlots) {
            const title = s.querySelector(".diary-slot-title")?.textContent.toLowerCase() || "";
            if (title.includes(slotName)) {
                s.setAttribute("data-slot", slotName);
                return s;
            }
        }
        return null;
    }

    // Global delete handler
    window.deleteDiaryItem = function(slot, itemId) {
        const diary = loadDiaryData();
        if (diary[slot]) {
            diary[slot] = diary[slot].filter(item => item.id !== itemId);
            saveDiaryData(diary);
        }
    };

    // Attach inline "Add food" form handlers (no browser prompt popups)
    const slots = ["breakfast", "lunch", "dinner", "snacks"];
    slots.forEach(slot => {
        const slotElement = document.querySelector(`.diary-slot[data-slot="${slot}"]`) ||
            findSlotByTitle(slot);

        if (!slotElement) return;

        const addBtn = slotElement.querySelector(".diary-add-btn");
        if (addBtn) {
            addBtn.addEventListener("click", () => {
                // Prevent duplicate inline forms inside the same slot
                if (slotElement.querySelector(".inline-food-form")) {
                    slotElement.querySelector(".inline-food-name")?.focus();
                    return;
                }

                const form = document.createElement("form");
                form.className = "inline-food-form space-y-2 mt-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]";
                form.innerHTML = `
                    <div class="flex gap-2">
                        <input type="text" class="inline-food-name flex-1 min-w-[130px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]" placeholder="Dish name (e.g. 2 Ragi Dosa)" required>
                        <button type="button" class="inline-food-ai px-2.5 py-1.5 rounded-lg bg-[#2a7d6e]/10 border border-[#2a7d6e]/30 text-[#2a7d6e] text-[11px] font-bold hover:bg-[#2a7d6e] hover:text-white transition">Estimate AI</button>
                    </div>
                    <div class="grid grid-cols-5 gap-1.5 text-[10px] text-[var(--text-secondary)]">
                        <label class="block">kcal<input type="number" min="10" max="2500" value="220" class="inline-food-kcal w-full mt-0.5 px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]" required></label>
                        <label class="block">Protein g<input type="number" min="0" max="200" value="8" class="inline-food-protein w-full mt-0.5 px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"></label>
                        <label class="block">Carbs g<input type="number" min="0" max="300" value="30" class="inline-food-carbs w-full mt-0.5 px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"></label>
                        <label class="block">Fats g<input type="number" min="0" max="150" value="6" class="inline-food-fats w-full mt-0.5 px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"></label>
                        <label class="block">Fibre g<input type="number" min="0" max="80" value="5" class="inline-food-fibre w-full mt-0.5 px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"></label>
                    </div>
                    <div class="flex items-center justify-between gap-2 pt-1">
                        <span class="inline-food-status text-[11px] text-[var(--text-secondary)]">Edit manually or click Estimate AI</span>
                        <div class="flex gap-1.5">
                            <button type="button" class="inline-food-cancel px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">Cancel</button>
                            <button type="submit" class="px-3 py-1.5 rounded-lg bg-[#2a7d6e] text-white text-xs font-semibold hover:bg-[#1e5f53]">Add</button>
                        </div>
                    </div>
                `;

                addBtn.style.display = "none";
                slotElement.appendChild(form);
                form.querySelector(".inline-food-name")?.focus();

                const aiBtn = form.querySelector(".inline-food-ai");
                const statusSpan = form.querySelector(".inline-food-status");
                if (aiBtn) {
                    aiBtn.addEventListener("click", async () => {
                        const dish = form.querySelector(".inline-food-name")?.value.trim();
                        if (!dish || dish.length < 2) {
                            if (statusSpan) statusSpan.textContent = "Enter a dish name first.";
                            return;
                        }
                        aiBtn.disabled = true;
                        aiBtn.textContent = "Estimating...";
                        if (statusSpan) statusSpan.textContent = "Calculating macros with AI...";
                        try {
                            const token = localStorage.getItem("wellvian_token");
                            const headers = { "Content-Type": "application/json" };
                            if (token) headers.Authorization = `Bearer ${token}`;
                            const res = await fetch(`${API_BASE_URL}/api/meals/estimate`, {
                                method: "POST",
                                headers,
                                body: JSON.stringify({ food_name: dish })
                            });
                            const est = await res.json();
                            if (res.ok && est.success) {
                                form.querySelector(".inline-food-kcal").value = est.calories;
                                form.querySelector(".inline-food-protein").value = est.protein;
                                form.querySelector(".inline-food-carbs").value = est.carbs;
                                form.querySelector(".inline-food-fats").value = est.fats;
                                form.querySelector(".inline-food-fibre").value = est.fibre;
                                if (statusSpan) statusSpan.textContent = "Estimated! You can adjust any value before adding.";
                            }
                        } catch (e) {
                            if (statusSpan) statusSpan.textContent = "Could not reach AI; edit numbers manually.";
                        } finally {
                            aiBtn.disabled = false;
                            aiBtn.textContent = "Estimate AI";
                        }
                    });
                }

                form.querySelector(".inline-food-cancel")?.addEventListener("click", () => {
                    form.remove();
                    addBtn.style.display = "";
                });

                form.addEventListener("submit", (e) => {
                    e.preventDefault();
                    const foodName = form.querySelector(".inline-food-name")?.value.trim();
                    const calVal = parseInt(form.querySelector(".inline-food-kcal")?.value || "200", 10) || 200;
                    const proVal = parseInt(form.querySelector(".inline-food-protein")?.value || "0", 10) || 0;
                    const carbVal = parseInt(form.querySelector(".inline-food-carbs")?.value || "0", 10) || 0;
                    const fatVal = parseInt(form.querySelector(".inline-food-fats")?.value || "0", 10) || 0;
                    const fibVal = parseInt(form.querySelector(".inline-food-fibre")?.value || "0", 10) || 0;
                    if (!foodName) return;

                    const diary = loadDiaryData();
                    if (!diary[slot]) diary[slot] = [];
                    diary[slot].push({
                        id: "item_" + Date.now(),
                        name: foodName,
                        kcal: calVal,
                        protein: proVal,
                        carbs: carbVal,
                        fats: fatVal,
                        fibre: fibVal
                    });

                    form.remove();
                    addBtn.style.display = "";
                    saveDiaryData(diary);
                });
            });
        }
    });

    renderDiary();

    function capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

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

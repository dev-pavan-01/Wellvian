// ==========================================================================
// WELLVIAN PROGRESS.JS — Live Per-User Progress & Chart.js Analytics
// Reads daily auto-refreshing food diary, fibre, water, and burned calories
// ==========================================================================

document.addEventListener("DOMContentLoaded", async () => {
    if (window.wellvianSync?.ready) {
        await window.wellvianSync.ready;
    }
    const TEAL = "#2a7d6e";
    const TEAL_DARK = "#1e5f53";
    const TEAL_SOFT = "rgba(42, 125, 110, 0.14)";
    const SLATE = "#64748b";
    const AMBER = "#d97706";
    const EMERALD = "#10b981";

    let scope = "guest";
    let settings = {};
    try {
        const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        scope = (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        settings = JSON.parse(localStorage.getItem(`wellvian_settings_${scope}`) || "{}");
    } catch (e) {}

    const dNow = new Date();
    const todayStr = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, "0")}-${String(dNow.getDate()).padStart(2, "0")}`;

    const targetCalories = parseInt(settings.dailyCalories || "2100", 10) || 2100;
    const targetFibre = parseInt(settings.fibreTarget || "28", 10) || 28;
    const targetBurn = 300;

    // 1. Read today's Water (daily scoped)
    const savedWater = parseInt(localStorage.getItem(`wellvian_water_count_${scope}_${todayStr}`) || "0", 10) || 0;
    const progressWaterLabel = document.getElementById("progressWaterLabel");
    const progressWaterFill = document.getElementById("progressWaterFill");
    if (progressWaterLabel) progressWaterLabel.textContent = `${savedWater} of 8 glasses`;
    if (progressWaterFill) {
        const pct = Math.min(100, Math.round((savedWater / 8) * 100));
        progressWaterFill.setAttribute("data-width", `${pct}%`);
    }

    // 2. Read today's Food Diary Calories, Protein, Carbs, Fats & Fibre (daily scoped)
    let todayIntake = 0;
    let todayProtein = 0;
    let todayCarbs = 0;
    let todayFats = 0;
    let todayFibre = 0;
    try {
        const diary = JSON.parse(localStorage.getItem(`wellvian_food_diary_${scope}_${todayStr}`) || "{}");
        ["breakfast", "lunch", "dinner", "snacks"].forEach((slot) => {
            (diary[slot] || []).forEach((item) => {
                const kcal = Number(item.kcal) || 0;
                todayIntake += kcal;
                todayProtein += item.protein !== undefined ? (Number(item.protein) || 0) : Math.round((kcal * 0.20) / 4);
                todayCarbs += item.carbs !== undefined ? (Number(item.carbs) || 0) : Math.round((kcal * 0.52) / 4);
                todayFats += item.fats !== undefined ? (Number(item.fats) || 0) : Math.round((kcal * 0.28) / 9);
                todayFibre += Number(item.fibre) || 0;
            });
        });
    } catch (e) {}

    const progressCalLabel = document.getElementById("progressCalLabel");
    const progressCalFill = document.getElementById("progressCalFill");
    if (progressCalLabel) progressCalLabel.textContent = `${todayIntake.toLocaleString()} / ${targetCalories.toLocaleString()} kcal`;
    if (progressCalFill) {
        const pct = Math.min(100, Math.round((todayIntake / targetCalories) * 100));
        progressCalFill.setAttribute("data-width", `${pct}%`);
    }

    const progressFibreLabel = document.getElementById("progressFibreLabel");
    const progressFibreFill = document.getElementById("progressFibreFill");
    if (progressFibreLabel) progressFibreLabel.textContent = `${todayFibre} / ${targetFibre} g`;
    if (progressFibreFill) {
        const pct = Math.min(100, Math.round((todayFibre / targetFibre) * 100));
        progressFibreFill.setAttribute("data-width", `${pct}%`);
    }

    // 3. Read today's Burned Calories
    let todayBurn = 0;
    try {
        const burnKey = `wellvian_burn_${scope}_${todayStr}`;
        const burnLog = JSON.parse(localStorage.getItem(burnKey) || "[]");
        todayBurn = burnLog.reduce((sum, x) => sum + (Number(x.caloriesBurned) || 0), 0);
    } catch (e) {}

    const progressBurnLabel = document.getElementById("progressBurnLabel");
    const progressBurnFill = document.getElementById("progressBurnFill");
    if (progressBurnLabel) progressBurnLabel.textContent = `${todayBurn.toLocaleString()} / ${targetBurn} kcal`;
    if (progressBurnFill) {
        const pct = Math.min(100, Math.round((todayBurn / targetBurn) * 100));
        progressBurnFill.setAttribute("data-width", `${pct}%`);
    }

    // Animate progress bars
    const pbarFills = document.querySelectorAll(".pbar-fill[data-width]");
    setTimeout(() => {
        pbarFills.forEach((bar) => {
            bar.style.width = bar.getAttribute("data-width");
        });
    }, 120);

    // 3b. Compute & Render Earned Health Milestones (last 30 days)
    const streak = window.wellvianSync?.computeStreak ? window.wellvianSync.computeStreak(todayStr) : 0;
    let totalWorkouts30d = 0;
    let curHydrationRun = 0;
    let maxHydrationRun = 0;
    for (let offset = 29; offset >= 0; offset--) {
        const dt = new Date(dNow);
        dt.setDate(dNow.getDate() - offset);
        const dStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        try {
            const bLog = JSON.parse(localStorage.getItem(`wellvian_burn_${scope}_${dStr}`) || "[]");
            if (Array.isArray(bLog)) totalWorkouts30d += bLog.length;
        } catch (e) {}
        const wCount = parseInt(localStorage.getItem(`wellvian_water_count_${scope}_${dStr}`) || "0", 10) || 0;
        if (wCount >= 8) {
            curHydrationRun += 1;
            if (curHydrationRun > maxHydrationRun) maxHydrationRun = curHydrationRun;
        } else {
            curHydrationRun = 0;
        }
    }

    let profileCompleted = false;
    try {
        const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        profileCompleted = Boolean(u.profile_completed);
    } catch (e) {}

    function setBadge(id, unlocked, lockedText) {
        const el = document.getElementById(id);
        if (!el) return;
        if (unlocked) {
            el.textContent = "✓ Unlocked";
            el.className = "mt-2 inline-block text-[10px] font-bold text-[#2a7d6e] bg-emerald-500/10 px-2 py-0.5 rounded-full";
        } else {
            el.textContent = `🔒 ${lockedText}`;
            el.className = "mt-2 inline-block text-[10px] font-bold text-[var(--text-secondary)] bg-[var(--bg-elevated)] px-2 py-0.5 rounded-full";
        }
    }

    setBadge("badgeStreakStatus", streak >= 7, `${Math.min(streak, 7)}/7 days`);
    setBadge("badgeWorkoutsStatus", totalWorkouts30d >= 15, `${Math.min(totalWorkouts30d, 15)}/15 workouts`);
    setBadge("badgeHydrationStatus", maxHydrationRun >= 5, `${Math.min(maxHydrationRun, 5)}/5 days`);
    setBadge("badgeAccountStatus", profileCompleted, "Profile incomplete");

    // 4. Render Chart.js Charts
    if (typeof Chart === "undefined") return;

    const days = [];
    const weeklyIntake = [];
    const weeklyBurn = [];
    for (let offset = 6; offset >= 0; offset--) {
        const dt = new Date(dNow);
        dt.setDate(dNow.getDate() - offset);
        const dStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        days.push(dt.toLocaleDateString("en-IN", { month: "short", day: "numeric" }));

        let dayIn = 0;
        try {
            const dObj = JSON.parse(localStorage.getItem(`wellvian_food_diary_${scope}_${dStr}`) || "{}");
            ["breakfast", "lunch", "dinner", "snacks"].forEach((slot) => {
                (dObj[slot] || []).forEach((item) => {
                    dayIn += Number(item.kcal) || 0;
                });
            });
        } catch (e) {}
        weeklyIntake.push(dayIn);

        let dayBurn = 0;
        try {
            const bArr = JSON.parse(localStorage.getItem(`wellvian_burn_${scope}_${dStr}`) || "[]");
            if (Array.isArray(bArr)) {
                dayBurn = bArr.reduce((sum, x) => sum + (Number(x.caloriesBurned) || 0), 0);
            }
        } catch (e) {}
        weeklyBurn.push(dayBurn);
    }

    const hasData = todayIntake > 0 || todayProtein > 0 || todayFibre > 0;

    // Macro & Fibre Doughnut Chart
    const macroCtx = document.getElementById("macroChart");
    if (macroCtx) {
        new Chart(macroCtx, {
            type: "doughnut",
            data: {
                labels: ["Protein (g)", "Carbs (g)", "Healthy Fats (g)", "Fibre (g)"],
                datasets: [{
                    data: hasData ? [todayProtein, todayCarbs, todayFats, todayFibre] : [1, 1, 1, 1],
                    backgroundColor: hasData ? [TEAL, AMBER, SLATE, EMERALD] : ["#e2e8f0", "#cbd5e1", "#94a3b8", "#a7f3d0"],
                    borderWidth: 2,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: "64%",
                plugins: {
                    legend: { position: "bottom", labels: { padding: 14, font: { size: 11, family: "Inter, sans-serif" } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => hasData ? ` ${ctx.label}: ${ctx.raw}g` : " Log or eat a meal to see macros & fibre"
                        }
                    }
                }
            }
        });
    }

    // Line Chart — Calories Burned (Mon - Sun)
    const proteinCtx = document.getElementById("proteinChart");
    if (proteinCtx) {
        new Chart(proteinCtx, {
            type: "line",
            data: {
                labels: days,
                datasets: [{
                    label: "Calories Burned (kcal)",
                    data: weeklyBurn,
                    borderColor: TEAL,
                    backgroundColor: TEAL_SOFT,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointBackgroundColor: TEAL_DARK
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, suggestedMax: 350, grid: { color: "rgba(148,163,184,0.15)" } },
                    x: { grid: { display: false } }
                }
            }
        });
    }

    // Bar Chart — Weekly Calorie Intake (Mon - Sun)
    const calorieCtx = document.getElementById("calorieChart");
    if (calorieCtx) {
        new Chart(calorieCtx, {
            type: "bar",
            data: {
                labels: days,
                datasets: [{
                    label: "Calories Intake (kcal)",
                    data: weeklyIntake,
                    backgroundColor: TEAL,
                    borderRadius: 8,
                    maxBarThickness: 42
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, suggestedMax: targetCalories, grid: { color: "rgba(148,163,184,0.15)" } },
                    x: { grid: { display: false } }
                }
            }
        });
    }
});

// ==========================================================================
// WELLVIAN WORKOUTS.JS — 50-Exercise Catalog, Animated Form Demos,
// Guided Countdown Player, MET Calorie Burn Tracking & Groq AI Routines
// ==========================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

document.addEventListener("DOMContentLoaded", async () => {
    if (window.wellvianSync?.ready) {
        await window.wellvianSync.ready;
    }
    if (window.lucide) lucide.createIcons();

    const exercises = window.WELLVIAN_EXERCISES || [];
    const catalogGrid = document.getElementById("exerciseCatalogGrid");
    const searchInput = document.getElementById("exerciseSearch");
    const filterPills = document.querySelectorAll(".filter-pill");

    // Burn tracker UI
    const burnTotalKcalEl = document.getElementById("burnTotalKcal");
    const burnTotalCountEl = document.getElementById("burnTotalCount");
    const burnTotalMinsEl = document.getElementById("burnTotalMins");
    const burnUserWeightEl = document.getElementById("burnUserWeight");
    const burnLogListEl = document.getElementById("burnLogList");
    const clearBurnLogBtn = document.getElementById("clearBurnLogBtn");

    // Player UI
    const playerBox = document.getElementById("workoutPlayer");
    const playerPoseName = document.getElementById("playerPoseName");
    const playerPoseCues = document.getElementById("playerPoseCues");
    const playerStepCounter = document.getElementById("playerStepCounter");
    const playerTimerDisplay = document.getElementById("playerTimerDisplay");
    const playerEstBurn = document.getElementById("playerEstBurn");
    const playerGifImg = document.getElementById("playerGifImg");
    const playerYogaAnim = document.getElementById("playerYogaAnim");
    const playerBreathCue = document.getElementById("playerBreathCue");
    const playerFrameLabel = document.getElementById("playerFrameLabel");
    const playPauseBtn = document.getElementById("playerPlayPauseBtn");
    const resetBtn = document.getElementById("playerResetBtn");
    const completeBurnBtn = document.getElementById("playerCompleteBurnBtn");
    const nextBtn = document.getElementById("playerNextBtn");
    const closeBtn = document.getElementById("playerCloseBtn");

    // AI Generator UI
    const aiForm = document.getElementById("workoutAiForm");
    const workoutResult = document.getElementById("workoutResult");
    const submitBtn = document.getElementById("generateWorkoutBtn");

    // Pre-select workout goal from user's Sign-Up / Settings profile
    try {
        const user = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        const scope = (user.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        const settings = JSON.parse(localStorage.getItem(`wellvian_settings_${scope}`) || "{}");
        const userGoal = settings.dailyGoal || user.goal || "balanced";
        const workoutGoalSelect = document.getElementById("workoutGoal");
        const goalMap = {
            weight_loss: "weight_loss",
            muscle_gain: "strength",
            energy: "energy",
            balanced: "flexibility"
        };
        if (workoutGoalSelect && goalMap[userGoal]) {
            workoutGoalSelect.value = goalMap[userGoal];
        }
    } catch (e) {}

    let activeFilter = "all";
    let searchQuery = "";

    // Player state
    let currentQueue = [];
    let currentIndex = 0;
    let timerSeconds = 45;
    let initialSeconds = 45;
    let timerInterval = null;
    let demoInterval = null;
    let demoFrameIdx = 0;
    let isRunning = false;

    // ----------------------------------------------------------------------
    // 1. Burn Tracker Summary & Log Rendering
    // ----------------------------------------------------------------------
    function refreshBurnUI() {
        const weightKg = window.getUserWeightKg ? window.getUserWeightKg() : 65;
        const summary = window.getDailyBurnSummary ? window.getDailyBurnSummary() : { totalCalories: 0, count: 0, totalMinutes: 0, log: [] };

        if (burnTotalKcalEl) burnTotalKcalEl.textContent = summary.totalCalories;
        if (burnTotalCountEl) burnTotalCountEl.textContent = summary.count;
        if (burnTotalMinsEl) burnTotalMinsEl.textContent = summary.totalMinutes;
        if (burnUserWeightEl) burnUserWeightEl.textContent = weightKg;

        if (!burnLogListEl) return;
        if (summary.log.length === 0) {
            burnLogListEl.innerHTML = `<p class="text-sm text-[var(--text-secondary)]">No exercises logged yet today. Start any workout or yoga pose above to track burned calories.</p>`;
            return;
        }

        burnLogListEl.innerHTML = summary.log.map((item) => `
            <div class="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <div>
                    <p class="font-semibold text-[var(--text-primary)] text-sm">${escapeHtml(item.name)}</p>
                    <p class="text-xs text-[var(--text-secondary)]">${escapeHtml(item.category === "yoga" ? "Yoga & Breath" : "Functional Workout")} · ${Math.round(item.durationSeconds)}s · ${escapeHtml(item.timestamp)}</p>
                </div>
                <span class="px-3 py-1 rounded-full bg-[#2a7d6e] text-white text-xs font-bold">+${item.caloriesBurned} kcal burned</span>
            </div>
        `).join("");
    }

    if (clearBurnLogBtn) {
        clearBurnLogBtn.addEventListener("click", () => {
            if (window.getTodayBurnKey) {
                localStorage.removeItem(window.getTodayBurnKey());
                const d = new Date();
                const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                window.wellvianSync?.saveDay(todayStr);
                refreshBurnUI();
            }
        });
    }

    // ----------------------------------------------------------------------
    // 2. Render 50-Exercise Catalog with Dual-Frame Animated Previews
    // ----------------------------------------------------------------------
    let cardAnimInterval = null;

    function renderCatalog() {
        if (!catalogGrid) return;

        const filtered = exercises.filter((ex) => {
            const matchesFilter =
                activeFilter === "all" ||
                ex.category === activeFilter ||
                ex.tag === activeFilter;
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                ex.name.toLowerCase().includes(q) ||
                ex.focus.toLowerCase().includes(q) ||
                ex.tag.toLowerCase().includes(q);
            return matchesFilter && matchesSearch;
        });

        if (filtered.length === 0) {
            catalogGrid.innerHTML = `<p class="col-span-full text-sm text-[var(--text-secondary)] py-6">No exercises match "${escapeHtml(searchQuery)}".</p>`;
            return;
        }

        const weightKg = window.getUserWeightKg ? window.getUserWeightKg() : 65;

        catalogGrid.innerHTML = filtered.map((ex) => {
            const estKcal = window.calculateBurnedCalories(ex.met, ex.defaultSeconds, weightKg);
            const durLabel = ex.defaultSeconds >= 60 ? `${Math.round(ex.defaultSeconds / 60)} min` : `${ex.defaultSeconds}s`;

            const mediaHtml = `<div class="h-44 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] relative mb-4 overflow-hidden">
                        <img src="../assets/gifs/${escapeHtml(ex.id)}.gif" alt="${escapeHtml(ex.name)} form animation" class="w-full h-full object-cover" loading="lazy">
                        <span class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/65 text-white text-[10px] font-bold">MET ${ex.met}</span>
                   </div>`;

            return `
                <article class="workout-card">
                    <div>
                        ${mediaHtml}
                        <div class="flex items-center justify-between gap-2 mb-2">
                            <span class="workout-tag mb-0">${escapeHtml(ex.tag)}</span>
                            <span class="text-xs font-bold text-[#2a7d6e]">~${estKcal} kcal / ${durLabel}</span>
                        </div>
                        <h3 class="text-base font-bold text-[var(--text-primary)] mb-1">${escapeHtml(ex.name)}</h3>
                        <p class="text-xs text-[var(--text-secondary)] mb-3">${escapeHtml(ex.focus)} · ${escapeHtml(ex.difficulty)} (MET ${ex.met})</p>
                        <p class="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">${escapeHtml(ex.cues)}</p>
                    </div>
                    <div class="flex items-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
                        <button type="button" class="flex-1 px-3 py-2 rounded-xl bg-[#2a7d6e] hover:bg-[#1e5f53] text-white text-xs font-semibold transition" onclick="window.startLibraryExercise('${ex.id}')">
                            Guided Timer
                        </button>
                        <button type="button" class="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[#2a7d6e] text-[var(--text-primary)] text-xs font-semibold transition" onclick="window.quickLogExercise('${ex.id}')">
                            + Log Burn
                        </button>
                    </div>
                </article>
            `;
        }).join("");

        if (window.lucide) lucide.createIcons();

        // Smoothly toggle frame0 <-> frame1 across visible workout cards like a GIF loop
        if (cardAnimInterval) clearInterval(cardAnimInterval);
        let toggle = false;
        cardAnimInterval = setInterval(() => {
            toggle = !toggle;
            document.querySelectorAll(".animated-workout-img").forEach((img) => {
                const nextSrc = toggle ? img.getAttribute("data-frame1") : img.getAttribute("data-frame0");
                if (nextSrc) img.src = nextSrc;
            });
        }, 900);
    }

    filterPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            activeFilter = pill.getAttribute("data-filter") || "all";
            filterPills.forEach((p) => {
                const isSel = p === pill;
                p.className = isSel
                    ? "filter-pill px-4 py-2 rounded-full text-xs font-semibold transition bg-[#2a7d6e] text-white"
                    : "filter-pill px-4 py-2 rounded-full text-xs font-semibold transition bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]";
            });
            renderCatalog();
        });
    });

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            searchQuery = searchInput.value || "";
            renderCatalog();
        });
    }

    // ----------------------------------------------------------------------
    // 3. Guided Timer & Animated Demo Player
    // ----------------------------------------------------------------------
    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function loadPlayerStep(idx) {
        if (!currentQueue[idx]) return;
        currentIndex = idx;
        const item = currentQueue[idx];

        clearInterval(timerInterval);
        clearInterval(demoInterval);
        isRunning = false;

        initialSeconds = item.defaultSeconds || 45;
        timerSeconds = initialSeconds;

        if (playerPoseName) playerPoseName.textContent = item.name;
        if (playerPoseCues) playerPoseCues.textContent = item.cues || "Maintain smooth breathing.";
        if (playerStepCounter) playerStepCounter.textContent = `Exercise ${idx + 1} of ${currentQueue.length}`;
        if (playerTimerDisplay) playerTimerDisplay.textContent = formatTime(timerSeconds);
        if (playPauseBtn) playPauseBtn.textContent = "Start";

        const weightKg = window.getUserWeightKg ? window.getUserWeightKg() : 65;
        if (playerEstBurn) {
            playerEstBurn.textContent = window.calculateBurnedCalories(item.met || 4.0, initialSeconds, weightKg);
        }

        // Real Exercise GIF for all 50 exercises (w01-w30 & y01-y20)
        const hasGif = item.id && /^(w|y)\d+$/.test(item.id);
        if (hasGif && playerGifImg && playerYogaAnim) {
            playerYogaAnim.classList.add("hidden");
            playerYogaAnim.classList.remove("flex");
            playerGifImg.classList.remove("hidden");
            playerGifImg.src = `../assets/gifs/${item.id}.gif`;
            if (playerFrameLabel) {
                playerFrameLabel.textContent = item.category === "yoga" ? "3D Breath & Posture GIF" : "3D Muscle Anatomy GIF";
            }
        } else if (playerGifImg && playerYogaAnim) {
            playerGifImg.classList.add("hidden");
            const svgHtml = window.renderMuscleAnatomySVG ? window.renderMuscleAnatomySVG(item) : "";
            playerYogaAnim.classList.remove("hidden");
            playerYogaAnim.classList.add("flex");
            playerYogaAnim.innerHTML = `
                ${svgHtml}
                <span id="playerBreathCue" class="text-[11px] font-bold text-[#2a7d6e] uppercase tracking-wider mt-1">${escapeHtml(item.breath || item.focus || "Controlled Form")}</span>
            `;
            if (playerFrameLabel) {
                playerFrameLabel.textContent = item.category === "yoga" ? "Breath & Alignment" : "Active Muscle Target";
            }
        }
    }

    function startPlayerQueue(queue) {
        currentQueue = queue;
        if (playerBox) {
            playerBox.style.display = "block";
            playerBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        loadPlayerStep(0);
    }

    window.startLibraryExercise = function (exerciseId) {
        const ex = exercises.find((x) => x.id === exerciseId);
        if (ex) startPlayerQueue([ex]);
    };

    window.quickLogExercise = function (exerciseId) {
        const ex = exercises.find((x) => x.id === exerciseId);
        if (!ex || !window.logBurnedExercise) return;
        window.logBurnedExercise(ex, ex.defaultSeconds);
        refreshBurnUI();
    };

    if (playPauseBtn) {
        playPauseBtn.addEventListener("click", () => {
            if (isRunning) {
                clearInterval(timerInterval);
                isRunning = false;
                playPauseBtn.textContent = "Resume";
            } else {
                isRunning = true;
                playPauseBtn.textContent = "Pause";
                timerInterval = setInterval(() => {
                    if (timerSeconds > 0) {
                        timerSeconds--;
                        if (playerTimerDisplay) playerTimerDisplay.textContent = formatTime(timerSeconds);
                    } else {
                        clearInterval(timerInterval);
                        isRunning = false;
                        if (playerTimerDisplay) playerTimerDisplay.textContent = "DONE";
                        if (playPauseBtn) playPauseBtn.textContent = "Completed";
                        const item = currentQueue[currentIndex];
                        if (item && window.logBurnedExercise) {
                            window.logBurnedExercise(item, initialSeconds);
                            refreshBurnUI();
                        }
                    }
                }, 1000);
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener("click", () => loadPlayerStep(currentIndex));
    }

    if (completeBurnBtn) {
        completeBurnBtn.addEventListener("click", () => {
            const item = currentQueue[currentIndex];
            if (!item || !window.logBurnedExercise) return;
            const elapsed = Math.max(15, initialSeconds - timerSeconds);
            window.logBurnedExercise(item, elapsed > 15 ? elapsed : initialSeconds);
            refreshBurnUI();
            if (currentIndex < currentQueue.length - 1) {
                loadPlayerStep(currentIndex + 1);
            } else {
                clearInterval(timerInterval);
                isRunning = false;
                if (playerTimerDisplay) playerTimerDisplay.textContent = "LOGGED";
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            if (currentIndex < currentQueue.length - 1) {
                loadPlayerStep(currentIndex + 1);
            }
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            clearInterval(timerInterval);
            clearInterval(demoInterval);
            isRunning = false;
            if (playerBox) playerBox.style.display = "none";
        });
    }

    // ----------------------------------------------------------------------
    // 4. Groq AI Routine Generator
    // ----------------------------------------------------------------------
    if (aiForm) {
        aiForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const goal = document.getElementById("workoutGoal")?.value || "stress_relief";
            const timeMinutes = Number(document.getElementById("workoutDuration")?.value || 15);

            if (workoutResult) {
                workoutResult.style.display = "block";
                workoutResult.innerHTML = `<p class="text-sm text-[var(--text-secondary)] py-2">Crafting an authentic ${timeMinutes}-minute routine with Groq AI...</p>`;
            }
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Generating...";
            }

            try {
                const token = localStorage.getItem("wellvian_token");
                const headers = { "Content-Type": "application/json" };
                if (token) headers.Authorization = `Bearer ${token}`;
                const res = await fetch(`${API_BASE_URL}/api/workouts/recommend`, {
                    method: "POST",
                    headers,
                    body: JSON.stringify({ goal, time_minutes: timeMinutes })
                });
                if (!res.ok) throw new Error(`Server error ${res.status}`);
                const data = await res.json();
                renderAiRoutine(data);
            } catch (err) {
                console.warn("Workout API error, using local fallback:", err);
                const fallbackQueue = exercises.filter((x) => x.category === "yoga").slice(0, 4);
                renderAiRoutine({
                    title: `${timeMinutes}-Minute Balanced Movement Flow`,
                    focus: "Mobility, Core & Breath",
                    type: "Local Smart Engine",
                    duration: `${timeMinutes} mins`,
                    calories: `~${timeMinutes * 5} kcal`,
                    exercises: fallbackQueue.map((x) => ({
                        name: x.name,
                        duration: `${x.defaultSeconds}s`,
                        cues: x.cues
                    })),
                    routine_tip: "Breathe steadily through your nose throughout the sequence."
                });
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<span>Generate Routine</span><i data-lucide="arrow-right" class="w-4 h-4"></i>`;
                    if (window.lucide) lucide.createIcons();
                }
            }
        });
    }

    function renderAiRoutine(data) {
        if (!workoutResult) return;
        const steps = (data.exercises || []).map((ex, i) => `
            <div class="exercise-step">
                <div class="exercise-num">${i + 1}</div>
                <div class="exercise-body">
                    <div class="exercise-top">
                        <strong>${escapeHtml(ex.name)}</strong>
                        <span class="exercise-duration">${escapeHtml(ex.duration)}</span>
                    </div>
                    <p class="exercise-cues">${escapeHtml(ex.cues)}</p>
                </div>
            </div>
        `).join("");

        workoutResult.innerHTML = `
            <div class="routine-result-card">
                <div class="routine-header">
                    <div>
                        <h3>${escapeHtml(data.title || "Custom Routine")}</h3>
                        <p class="routine-subtitle">${escapeHtml(data.focus || "Full Body")} · ${escapeHtml(data.type || "Flow")}</p>
                    </div>
                    <div class="routine-stats">
                        <span>${escapeHtml(data.duration || "15 mins")}</span>
                        <span>${escapeHtml(data.calories || "~90 kcal")}</span>
                    </div>
                </div>
                <div class="routine-exercises-list">${steps}</div>
                ${data.routine_tip ? `<div class="routine-tip"><strong>Tip:</strong> ${escapeHtml(data.routine_tip)}</div>` : ""}
                <div class="mt-4">
                    <button id="startAiRoutineBtn" type="button" class="btn-primary">Start Guided Player</button>
                </div>
            </div>
        `;

        const startAiBtn = document.getElementById("startAiRoutineBtn");
        if (startAiBtn) {
            startAiBtn.addEventListener("click", () => {
                const queue = (data.exercises || []).map((ex, idx) => ({
                    id: `ai_${idx}`,
                    name: ex.name,
                    category: "yoga",
                    met: 3.5,
                    defaultSeconds: 60,
                    cues: ex.cues,
                    breath: "Inhale 4s · Exhale 4s"
                }));
                if (queue.length > 0) startPlayerQueue(queue);
            });
        }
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

    // Initial render
    refreshBurnUI();
    renderCatalog();
});

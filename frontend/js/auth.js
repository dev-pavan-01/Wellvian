// ==========================================================================
// WELLVIAN AUTHENTICATION SCRIPT (LOGIN & REGISTER)
// Handles: Auto-resume, Session timeout message, Login, Sign-Up -> Onboarding
// ==========================================================================

const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

document.addEventListener("DOMContentLoaded", () => {
    if (localStorage.getItem("wellvian_theme") === "dark") {
        document.documentElement.classList.add("dark");
    }

    // ----------------------------------------------------------------------
    // 0. Auto-Resume Active Session or Show Session Expired Notice
    // ----------------------------------------------------------------------
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("reason") === "session_expired") {
        const note = document.querySelector('[role="status"]');
        if (note) {
            note.textContent = "Your session expired due to inactivity. Please sign in again.";
            note.style.color = "#B91C1C";
        }
    } else {
        const existingToken = localStorage.getItem("wellvian_token");
        const existingUserRaw = localStorage.getItem("wellvian_user");
        const lastActive = parseInt(localStorage.getItem("wellvian_last_active") || "0", 10);
        const expired = lastActive > 0 && (Date.now() - lastActive > SESSION_TIMEOUT_MS);

        if (existingToken && existingUserRaw && !expired) {
            try {
                const existingUser = JSON.parse(existingUserRaw);
                if (existingUser && existingUser.email && existingUser.email !== "guest@wellvian.com") {
                    localStorage.setItem("wellvian_last_active", String(Date.now()));
                    window.location.replace(existingUser.profile_completed === false ? "onboarding.html" : "dashboard.html");
                    return;
                }
            } catch (e) {}
        } else if (expired) {
            localStorage.removeItem("wellvian_token");
            localStorage.removeItem("wellvian_user");
            localStorage.removeItem("wellvian_last_active");
        }
    }

    // ----------------------------------------------------------------------
    // 1. Password Visibility Toggle
    // ----------------------------------------------------------------------
    const passwordToggles = document.querySelectorAll(".password-toggle");
    passwordToggles.forEach((button) => {
        button.addEventListener("click", () => {
            const passwordWrap = button.closest(".relative") || button.closest(".password-wrap");
            const passwordInput = passwordWrap?.querySelector("input");
            const eyeOpen = button.querySelector(".eye-open");
            const eyeClosed = button.querySelector(".eye-closed");
            if (!passwordInput) return;

            const isPassword = passwordInput.getAttribute("type") === "password";
            passwordInput.setAttribute("type", isPassword ? "text" : "password");
            button.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
            button.setAttribute("aria-pressed", String(isPassword));
            if (eyeOpen && eyeClosed) {
                eyeOpen.style.display = isPassword ? "none" : "block";
                eyeClosed.style.display = isPassword ? "block" : "none";
            }
            passwordInput.focus();
        });
    });

    // ----------------------------------------------------------------------
    // 2. Authentication Form Submission
    // ----------------------------------------------------------------------
    const authForms = document.querySelectorAll(".auth-card form");
    authForms.forEach((form) => {
        form.addEventListener("submit", async (event) => {
            event.preventDefault();

            const statusNote = form.querySelector('[role="status"]');
            const submitBtn = form.querySelector("button[type='submit']");
            const isRegister = form.querySelector("#name") !== null;

            const email = form.querySelector("#email")?.value.trim() || "";
            const password = form.querySelector("#password")?.value || "";
            const name = form.querySelector("#name")?.value.trim() || "";

            if (!email || !password || (isRegister && !name)) {
                if (statusNote) {
                    statusNote.textContent = "Please fill in all required fields.";
                    statusNote.style.color = "#B91C1C";
                }
                return;
            }

            if (isRegister && password.length < 8) {
                if (statusNote) {
                    statusNote.textContent = "Password must be at least 8 characters.";
                    statusNote.style.color = "#B91C1C";
                }
                return;
            }

            if (statusNote) {
                statusNote.textContent = isRegister ? "Creating your account..." : "Verifying credentials...";
                statusNote.style.color = "#2a7d6e";
            }
            if (submitBtn) submitBtn.disabled = true;

            const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
            const payload = isRegister ? { name, email, password } : { email, password };

            try {
                const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                const data = await response.json();

                if (!response.ok) {
                    if (response.status === 429) {
                        throw new Error("Too many attempts. Please wait a minute and try again.");
                    }
                    const detail = data?.detail;
                    const msg = typeof detail === "string"
                        ? detail
                        : Array.isArray(detail)
                            ? (detail[0]?.msg || "Authentication failed")
                            : (detail?.msg || "Authentication failed");
                    throw new Error(msg);
                }

                if (data.token && data.user?.role === "admin") {
                    localStorage.setItem("wellvian_admin_token", data.token);
                    if (statusNote) {
                        statusNote.textContent = "Admin authenticated! Redirecting...";
                        statusNote.style.color = "#2a7d6e";
                    }
                    setTimeout(() => { window.location.href = "admin.html"; }, 500);
                    return;
                }

                if (data.token && data.user) {
                    localStorage.setItem("wellvian_token", data.token);
                    localStorage.setItem("wellvian_user", JSON.stringify(data.user));
                    localStorage.setItem("wellvian_last_active", String(Date.now()));

                    // Sync profile fields into per-user settings on login
                    if (!isRegister && data.user.profile_completed) {
                        const scope = (data.user.email || "").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
                        localStorage.setItem(`wellvian_settings_${scope}`, JSON.stringify({
                            profileName: data.user.name || "",
                            profileEmail: data.user.email || "",
                            profileDob: data.user.dob || "",
                            profileAge: data.user.age ? String(data.user.age) : "",
                            profileSex: data.user.sex || "male",
                            height: data.user.height_cm ? String(data.user.height_cm) : "170",
                            weight: data.user.current_weight_kg ? String(data.user.current_weight_kg) : "65",
                            targetWeight: data.user.target_weight_kg ? String(data.user.target_weight_kg) : "65",
                            dailyGoal: data.user.goal || "balanced",
                            foodPref: data.user.diet || "vegetarian",
                            activityLevel: data.user.activity_level ? String(data.user.activity_level) : "1.375",
                            dailyCalories: data.user.daily_calories ? String(data.user.daily_calories) : "2000",
                            proteinTarget: data.user.protein_target ? String(data.user.protein_target) : "80",
                            carbsTarget: data.user.carbs_target ? String(data.user.carbs_target) : "220",
                            fatsTarget: data.user.fats_target ? String(data.user.fats_target) : "60"
                        }));
                    }
                }

                if (statusNote) {
                    statusNote.textContent = isRegister
                        ? "Account created! Redirecting to complete your health profile..."
                        : "Signed in! Redirecting to your dashboard...";
                    statusNote.style.color = "#2a7d6e";
                }

                const nextUrl = (isRegister || data.user?.profile_completed === false)
                    ? "onboarding.html"
                    : "dashboard.html";

                setTimeout(() => { window.location.href = nextUrl; }, 700);
            } catch (err) {
                if (statusNote) {
                    statusNote.textContent = err instanceof TypeError
                        ? "Cannot connect to backend server. Make sure backend/run.py is running."
                        : (err.message || "Authentication failed.");
                    statusNote.style.color = "#B91C1C";
                }
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    });

});

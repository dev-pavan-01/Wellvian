// ==========================================================================
// WELLVIAN ADMIN.JS — Protected Admin Monitoring Panel
// Uses separate admin token (wellvian_admin_token) & role="admin" endpoints
// ==========================================================================

const API_BASE_URL = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", () => {
    const loginView = document.getElementById("adminLoginView");
    const dashboardView = document.getElementById("adminDashboardView");
    const loginForm = document.getElementById("adminLoginForm");
    const loginStatus = document.getElementById("adminLoginStatus");
    const refreshBtn = document.getElementById("adminRefreshBtn");
    const logoutBtn = document.getElementById("adminLogoutBtn");

    function getAdminToken() {
        return localStorage.getItem("wellvian_admin_token");
    }

    function showLogin() {
        if (loginView) loginView.classList.remove("hidden");
        if (dashboardView) dashboardView.classList.add("hidden");
    }

    function showDashboard() {
        if (loginView) loginView.classList.add("hidden");
        if (dashboardView) dashboardView.classList.remove("hidden");
        loadOverview();
    }

    if (getAdminToken()) {
        showDashboard();
    } else {
        showLogin();
    }

    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("adminEmail")?.value.trim() || "";
            const password = document.getElementById("adminPassword")?.value || "";
            if (!email || !password) {
                if (loginStatus) {
                    loginStatus.textContent = "Enter admin email and password.";
                    loginStatus.style.color = "#B91C1C";
                }
                return;
            }
            if (loginStatus) {
                loginStatus.textContent = "Verifying admin credentials...";
                loginStatus.style.color = "#2a7d6e";
            }

            try {
                const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail || "Invalid admin credentials");

                localStorage.setItem("wellvian_admin_token", data.token);
                const emailLabel = document.getElementById("adminSessionEmail");
                if (emailLabel && data.admin?.email) emailLabel.textContent = data.admin.email;
                showDashboard();
            } catch (err) {
                if (loginStatus) {
                    loginStatus.textContent = err.message || "Admin login failed.";
                    loginStatus.style.color = "#B91C1C";
                }
            }
        });
    }

    async function loadOverview() {
        const token = getAdminToken();
        if (!token) { showLogin(); return; }

        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/overview`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.status === 401 || res.status === 403) {
                localStorage.removeItem("wellvian_admin_token");
                showLogin();
                return;
            }
            const data = await res.json();

            document.getElementById("kpiUsers").textContent = data.counts?.users ?? 0;
            document.getElementById("kpiSavedMeals").textContent = data.counts?.saved_meals ?? 0;
            document.getElementById("kpiQueries").textContent = data.counts?.meal_queries ?? 0;
            const dbOk = Boolean(data.db_health?.connected);
            const dbEl = document.getElementById("kpiDbStatus");
            if (dbEl) {
                dbEl.textContent = dbOk ? "Connected" : "Offline";
                dbEl.style.color = dbOk ? "#2a7d6e" : "#B91C1C";
            }

            renderUsers(data.users || []);
            renderQueries(data.meal_queries || []);
            renderSavedMeals(data.saved_meals || []);
        } catch (err) {
            console.error("Failed to load admin overview:", err);
        }
    }

    function renderUsers(users) {
        const tbody = document.getElementById("adminUsersTable");
        if (!tbody) return;
        if (users.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="py-4 text-[var(--slate)]">No registered users yet.</td></tr>`;
            return;
        }
        tbody.innerHTML = users.map((u) => {
            const w = u.current_weight_kg ? `${u.current_weight_kg}kg` : "—";
            const tw = u.target_weight_kg ? `${u.target_weight_kg}kg` : "—";
            const cal = u.daily_calories ? `${u.daily_calories} kcal · ${u.protein_target || "—"}g` : "Pending onboarding";
            return `
                <tr>
                    <td class="py-3 pr-4 font-semibold">${escapeHtml(u.name || "—")}</td>
                    <td class="py-3 pr-4 text-[var(--slate)]">${escapeHtml(u.email)}</td>
                    <td class="py-3 pr-4"><span class="px-2 py-0.5 rounded-full bg-[#2a7d6e]/10 text-[#2a7d6e] font-semibold">${escapeHtml(u.goal || "—")}</span></td>
                    <td class="py-3 pr-4">${w} &rarr; ${tw}</td>
                    <td class="py-3 pr-4">${cal}</td>
                    <td class="py-3 text-right">
                        <button type="button" class="px-2.5 py-1 rounded-lg border border-red-300 text-red-600 hover:bg-red-600 hover:text-white transition text-[11px] font-semibold" onclick="window.adminDeleteUser('${escapeHtml(u.email)}', this)">Delete</button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function renderQueries(queries) {
        const el = document.getElementById("adminQueriesList");
        if (!el) return;
        if (queries.length === 0) {
            el.innerHTML = `<p class="text-[var(--slate)]">No AI meal queries recorded yet.</p>`;
            return;
        }
        el.innerHTML = queries.slice(0, 10).map((q) => `
            <div class="p-3 rounded-xl bg-[var(--bg-base)] border border-[var(--steel)]">
                <p class="font-semibold">${escapeHtml(q.ingredients || "—")}</p>
                <p class="text-[var(--slate)] mt-0.5">Goal: ${escapeHtml(q.goal || "—")} · Diet: ${escapeHtml(q.diet || "—")} · Source: ${escapeHtml(q.source || "—")}</p>
            </div>
        `).join("");
    }

    function renderSavedMeals(meals) {
        const el = document.getElementById("adminSavedMealsList");
        if (!el) return;
        if (meals.length === 0) {
            el.innerHTML = `<p class="text-[var(--slate)]">No saved meals yet.</p>`;
            return;
        }
        el.innerHTML = meals.slice(0, 10).map((m) => `
            <div class="p-3 rounded-xl bg-[var(--bg-base)] border border-[var(--steel)] flex items-center justify-between gap-2">
                <div>
                    <p class="font-semibold">${escapeHtml(m.title || "—")}</p>
                    <p class="text-[var(--slate)]">${escapeHtml(m.owner_email || "—")} · ${escapeHtml(m.status || "planned")}</p>
                </div>
                <span class="text-[11px] font-semibold text-[#2a7d6e]">${escapeHtml(m.meal_type || "")}</span>
            </div>
        `).join("");
    }

    // 2-step inline delete (zero browser confirm popup)
    window.adminDeleteUser = async function (email, btn) {
        if (btn.getAttribute("data-confirm") !== "yes") {
            btn.setAttribute("data-confirm", "yes");
            btn.textContent = "Confirm?";
            setTimeout(() => {
                if (btn) {
                    btn.removeAttribute("data-confirm");
                    btn.textContent = "Delete";
                }
            }, 3000);
            return;
        }
        const token = getAdminToken();
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/users/${encodeURIComponent(email)}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) loadOverview();
        } catch (e) {}
    };

    if (refreshBtn) refreshBtn.addEventListener("click", loadOverview);
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("wellvian_admin_token");
            showLogin();
        });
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

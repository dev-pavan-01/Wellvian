// ==========================================================================
// WELLVIAN SIDEBAR.JS — Shared sidebar & auth guard for ALL dashboard pages
// ==========================================================================

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity auto-logout

(function enforceAuth() {
    const token = localStorage.getItem("wellvian_token");
    const userRaw = localStorage.getItem("wellvian_user");
    const lastActive = parseInt(localStorage.getItem("wellvian_last_active") || "0", 10);
    let user = null;
    try { user = userRaw ? JSON.parse(userRaw) : null; } catch (e) {}

    const expiredByInactivity = lastActive > 0 && (Date.now() - lastActive > SESSION_TIMEOUT_MS);

    if (!token || !user || !user.email || user.email === "guest@wellvian.com" || expiredByInactivity) {
        localStorage.removeItem("wellvian_token");
        localStorage.removeItem("wellvian_user");
        localStorage.removeItem("wellvian_last_active");
        const suffix = expiredByInactivity ? "?reason=session_expired" : "";
        window.location.replace(`login.html${suffix}`);
        return;
    }

    localStorage.setItem("wellvian_last_active", String(Date.now()));
})();

// Keep session active on user interaction and auto-logout if idle > 30 mins
["click", "keydown", "scroll"].forEach((evt) => {
    window.addEventListener(evt, () => {
        localStorage.setItem("wellvian_last_active", String(Date.now()));
    }, { passive: true });
});

setInterval(() => {
    const lastActive = parseInt(localStorage.getItem("wellvian_last_active") || "0", 10);
    if (lastActive > 0 && (Date.now() - lastActive > SESSION_TIMEOUT_MS)) {
        localStorage.removeItem("wellvian_token");
        localStorage.removeItem("wellvian_user");
        localStorage.removeItem("wellvian_last_active");
        window.location.replace("login.html?reason=session_expired");
    }
}, 60000);

document.addEventListener("DOMContentLoaded", () => {
    // ---- Apply saved Dark / Light theme ----
    if (localStorage.getItem("wellvian_theme") === "dark") {
        document.documentElement.classList.add("dark");
    }

    const topbarRight = document.querySelector(".topbar-right");
    if (topbarRight && !document.getElementById("appThemeToggle")) {
        const themeBtn = document.createElement("button");
        themeBtn.id = "appThemeToggle";
        themeBtn.type = "button";
        themeBtn.setAttribute("aria-label", "Toggle dark or light mode");
        themeBtn.className = "w-9 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] inline-flex items-center justify-center hover:border-[#2a7d6e] transition";
        const updateThemeBtn = () => {
            const isDark = document.documentElement.classList.contains("dark");
            themeBtn.innerHTML = isDark
                ? '<i data-lucide="sun" class="w-4 h-4"></i>'
                : '<i data-lucide="moon" class="w-4 h-4"></i>';
            themeBtn.setAttribute("aria-pressed", String(isDark));
            if (window.lucide) lucide.createIcons();
        };
        themeBtn.addEventListener("click", () => {
            const isDark = document.documentElement.classList.toggle("dark");
            localStorage.setItem("wellvian_theme", isDark ? "dark" : "light");
            updateThemeBtn();
        });
        topbarRight.prepend(themeBtn);
        updateThemeBtn();
    }

    // ---- Grab elements (they exist on every page) ----
    const sidebar         = document.getElementById("sidebar");
    const menuButton      = document.getElementById("menuButton") || document.getElementById("sidebarOpen");
    const sidebarClose    = document.getElementById("sidebarClose");
    const sidebarBackdrop = document.getElementById("sidebarBackdrop");
    const sidebarLinks    = document.querySelectorAll(".sidebar-link[data-page]");

    // ------------------------------------------------------------------
    // 1. Highlight the sidebar link that matches the current page
    //    Each <a> tag has a data-page="dashboard" (or meals, tracking…)
    //    attribute. We compare it with the current filename.
    // ------------------------------------------------------------------
    const currentFile = window.location.pathname.split("/").pop() || "dashboard.html";

    sidebarLinks.forEach(link => {
        const targetPage = link.getAttribute("data-page"); // e.g. "meals.html"
        if (currentFile === targetPage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        } else {
            link.classList.remove("active");
            link.removeAttribute("aria-current");
        }
    });

    // ------------------------------------------------------------------
    // 2. Mobile Drawer: Open / Close helpers
    // ------------------------------------------------------------------
    function openSidebar() {
        if (!sidebar) return;
        sidebar.classList.add("open");
        sidebarBackdrop?.classList.add("is-open");
        menuButton?.setAttribute("aria-expanded", "true");
        document.body.classList.add("sidebar-open");
    }

    function closeSidebar() {
        if (!sidebar) return;
        sidebar.classList.remove("open");
        sidebarBackdrop?.classList.remove("is-open");
        menuButton?.setAttribute("aria-expanded", "false");
        document.body.classList.remove("sidebar-open");
    }

    // Hamburger button (top-left on mobile)
    if (menuButton) {
        menuButton.addEventListener("click", () => {
            sidebar?.classList.contains("open") ? closeSidebar() : openSidebar();
        });
    }

    // X button inside sidebar
    if (sidebarClose) {
        sidebarClose.addEventListener("click", closeSidebar);
    }

    // Click backdrop to close
    if (sidebarBackdrop) {
        sidebarBackdrop.addEventListener("click", closeSidebar);
    }

    // Press Escape to close
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && sidebar?.classList.contains("open")) {
            closeSidebar();
        }
    });

    // On mobile, close sidebar when a link is clicked (before navigation)
    sidebarLinks.forEach(link => {
        link.addEventListener("click", () => {
            if (window.innerWidth <= 820) closeSidebar();
        });
    });

    // ------------------------------------------------------------------
    // 3. Populate account name & avatar in topbar across all pages
    // ------------------------------------------------------------------
    try {
        const user = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
        const scope = (user.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        const settings = JSON.parse(localStorage.getItem(`wellvian_settings_${scope}`) || "{}");
        const displayName = settings.profileName || user.name || "Guest";
        const accountNameEl = document.getElementById("accountName");
        const accountAvatarEl = document.getElementById("accountAvatar");
        if (accountNameEl) accountNameEl.textContent = displayName;
        if (accountAvatarEl) accountAvatarEl.textContent = displayName.charAt(0).toUpperCase();
    } catch (e) {}
});

// ==========================================================================
// WELLVIAN INTRO.JS — Bento Grid & Interactive Features
// Features: Hamburger menu, Dark/Light toggle, scroll reveal, counters, FAQ, sticky CTA
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
    // Initialize Lucide icons
    if (window.lucide) {
        lucide.createIcons();
    }

    // ----------------------------------------------------------------------
    // 0. If user has an active non-expired session, show Dashboard shortcut
    // ----------------------------------------------------------------------
    const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
    const token = localStorage.getItem("wellvian_token");
    const userRaw = localStorage.getItem("wellvian_user");
    const lastActive = parseInt(localStorage.getItem("wellvian_last_active") || "0", 10);
    const expired = lastActive > 0 && (Date.now() - lastActive > SESSION_TIMEOUT_MS);

    if (token && userRaw && !expired) {
        try {
            const u = JSON.parse(userRaw);
            if (u && u.email && u.email !== "guest@wellvian.com") {
                const target = u.profile_completed === false ? "onboarding.html" : "dashboard.html";
                const hBtn = document.getElementById("headerPrimaryBtn");
                const heroBtn = document.getElementById("heroPrimaryBtn");
                const sticky = document.getElementById("stickyCta");
                if (hBtn) { hBtn.href = target; hBtn.querySelector("span").textContent = "Dashboard"; }
                if (heroBtn) { heroBtn.href = target; heroBtn.querySelector("span").textContent = "Continue to Dashboard"; }
                if (sticky) { sticky.href = target; sticky.querySelector("span").textContent = "Dashboard"; }
            }
        } catch (e) {}
    }

    // ----------------------------------------------------------------------
    // 1. Dark / Light Mode Toggle (Persisted in localStorage)
    // ----------------------------------------------------------------------
    const rootEl = document.documentElement;
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const mobileThemeToggleBtn = document.getElementById("mobileThemeToggleBtn");

    function syncThemeIcons() {
        const isDark = rootEl.classList.contains("dark");
        const moonIcon = document.querySelector(".theme-icon-moon");
        const sunIcon = document.querySelector(".theme-icon-sun");
        if (moonIcon && sunIcon) {
            moonIcon.classList.toggle("hidden", isDark);
            sunIcon.classList.toggle("hidden", !isDark);
        }
        if (themeToggleBtn) {
            themeToggleBtn.setAttribute("aria-pressed", String(isDark));
        }
    }

    function toggleTheme() {
        const isDark = rootEl.classList.toggle("dark");
        localStorage.setItem("wellvian_theme", isDark ? "dark" : "light");
        syncThemeIcons();
    }

    syncThemeIcons();
    if (themeToggleBtn) themeToggleBtn.addEventListener("click", toggleTheme);
    if (mobileThemeToggleBtn) mobileThemeToggleBtn.addEventListener("click", toggleTheme);

    // ----------------------------------------------------------------------
    // 2. Responsive Hamburger Mobile Menu
    // ----------------------------------------------------------------------
    const hamburgerBtn = document.getElementById("hamburgerBtn");
    const mobileDrawer = document.getElementById("mobileDrawer");

    if (hamburgerBtn && mobileDrawer) {
        hamburgerBtn.addEventListener("click", () => {
            const isOpen = mobileDrawer.classList.toggle("is-open");
            hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
        });

        mobileDrawer.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                mobileDrawer.classList.remove("is-open");
                hamburgerBtn.setAttribute("aria-expanded", "false");
            });
        });
    }

    // ----------------------------------------------------------------------
    // 3. Scroll-Triggered Staggered Slide-Up Animations
    // ----------------------------------------------------------------------
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && revealEls.length > 0) {
        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        revealObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.14, rootMargin: "0px 0px -36px 0px" }
        );
        revealEls.forEach((el) => revealObserver.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    // ----------------------------------------------------------------------
    // 4. Animated Statistics Counter Section
    // ----------------------------------------------------------------------
    const statNumbers = document.querySelectorAll(".stat-number[data-count]");

    function animateCounter(el) {
        const target = Number(el.getAttribute("data-count") || 0);
        const suffix = el.getAttribute("data-suffix") || "";
        const durationMs = 1100;
        const startTime = performance.now();

        function step(now) {
            const progress = Math.min((now - startTime) / durationMs, 1);
            // Ease-out cubic for smooth deceleration
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(target * eased);
            el.textContent = `${current}${suffix}`;
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    }

    if ("IntersectionObserver" in window && statNumbers.length > 0) {
        const counterObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        counterObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.35 }
        );
        statNumbers.forEach((el) => counterObserver.observe(el));
    } else {
        statNumbers.forEach(animateCounter);
    }

    // ----------------------------------------------------------------------
    // 5. FAQ Accordion Section (Accessible ARIA Toggle)
    // ----------------------------------------------------------------------
    const faqItems = document.querySelectorAll(".faq-item");
    faqItems.forEach((item) => {
        const trigger = item.querySelector(".faq-trigger");
        const panel = item.querySelector(".faq-panel");
        if (!trigger || !panel) return;

        trigger.addEventListener("click", () => {
            const currentlyOpen = item.classList.contains("is-open");

            // Close all other items for clean single-open accordion
            faqItems.forEach((other) => {
                other.classList.remove("is-open");
                const otherTrigger = other.querySelector(".faq-trigger");
                const otherPanel = other.querySelector(".faq-panel");
                if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
                if (otherPanel) otherPanel.style.maxHeight = null;
            });

            if (!currentlyOpen) {
                item.classList.add("is-open");
                trigger.setAttribute("aria-expanded", "true");
                panel.style.maxHeight = `${panel.scrollHeight}px`;
            }
        });
    });

    // ----------------------------------------------------------------------
    // 6. Sticky Call-to-Action Button on Scroll
    // ----------------------------------------------------------------------
    const stickyCta = document.getElementById("stickyCta");
    if (stickyCta) {
        window.addEventListener(
            "scroll",
            () => {
                const shouldShow = window.scrollY > 420;
                stickyCta.classList.toggle("is-visible", shouldShow);
            },
            { passive: true }
        );
    }
});

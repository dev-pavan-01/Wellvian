const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

document.addEventListener("DOMContentLoaded", () => {
    if (localStorage.getItem("wellvian_theme") === "dark") {
        document.documentElement.classList.add("dark");
    }

    const form = document.getElementById("resetForm");
    if (!form) return;

    const token = new URLSearchParams(window.location.search).get("token") || "";
    const statusNote = form.querySelector('[role="status"]');
    if (!token && statusNote) {
        statusNote.textContent = "Missing reset token. Please request a new reset link.";
        statusNote.style.color = "#B91C1C";
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = document.getElementById("password")?.value || "";
        const confirmPassword = document.getElementById("confirmPassword")?.value || "";
        const submitBtn = form.querySelector("button[type='submit']");

        if (!token) {
            if (statusNote) {
                statusNote.textContent = "Missing reset token. Please request a new reset link.";
                statusNote.style.color = "#B91C1C";
            }
            return;
        }

        if (password.length < 8) {
            if (statusNote) {
                statusNote.textContent = "Password must be at least 8 characters.";
                statusNote.style.color = "#B91C1C";
            }
            return;
        }

        if (new TextEncoder().encode(password).length > 72) {
            if (statusNote) {
                statusNote.textContent = "Password must not exceed 72 bytes.";
                statusNote.style.color = "#B91C1C";
            }
            return;
        }

        if (password !== confirmPassword) {
            if (statusNote) {
                statusNote.textContent = "Passwords do not match.";
                statusNote.style.color = "#B91C1C";
            }
            return;
        }

        if (submitBtn) submitBtn.disabled = true;
        if (statusNote) {
            statusNote.textContent = "Updating password...";
            statusNote.style.color = "#2a7d6e";
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                if (res.status === 429) {
                    throw new Error("Too many attempts. Please wait a minute and try again.");
                }
                const detail = data?.detail;
                const msg = typeof detail === "string"
                    ? detail
                    : Array.isArray(detail)
                        ? (detail[0]?.msg || "Invalid or expired reset link.")
                        : (detail?.msg || "Invalid or expired reset link.");
                throw new Error(msg);
            }
            if (statusNote) {
                statusNote.textContent = "Password reset! Redirecting to log in...";
                statusNote.style.color = "#2a7d6e";
            }
            setTimeout(() => { window.location.href = "login.html"; }, 900);
        } catch (err) {
            if (statusNote) {
                statusNote.textContent = err.message || "Could not reset password.";
                statusNote.style.color = "#B91C1C";
            }
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });
});

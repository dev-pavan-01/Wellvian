const API_BASE_URL = (["localhost","127.0.0.1",""].includes(location.hostname) && location.port !== "8000") ? "http://127.0.0.1:8000" : location.origin;

document.addEventListener("DOMContentLoaded", () => {
    if (localStorage.getItem("wellvian_theme") === "dark") {
        document.documentElement.classList.add("dark");
    }

    const form = document.getElementById("forgotForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("email")?.value.trim() || "";
        const statusNote = form.querySelector('[role="status"]');
        const submitBtn = form.querySelector("button[type='submit']");

        if (!email) {
            if (statusNote) {
                statusNote.textContent = "Please enter your email address.";
                statusNote.style.color = "#B91C1C";
            }
            return;
        }

        if (submitBtn) submitBtn.disabled = true;
        if (statusNote) {
            statusNote.textContent = "Sending request...";
            statusNote.style.color = "#2a7d6e";
        }

        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email })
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
                        ? (detail[0]?.msg || "Unable to process request.")
                        : (detail?.msg || "Unable to process request.");
                throw new Error(msg);
            }
            if (statusNote) {
                statusNote.textContent = data.message || "If an account with that email exists, a password reset link has been sent.";
                statusNote.style.color = "#2a7d6e";
            }
        } catch (err) {
            if (statusNote) {
                statusNote.textContent = err.message || "Request failed. Please try again.";
                statusNote.style.color = "#B91C1C";
            }
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });
});

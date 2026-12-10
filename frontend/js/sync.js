// ==========================================================================
// WELLVIAN SYNC.JS — MongoDB Daily Tracking Sync & Streak Calculator
// ==========================================================================
(function () {
    const SYNC_API_BASE = (["localhost", "127.0.0.1", ""].includes(location.hostname) && location.port !== "8000")
        ? "http://127.0.0.1:8000"
        : location.origin;

    function getUserScope() {
        try {
            const u = JSON.parse(localStorage.getItem("wellvian_user") || "{}");
            return (u.email || "guest").toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
        } catch (e) {
            return "guest";
        }
    }

    function formatDate(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function getTodayStr() {
        return formatDate(new Date());
    }

    function waterKey(scope, date) {
        return `wellvian_water_count_${scope}_${date}`;
    }

    function diaryKey(scope, date) {
        return `wellvian_food_diary_${scope}_${date}`;
    }

    function burnKey(scope, date) {
        return `wellvian_burn_${scope}_${date}`;
    }

    function dirtyKey(scope, date) {
        return `wellvian_dirty_${scope}_${date}`;
    }

    let dirtyCounter = 0;

    function isDirty(scope, date) {
        return localStorage.getItem(dirtyKey(scope, date)) !== null;
    }

    function markDirty(scope, date) {
        dirtyCounter += 1;
        localStorage.setItem(dirtyKey(scope, date), `${Date.now()}_${dirtyCounter}`);
    }

    function clearDirty(scope, date) {
        localStorage.removeItem(dirtyKey(scope, date));
    }

    function getAllDirtyDates(scope) {
        const prefix = `wellvian_dirty_${scope}_`;
        const dates = new Set();
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(prefix) && localStorage.getItem(k) !== null) {
                dates.add(k.slice(prefix.length));
            }
        }
        return Array.from(dates);
    }

    function readDayFromLocal(scope, date) {
        let water = parseInt(localStorage.getItem(waterKey(scope, date)) || "0", 10);
        if (isNaN(water) || water < 0) water = 0;
        if (water > 50) water = 50;

        let diary = {};
        try {
            const rawDiary = localStorage.getItem(diaryKey(scope, date));
            const parsed = rawDiary ? JSON.parse(rawDiary) : {};
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                diary = parsed;
            }
        } catch (e) {}

        let burnLog = [];
        try {
            const rawBurn = localStorage.getItem(burnKey(scope, date));
            const parsed = rawBurn ? JSON.parse(rawBurn) : [];
            if (Array.isArray(parsed)) burnLog = parsed;
        } catch (e) {}

        return { water_glasses: water, diary, burn_log: burnLog };
    }

    function hasActivity(dayData) {
        if (!dayData) return false;
        if ((Number(dayData.water_glasses) || 0) > 0) return true;
        if (Array.isArray(dayData.burn_log) && dayData.burn_log.length > 0) return true;
        if (dayData.diary && typeof dayData.diary === "object") {
            return Object.values(dayData.diary).some((items) => Array.isArray(items) && items.length > 0);
        }
        return false;
    }

    const inFlightDates = new Set();
    const rerunDates = new Set();

    async function putDayNow(date, useKeepalive = false) {
        const token = localStorage.getItem("wellvian_token");
        const scope = getUserScope();
        if (!token || scope === "guest") return false;

        if (inFlightDates.has(date)) {
            rerunDates.add(date);
            return false;
        }

        inFlightDates.add(date);
        let needsRerun = false;
        let okResult = false;
        try {
            const v = localStorage.getItem(dirtyKey(scope, date));
            const payload = readDayFromLocal(scope, date);
            const res = await fetch(`${SYNC_API_BASE}/api/tracking/day/${encodeURIComponent(date)}`, {
                method: "PUT",
                keepalive: Boolean(useKeepalive),
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                if (localStorage.getItem(dirtyKey(scope, date)) === v) {
                    clearDirty(scope, date);
                    okResult = true;
                } else {
                    needsRerun = true;
                }
            } else {
                const errText = await res.text().catch(() => "");
                console.warn(`[WellvianSync] PUT /api/tracking/day/${date} failed: ${res.status} ${errText.slice(0, 200)}`);
            }
        } catch (e) {
            console.warn(`[WellvianSync] PUT /api/tracking/day/${date} failed:`, e);
        } finally {
            inFlightDates.delete(date);
        }

        if (needsRerun || rerunDates.has(date)) {
            rerunDates.delete(date);
            return flushDirtyNow(useKeepalive).then(() => true);
        }
        return okResult;
    }

    let debounceTimer = null;

    function flushDirtyNow(useKeepalive = false) {
        if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
        }
        const scope = getUserScope();
        const toFlush = getAllDirtyDates(scope);
        return Promise.all(toFlush.map((d) => putDayNow(d, useKeepalive)));
    }

    function saveDay(date) {
        const targetDate = date || getTodayStr();
        const scope = getUserScope();
        markDirty(scope, targetDate);
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            flushDirtyNow(false);
        }, 800);
    }

    async function hydrate() {
        const token = localStorage.getItem("wellvian_token");
        const scope = getUserScope();
        if (!token || scope === "guest") return;

        const todayStr = getTodayStr();
        const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        const abortTimer = controller ? setTimeout(() => controller.abort(), 4000) : null;
        try {
            const fetchOpts = { headers: { Authorization: `Bearer ${token}` } };
            if (controller) fetchOpts.signal = controller.signal;
            const res = await fetch(`${SYNC_API_BASE}/api/tracking/range?end=${encodeURIComponent(todayStr)}&days=30`, fetchOpts);
            if (abortTimer) clearTimeout(abortTimer);
            if (!res.ok) return;
            const data = await res.json();
            const days = (data && data.days) ? data.days : {};

            for (const [date, entry] of Object.entries(days)) {
                if (isDirty(scope, date) || inFlightDates.has(date)) {
                    if (isDirty(scope, date)) {
                        await putDayNow(date);
                    }
                    continue;
                }
                const localDay = readDayFromLocal(scope, date);
                if (hasActivity(localDay) && !hasActivity(entry)) {
                    continue;
                }
                const w = entry && entry.water_glasses !== undefined ? entry.water_glasses : 0;
                const d = entry && entry.diary ? entry.diary : {};
                const b = entry && Array.isArray(entry.burn_log) ? entry.burn_log : [];
                localStorage.setItem(waterKey(scope, date), String(w));
                localStorage.setItem(diaryKey(scope, date), JSON.stringify(d));
                localStorage.setItem(burnKey(scope, date), JSON.stringify(b));
            }

            for (const dirtyDate of getAllDirtyDates(scope)) {
                if (!(dirtyDate in days)) {
                    await putDayNow(dirtyDate);
                }
            }

            if (!(todayStr in days) && !isDirty(scope, todayStr) && !inFlightDates.has(todayStr) && hasActivity(readDayFromLocal(scope, todayStr))) {
                await putDayNow(todayStr);
            }
        } catch (e) {
            if (abortTimer) clearTimeout(abortTimer);
            // Silent fallback to localStorage
        }
    }

    if (typeof window !== "undefined" && window.addEventListener) {
        window.addEventListener("pagehide", () => flushDirtyNow(true));
    }
    if (typeof document !== "undefined" && document.addEventListener) {
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "hidden") {
                flushDirtyNow(true);
            }
        });
    }

    function computeStreak(todayStr) {
        const scope = getUserScope();
        const baseStr = todayStr || getTodayStr();
        const parts = baseStr.split("-").map((n) => parseInt(n, 10));
        if (parts.length !== 3 || parts.some(isNaN)) return 0;

        const baseDate = new Date(parts[0], parts[1] - 1, parts[2]);
        let offset = hasActivity(readDayFromLocal(scope, baseStr)) ? 0 : 1;
        let streak = 0;

        while (offset < 60) {
            const dt = new Date(baseDate);
            dt.setDate(baseDate.getDate() - offset);
            const dStr = formatDate(dt);
            if (!hasActivity(readDayFromLocal(scope, dStr))) {
                break;
            }
            streak += 1;
            offset += 1;
        }
        return streak;
    }

    const ready = Promise.race([
        hydrate().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 5000))
    ]);

    window.wellvianSync = {
        hydrate,
        saveDay,
        computeStreak,
        ready,
        getTodayStr
    };
})();

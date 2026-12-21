const API = "https://gridwatch-gh-backend-fyly.onrender.com/api";

const DEMO_ADMIN = {
    id: 0,
    name: "GridWatch Admin",
    email: "admin@gridwatch.gh",
    location: "Accra",
    backup: "Solar",
    role: "admin"
};

const DEMO_USER = {
    id: -1,
    name: "Test User",
    email: "testuser@example.com",
    location: "Accra",
    backup: "Power Bank",
    role: "user"
};

const LOGOUT_MESSAGE_KEY = "gridwatch_logout_message";

let cachedPublishedAdvisories = null;
let publishedAdvisoriesFailed = false;

function $(id) {
    return document.getElementById(id);
}

function showMsg(id, text) {
    if ($(id)) {
        $(id).textContent = text;
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function encodeArg(value) {
    return encodeURIComponent(String(value ?? "")).replace(/'/g, "%27");
}

function normalizeTitle(value) {
    return String(value ?? "").replace(/\s+/g, " ").trim();
}

function normalizeAdvisoryType(value) {
    return String(value || "").toLowerCase() === "official" ? "official" : "published";
}

function setupAreaSelectToggle(selectId, wrapId, inputId, requiredWhenOther = true, onChangeCallback = null) {
    const selectEl = $(selectId);
    const wrapEl = $(wrapId);
    const inputEl = $(inputId);
    if (!selectEl || !wrapEl || !inputEl) return;

    selectEl.onchange = function () {
        const isOther = selectEl.value === "__other__";
        wrapEl.style.display = isOther ? "block" : "none";
        inputEl.required = requiredWhenOther && isOther;
        if (isOther) {
            inputEl.focus();
        } else {
            inputEl.value = "";
        }
        if (typeof onChangeCallback === "function") {
            onChangeCallback();
        }
    };
}

function setAreaSelectValue(selectId, wrapId, inputId, value, requiredWhenOther = true) {
    const selectEl = $(selectId);
    const wrapEl = $(wrapId);
    const inputEl = $(inputId);
    if (!selectEl) return;

    const clean = String(value || "").trim();
    if (!clean) {
        selectEl.value = "";
        if (wrapEl) wrapEl.style.display = "none";
        if (inputEl) {
            inputEl.value = "";
            inputEl.required = false;
        }
        return;
    }

    const optionExists = Array.from(selectEl.options).some(
        opt => opt.value !== "__other__" && opt.value.toLowerCase() === clean.toLowerCase()
    );

    if (optionExists) {
        const match = Array.from(selectEl.options).find(
            opt => opt.value.toLowerCase() === clean.toLowerCase()
        );
        selectEl.value = match.value;
        if (wrapEl) wrapEl.style.display = "none";
        if (inputEl) {
            inputEl.value = "";
            inputEl.required = false;
        }
    } else {
        selectEl.value = "__other__";
        if (wrapEl) wrapEl.style.display = "block";
        if (inputEl) {
            inputEl.value = clean;
            inputEl.required = requiredWhenOther;
        }
    }
}

function getAreaSelectValue(selectId, inputId, fallbackInputId = null) {
    const selectEl = $(selectId);
    const inputEl = $(inputId);
    if (selectEl) {
        if (selectEl.value === "__other__") {
            return inputEl ? inputEl.value.trim() : "";
        }
        return selectEl.value.trim();
    }
    if (fallbackInputId && $(fallbackInputId)) {
        return $(fallbackInputId).value.trim();
    }
    return "";
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("currentUser"));
    } catch {
        return null;
    }
}

function setCurrentUser(user) {
    localStorage.setItem("currentUser", JSON.stringify(user));
}

function showLogoutBannerIfAny() {
    const message = sessionStorage.getItem(LOGOUT_MESSAGE_KEY);
    if (!message) return;
    sessionStorage.removeItem(LOGOUT_MESSAGE_KEY);

    if ($("auth-message")) {
        showMsg("auth-message", message);
        return;
    }

    const main = document.querySelector("main");
    if (!main || $("logout-banner")) return;

    const banner = document.createElement("p");
    banner.id = "logout-banner";
    banner.className = "advisory-note";
    banner.setAttribute("role", "status");
    banner.textContent = message;
    main.prepend(banner);
}

function getBookmarkStorageKey(email) {
    return `gridwatch_bookmarks_${String(email || "").trim().toLowerCase()}`;
}

function readLocalBookmarks(email) {
    if (!email) return [];
    try {
        const raw = JSON.parse(localStorage.getItem(getBookmarkStorageKey(email)));
        return Array.isArray(raw) ? raw.map(normalizeTitle).filter(Boolean) : [];
    } catch {
        return [];
    }
}

function writeLocalBookmarks(email, list) {
    if (!email) return;
    const unique = [...new Set((Array.isArray(list) ? list : []).map(normalizeTitle).filter(Boolean))];
    localStorage.setItem(getBookmarkStorageKey(email), JSON.stringify(unique));
}

function extractBookmarksPayload(data) {
    if (Array.isArray(data)) return data.map(normalizeTitle).filter(Boolean);
    if (data && Array.isArray(data.bookmarks)) return data.bookmarks.map(normalizeTitle).filter(Boolean);
    return null;
}

function goToHomePage(user) {
    location.href = user.role === "admin" ? "admin.html" : "dashboard.html";
}

function logoutUser() {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("authToken");
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("authToken");
    sessionStorage.setItem(LOGOUT_MESSAGE_KEY, "You've logged out.");
    location.href = "index.html";
}

function setupLogout() {
    showLogoutBannerIfAny();

    const user = getCurrentUser();
    const nav = document.querySelector("header nav");
    let logoutEl = $("logout-link");

    if (nav && !nav.querySelector('a[href="admin.html"]')) {
        const adminLink = document.createElement("a");
        adminLink.href = "admin.html";
        adminLink.id = "nav-admin-link";
        adminLink.textContent = "Admin";

        const authLink = nav.querySelector('a[href="auth.html"]');
        if (authLink) {
            authLink.insertAdjacentElement("beforebegin", adminLink);
        } else {
            nav.appendChild(adminLink);
        }
    }

    if (!logoutEl && nav && user) {
        const authLink = nav.querySelector('a[href="auth.html"]');
        logoutEl = document.createElement("a");
        logoutEl.href = "#";
        logoutEl.id = "logout-link";
        logoutEl.textContent = "Logout";

        if (authLink) {
            authLink.insertAdjacentElement("afterend", logoutEl);
        } else {
            nav.appendChild(logoutEl);
        }
    }

    if (!logoutEl) return;

    const isProtectedPage = Boolean($("profile-form") || $("admin-content"));
    if (!user && !isProtectedPage) {
        logoutEl.style.display = "none";
        return;
    }

    logoutEl.style.display = "";
    logoutEl.onclick = function (e) {
        e.preventDefault();
        logoutUser();
    };
}

function setupAuthPage() {
    const fillTestUserBtn = $("fill-test-user");
    if (fillTestUserBtn) {
        fillTestUserBtn.onclick = function () {
            $("login-email").value = DEMO_USER.email;
            $("login-password").value = "password123";
        };
    }

    const fillTestAdminBtn = $("fill-test-admin");
    if (fillTestAdminBtn) {
        fillTestAdminBtn.onclick = function () {
            $("login-email").value = DEMO_ADMIN.email;
            $("login-password").value = "admin123";
        };
    }

    setupAreaSelectToggle("reg-location-select", "reg-location-custom-wrap", "reg-location-custom", true);

    $("register-form").onsubmit = async function (e) {
        e.preventDefault();

        const locationValue = getAreaSelectValue("reg-location-select", "reg-location-custom", "reg-location");
        const roleValue = $("reg-role") ? $("reg-role").value : "user";

        if (!locationValue) {
            showMsg("auth-message", "Please select or enter your city or area.");
            return;
        }

        try {
            const res = await fetch(`${API}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: $("reg-name").value.trim(),
                    email: $("reg-email").value.trim().toLowerCase(),
                    password: $("reg-password").value,
                    location: locationValue,
                    backup: $("reg-backup").value,
                    role: roleValue
                })
            });

            const data = await res.json();
            if (!res.ok) {
                showMsg("auth-message", data.error || "Registration failed.");
                return;
            }

            setCurrentUser({ ...data, role: data.role || roleValue });
            goToHomePage({ ...data, role: data.role || roleValue });
        } catch {
            showMsg("auth-message", "Cannot reach the server.");
        }
    };

    $("login-form").onsubmit = async function (e) {
        e.preventDefault();
        const email = $("login-email").value.trim().toLowerCase();
        const password = $("login-password").value;

        try {
            const res = await fetch(`${API}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();
            if (res.ok) {
                setCurrentUser(data);
                goToHomePage(data);
                return;
            }

            if (email === DEMO_ADMIN.email && password === "admin123") {
                setCurrentUser(DEMO_ADMIN);
                goToHomePage(DEMO_ADMIN);
                return;
            }

            if (email === DEMO_USER.email && password === "password123") {
                setCurrentUser(DEMO_USER);
                goToHomePage(DEMO_USER);
                return;
            }

            showMsg("auth-message", data.error || "Invalid login details.");
        } catch {
            if (email === DEMO_ADMIN.email && password === "admin123") {
                setCurrentUser(DEMO_ADMIN);
                goToHomePage(DEMO_ADMIN);
                return;
            }
            if (email === DEMO_USER.email && password === "password123") {
                setCurrentUser(DEMO_USER);
                goToHomePage(DEMO_USER);
                return;
            }
            showMsg("auth-message", "Cannot reach the server.");
        }
    };

    $("reset-form").onsubmit = async function (e) {
        e.preventDefault();

        try {
            const res = await fetch(`${API}/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: $("reset-email").value.trim().toLowerCase(),
                    password: $("reset-password").value
                })
            });

            const data = await res.json();
            if (!res.ok) {
                showMsg("reset-message", data.error || "Password reset failed.");
                return;
            }

            $("reset-form").reset();
            showMsg("reset-message", data.message || "Password reset. You can now login.");
        } catch {
            showMsg("reset-message", "Cannot reach the server.");
        }
    };
}

async function setupDashboard() {
    let user = getCurrentUser();

    if (!user) {
        location.href = "auth.html";
        return;
    }

    if ($("dashboard-main")) {
        $("dashboard-main").style.display = "block";
    }

    const userName = user.name || "Member";
    const userEmail = user.email || "";
    const userLocation = user.location || "";
    const userBackup = user.backup || "None";

    $("welcome-message").textContent = "Welcome, " + userName;
    $("profile-name").value = userName;
    $("profile-email").value = userEmail;
    setupAreaSelectToggle("profile-location-select", "profile-location-custom-wrap", "profile-location-custom", true);
    if ($("profile-location-select")) {
        setAreaSelectValue("profile-location-select", "profile-location-custom-wrap", "profile-location-custom", userLocation, true);
    } else if ($("profile-location")) {
        $("profile-location").value = userLocation;
    }
    $("profile-backup").value = userBackup;

    if (user.role !== "admin" && $("nav-admin-link")) {
        $("nav-admin-link").style.display = "none";
    }

    await showAreaSummary(userLocation);
    updateBackupRuntimeEstimate(userBackup);

    if ($("live-feed-filter")) {
        $("live-feed-filter").onchange = () => showLiveFeed(user);
    }
    await showLiveFeed(user);
    setInterval(async () => {
        const current = getCurrentUser();
        if (current) {
            await showAreaSummary(current.location || "");
            updateBackupRuntimeEstimate(current.backup || "None");
            await showLiveFeed(current);
        }
    }, 10000);

    $("profile-form").onsubmit = async function (e) {
        e.preventDefault();

        const locationValue = getAreaSelectValue("profile-location-select", "profile-location-custom", "profile-location");
        if (!locationValue) {
            showMsg("profile-message", "Please select or enter your city or area.");
            return;
        }

        try {
            const res = await fetch(`${API}/profile`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: user.email,
                    name: $("profile-name").value.trim(),
                    location: locationValue,
                    backup: $("profile-backup").value
                })
            });

            const updated = await res.json();
            if (!res.ok) {
                showMsg("profile-message", updated.error || "Could not save profile.");
                return;
            }

            user = updated;
            setCurrentUser(user);
            $("welcome-message").textContent = "Welcome, " + (user.name || "Member");
            if ($("profile-location-select")) {
                setAreaSelectValue("profile-location-select", "profile-location-custom-wrap", "profile-location-custom", user.location || "", true);
            }
            showMsg("profile-message", "Profile saved.");
            await showAreaSummary(user.location || "");
            updateBackupRuntimeEstimate(user.backup || "None");
            await showLiveFeed(user);
        } catch {
            showMsg("profile-message", "Cannot reach the server.");
        }
    };

    $("password-form").onsubmit = async function (e) {
        e.preventDefault();
        const oldPass = $("current-password").value;
        const newPass = $("new-password").value;
        const confirmPass = $("confirm-password").value;

        if (newPass !== confirmPass) {
            showMsg("password-message", "New passwords do not match.");
            return;
        }
        if (newPass === oldPass) {
            showMsg("password-message", "New password must be different from the current one.");
            return;
        }

        try {
            const res = await fetch(`${API}/password`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: user.email,
                    currentPassword: oldPass,
                    newPassword: newPass
                })
            });

            const data = await res.json();
            if (!res.ok) {
                showMsg("password-message", data.error || "Could not change password.");
                return;
            }

            $("password-form").reset();
            showMsg("password-message", data.message || "Password changed.");
        } catch {
            showMsg("password-message", "Cannot reach the server.");
        }
    };
}

function extractDurationHours(notes) {
    const text = String(notes || "").toLowerCase();
    const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
    if (hourMatch) return Number(hourMatch[1]);

    const minMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/);
    if (minMatch) return Number(minMatch[1]) / 60;

    return null;
}

function updateBackupRuntimeEstimate(backup) {
    const runtimeEl = $("est-backup-runtime");
    const basisEl = $("est-backup-basis");
    if (!runtimeEl || !basisEl) return;

    const map = {
        Solar: { value: "6–12 hrs", note: "Typical daytime/stored solar support." },
        Inverter: { value: "4–8 hrs", note: "Depends on battery bank and load." },
        "Power Bank": { value: "2–5 hrs", note: "Best for phones, routers, and lights." },
        None: { value: "0 hrs", note: "No backup setup selected in profile." }
    };

    const entry = map[backup] || map.None;
    runtimeEl.textContent = entry.value;
    basisEl.textContent = entry.note;
}

function updateEstimatedDuration(matches, outages) {
    const durationEl = $("est-outage-duration");
    const basisEl = $("est-outage-basis");
    const confidenceEl = $("est-confidence");
    const sampleEl = $("est-sample-count");
    if (!durationEl || !basisEl || !confidenceEl || !sampleEl) return;

    sampleEl.textContent = `${matches.length} area report${matches.length === 1 ? "" : "s"} analyzed.`;

    const parsedHours = outages
        .map(r => extractDurationHours(r.notes))
        .filter(n => typeof n === "number" && !Number.isNaN(n) && n > 0);

    if (parsedHours.length > 0) {
        const avg = parsedHours.reduce((sum, n) => sum + n, 0) / parsedHours.length;
        const formatted = avg < 1 ? `${Math.round(avg * 60)} mins` : `${avg.toFixed(1)} hrs`;
        durationEl.textContent = `~${formatted}`;
        basisEl.textContent = `Average from ${parsedHours.length} outage note${parsedHours.length === 1 ? "" : "s"}.`;
        confidenceEl.textContent = parsedHours.length >= 3 ? "High" : "Medium";
        return;
    }

    if (outages.length > 0) {
        durationEl.textContent = "2–4 hrs";
        basisEl.textContent = "Fallback estimate (no explicit durations in outage notes).";
        confidenceEl.textContent = "Low";
        return;
    }

    durationEl.textContent = "No active outage";
    basisEl.textContent = "No recent outage reports in your area.";
    confidenceEl.textContent = matches.length > 0 ? "Medium" : "Low";
}

async function showAreaSummary(area) {
    const cleanArea = (area || "").trim();
    if (!cleanArea) {
        $("user-area-title").textContent = "Not set";
        $("area-total-count").textContent = "0";
        $("area-outage-count").textContent = "0";
        $("area-latest-status").textContent = "None";
        $("area-recent-list").innerHTML = "<p>Set your city or area in My profile to see area updates.</p>";
        updateEstimatedDuration([], []);
        return;
    }

    try {
        const res = await fetch(`${API}/reports?area=${encodeURIComponent(cleanArea)}`);
        const allReports = await res.json();
        const matches = allReports.filter(r => r.area.toLowerCase() === cleanArea.toLowerCase());
        const outages = matches.filter(r => r.status === "Outage");

        $("user-area-title").textContent = cleanArea;
        $("area-total-count").textContent = matches.length;
        $("area-outage-count").textContent = outages.length;
        $("area-latest-status").textContent = matches.length > 0 ? matches[0].status : "None";

        updateEstimatedDuration(matches, outages);

        let html = "";
        matches.slice(0, 3).forEach(r => {
            html += `<div class="card"><h3>${escapeHtml(r.status)}</h3><p>${escapeHtml(r.notes)}</p><p>${escapeHtml(r.time)}</p></div>`;
        });
        $("area-recent-list").innerHTML = html || "<p>No recent reports for this area.</p>";
    } catch {
        $("area-recent-list").innerHTML = "<p>Could not load area summary.</p>";
    }
}

async function showLiveFeed(user) {
    const listEl = $("live-feed-list");
    if (!listEl) return;

    const filter = $("live-feed-filter") ? $("live-feed-filter").value : "area";

    try {
        const res = await fetch(`${API}/reports?sort=newest`);
        const reports = await res.json();

        let filtered = reports;
        if (filter === "mine") {
            filtered = reports.filter(
                r => (r.reporter || "").toLowerCase() === (user.name || "").toLowerCase()
            );
        } else if (filter === "area") {
            filtered = reports.filter(
                r => (r.area || "").toLowerCase() === (user.location || "").toLowerCase()
            );
        }

        let html = "";
        filtered.slice(0, 9).forEach(r => {
            const isMine = (r.reporter || "").toLowerCase() === (user.name || "").toLowerCase();
            html += `
                <div class="card">
                    <h3>${escapeHtml(r.area)}${r.verified ? " (Verified)" : ""}${isMine ? " · You" : ""}</h3>
                    <p><strong>${escapeHtml(r.status)}</strong></p>
                    <p>${escapeHtml(r.notes)}</p>
                    <p>${escapeHtml(r.reporter)} · ${escapeHtml(r.time)}</p>
                    <button onclick="confirmReportFromDashboard(${r.id})">Confirm (${r.confirms})</button>
                </div>`;
        });

        listEl.innerHTML = html || "<p>No updates found for this view.</p>";
        if ($("live-feed-updated")) {
            const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
            $("live-feed-updated").textContent = "Updated " + now;
        }
    } catch {
        listEl.innerHTML = "<p>Could not load live feed.</p>";
    }
}

async function confirmReportFromDashboard(id) {
    const user = getCurrentUser();
    if (!user) return;
    try {
        const res = await fetch(`${API}/reports/${id}/confirm`, { method: "POST" });
        if (!res.ok) return;
        await showLiveFeed(user);
    } catch {
        showMsg("live-feed-updated", "Cannot reach the server.");
    }
}

function setupReportsPage() {
    setupAreaSelectToggle("report-area-select", "report-area-custom-wrap", "report-area-custom", true);
    setupAreaSelectToggle("search-area-select", "search-area-custom-wrap", "search-area-custom", false, showReports);

    $("report-form").onsubmit = async function (e) {
        e.preventDefault();
        const user = getCurrentUser();
        const areaValue = getAreaSelectValue("report-area-select", "report-area-custom", "report-area");
        const duration = $("report-duration") ? $("report-duration").value.trim() : "";
        const rawNotes = $("report-notes").value.trim();

        if (!areaValue) {
            showMsg("report-message", "Please select or enter your city or area.");
            return;
        }

        let combinedNotes = "No notes.";
        if (duration && rawNotes) {
            combinedNotes = `Estimated duration: ${duration}. ${rawNotes}`;
        } else if (duration) {
            combinedNotes = `Estimated duration: ${duration}.`;
        } else if (rawNotes) {
            combinedNotes = rawNotes;
        }

        try {
            const res = await fetch(`${API}/reports`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    area: areaValue,
                    status: $("report-status").value,
                    notes: combinedNotes,
                    reporter: user ? user.name : "Community member"
                })
            });

            if (!res.ok) {
                showMsg("report-message", "Could not post report.");
                return;
            }

            $("report-form").reset();
            if ($("report-area-custom-wrap")) {
                $("report-area-custom-wrap").style.display = "none";
            }
            if ($("report-area-custom")) {
                $("report-area-custom").required = false;
            }
            showMsg("report-message", "Report posted.");
            await showReports();
        } catch {
            showMsg("report-message", "Cannot reach the server.");
        }
    };

    if ($("search-area-custom")) {
        $("search-area-custom").oninput = showReports;
    }
    if ($("search-area")) {
        $("search-area").oninput = showReports;
    }
    $("filter-status").onchange = showReports;
    $("sort-recency").onchange = showReports;
    $("filter-tip-category").onchange = showTips;

    if ($("filter-advisory-type")) {
        $("filter-advisory-type").onchange = showAdvisories;
    }

    $("clear-filters").onclick = function () {
        if ($("search-area-select")) {
            $("search-area-select").value = "";
        }
        if ($("search-area-custom-wrap")) {
            $("search-area-custom-wrap").style.display = "none";
        }
        if ($("search-area-custom")) {
            $("search-area-custom").value = "";
            $("search-area-custom").required = false;
        }
        if ($("search-area")) {
            $("search-area").value = "";
        }
        $("filter-status").value = "";
        $("sort-recency").value = "newest";
        showReports();
    };

    document.querySelectorAll("#tips-list .card").forEach(card => {
        const title = normalizeTitle(card.querySelector("h3").textContent);
        const btn = card.querySelector(".bookmark-btn");
        btn.onclick = function () {
            toggleBookmark(title, btn);
        };
    });

    showReports();
    showAdvisories();
    showTips();
}

async function showReports() {
    const areaQuery = getAreaSelectValue("search-area-select", "search-area-custom", "search-area");
    const search = encodeURIComponent(areaQuery);
    const status = encodeURIComponent($("filter-status").value);
    const sort = encodeURIComponent($("sort-recency").value);

    try {
        const res = await fetch(`${API}/reports?area=${search}&status=${status}&sort=${sort}`);
        const reports = await res.json();

        let html = "";
        reports.forEach(r => {
            html += `
                <div class="card">
                    <h3>${escapeHtml(r.area)}${r.verified ? " (Verified)" : ""}</h3>
                    <p><strong>${escapeHtml(r.status)}</strong></p>
                    <p>${escapeHtml(r.notes)}</p>
                    <p>${escapeHtml(r.reporter)} · ${escapeHtml(r.time)}</p>
                    <button onclick="confirmReport(${r.id})">Confirm (${r.confirms})</button>
                </div>`;
        });

        $("reports-list").innerHTML = html || "<p>No reports found.</p>";
    } catch {
        $("reports-list").innerHTML = "<p>Could not load reports.</p>";
    }
}

async function confirmReport(id) {
    try {
        const res = await fetch(`${API}/reports/${id}/confirm`, { method: "POST" });
        if (!res.ok) return;
        await showReports();
    } catch {
        showMsg("report-message", "Cannot reach the server.");
    }
}

function parseOfficialAdvisories(html) {
    const temp = document.createElement("div");
    temp.innerHTML = html;

    const entries = [];
    temp.querySelectorAll("p, li").forEach((el, idx) => {
        const strong = el.querySelector("strong");
        const rawText = el.textContent.trim();
        if (!rawText) return;

        let title = `Official advisory ${idx + 1}`;
        let content = rawText;

        if (strong) {
            title = strong.textContent.trim();
            const afterColon = rawText.split(":").slice(1).join(":").trim();
            content = afterColon || rawText;
        }

        entries.push({
            title,
            content,
            source: "official"
        });
    });

    return entries;
}

async function showAdvisories() {
    const listEl = $("public-advisory-list");
    if (!listEl) return;

    if (typeof listEl.dataset.defaultHtml !== "string") {
        listEl.dataset.defaultHtml = listEl.innerHTML;
    }

    const filterType = $("filter-advisory-type") ? $("filter-advisory-type").value : "all";
    const builtInOfficialItems = parseOfficialAdvisories(listEl.dataset.defaultHtml);

    if (cachedPublishedAdvisories === null) {
        try {
            const res = await fetch(`${API}/advisories`);
            if (!res.ok) throw new Error("Failed to fetch advisories");
            const data = await res.json();
            cachedPublishedAdvisories = Array.isArray(data) ? data : [];
            publishedAdvisoriesFailed = false;
        } catch {
            cachedPublishedAdvisories = [];
            publishedAdvisoriesFailed = true;
        }
    }

    const adminOfficialItems = [];
    const adminPublishedItems = [];

    cachedPublishedAdvisories.forEach(a => {
        const entry = {
            title: a.title || "Advisory update",
            content: a.content || "",
            source: normalizeAdvisoryType(a.type)
        };
        if (entry.source === "official") {
            adminOfficialItems.push(entry);
        } else {
            adminPublishedItems.push(entry);
        }
    });

    const officialItems = [...builtInOfficialItems, ...adminOfficialItems];
    const publishedItems = adminPublishedItems;

    let visibleItems = [];
    if (filterType === "official") {
        visibleItems = officialItems;
    } else if (filterType === "published") {
        visibleItems = publishedItems;
    } else {
        visibleItems = [...officialItems, ...publishedItems];
    }

    if (visibleItems.length === 0) {
        const emptyMsg =
            filterType === "published" && publishedAdvisoriesFailed
                ? "Could not load published advisories."
                : "No advisories match this filter.";
        listEl.innerHTML = `<p class="advisory-note">${escapeHtml(emptyMsg)}</p>`;
        return;
    }

    const rows = visibleItems
        .map((item, idx) => {
            const isOfficial = item.source === "official";
            const badgeClass = isOfficial
                ? "advisory-badge"
                : "advisory-badge advisory-badge--published";
            const badgeLabel = isOfficial ? "Official" : "Published";

            return `
                <li class="advisory-entry">
                    ${idx + 1}. <strong>${escapeHtml(item.title)}</strong>
                    <span class="${badgeClass}">${badgeLabel}</span> : ${escapeHtml(item.content)}
                </li>`;
        })
        .join("");

    const errorNote =
        publishedAdvisoriesFailed && filterType !== "official"
            ? `<p class="advisory-note">Could not load published advisories; showing available advisories.</p>`
            : "";

    listEl.innerHTML = `<ol class="advisory-list">${rows}</ol>${errorNote}`;
}

async function getBookmarks() {
    const user = getCurrentUser();
    if (!user || !user.email) return [];

    const localBookmarks = readLocalBookmarks(user.email);

    try {
        const res = await fetch(`${API}/bookmarks?email=${encodeURIComponent(user.email)}`);
        if (!res.ok) return localBookmarks;
        const data = await res.json();
        const parsed = extractBookmarksPayload(data);
        if (!parsed) return localBookmarks;
        writeLocalBookmarks(user.email, parsed);
        return parsed;
    } catch {
        return localBookmarks;
    }
}

function applyTipsUI(chosen, bookmarks) {
    const savedSet = new Set((bookmarks || []).map(normalizeTitle));
    let visibleCount = 0;

    document.querySelectorAll("#tips-list .card").forEach(card => {
        const category = normalizeTitle(card.querySelector("strong").textContent);
        const title = normalizeTitle(card.querySelector("h3").textContent);
        const btn = card.querySelector(".bookmark-btn");
        const isChecked = btn ? normalizeTitle(btn.textContent) === "Bookmarked" : false;
        const isBookmarked = savedSet.has(title) || isChecked;

        if (btn) {
            btn.textContent = isBookmarked ? "Bookmarked" : "Bookmark";
            btn.setAttribute("aria-pressed", isBookmarked ? "true" : "false");
        }

        const show = chosen === "" ||
                     chosen === category ||
                     (chosen === "Bookmarked" && isBookmarked);

        card.style.display = show ? "" : "none";
        if (show) visibleCount += 1;
    });

    if (chosen === "Bookmarked" && visibleCount === 0) {
        showMsg("guide-message", "No bookmarked tips yet.");
    } else if ($("guide-message") && $("guide-message").textContent === "No bookmarked tips yet.") {
        showMsg("guide-message", "");
    }
}

async function toggleBookmark(title, buttonEl) {
    const user = getCurrentUser();
    if (!user || !user.email) {
        showMsg("guide-message", "Please login to save bookmarks.");
        return;
    }

    const cleanTitle = normalizeTitle(title);
    const currentLocal = readLocalBookmarks(user.email);
    const buttonSaysBookmarked = buttonEl ? normalizeTitle(buttonEl.textContent) === "Bookmarked" : false;
    const wasBookmarked = currentLocal.includes(cleanTitle) || buttonSaysBookmarked;
    const nextState = !wasBookmarked;

    const optimistic = nextState
        ? [...new Set([...currentLocal, cleanTitle])]
        : currentLocal.filter(t => t !== cleanTitle);

    if (buttonEl) {
        buttonEl.textContent = nextState ? "Bookmarked" : "Bookmark";
        buttonEl.setAttribute("aria-pressed", nextState ? "true" : "false");
    }

    writeLocalBookmarks(user.email, optimistic);
    applyTipsUI($("filter-tip-category") ? $("filter-tip-category").value : "", optimistic);
    showMsg("guide-message", nextState ? "Bookmarked tip." : "Removed bookmark.");

    try {
        const res = await fetch(`${API}/bookmarks/toggle`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: user.email, title: cleanTitle })
        });

        if (res.ok) {
            const data = await res.json().catch(() => null);
            const serverList = extractBookmarksPayload(data);
            if (serverList) {
                const merged = nextState
                    ? [...new Set([...serverList, cleanTitle])]
                    : serverList.filter(t => t !== cleanTitle);
                writeLocalBookmarks(user.email, merged);
                applyTipsUI($("filter-tip-category") ? $("filter-tip-category").value : "", merged);
            }
        }
    } catch {
        // Keep optimistic local bookmarks when offline or unreachable
    }
}

async function showTips() {
    const chosen = $("filter-tip-category") ? $("filter-tip-category").value : "";
    const bookmarks = await getBookmarks();
    applyTipsUI(chosen, bookmarks);
}

function setupAdminPage() {
    const user = getCurrentUser();

    if (!user || user.role !== "admin") {
        $("admin-content").style.display = "none";
        $("admin-blocked").style.display = "block";
        return;
    }

    showAdminReports();
    showAdminAdvisories();

    $("advisory-form").onsubmit = async function (e) {
        e.preventDefault();
        const editId = $("advisory-edit-id").value;
        const type = $("advisory-type") ? normalizeAdvisoryType($("advisory-type").value) : "published";
        const title = $("advisory-title").value.trim();
        const content = $("advisory-content").value.trim();

        try {
            const res = await fetch(`${API}/advisories`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: editId ? Number(editId) : null,
                    type,
                    title,
                    content
                })
            });

            if (!res.ok) {
                showMsg("advisory-message", "Could not save advisory.");
                return;
            }

            showMsg("advisory-message", editId !== "" ? "Advisory updated." : "Advisory published.");
            resetAdvisoryForm();
            cachedPublishedAdvisories = null;
            publishedAdvisoriesFailed = false;
            await showAdminAdvisories();
        } catch {
            showMsg("advisory-message", "Cannot reach the server.");
        }
    };

    $("advisory-cancel-btn").onclick = resetAdvisoryForm;
}

async function showAdminReports() {
    try {
        const [statsRes, reportsRes] = await Promise.all([
            fetch(`${API}/stats`),
            fetch(`${API}/reports`)
        ]);
        const stats = await statsRes.json();
        const reports = await reportsRes.json();

        $("total-reports").textContent = stats.totalReports;
        $("total-users").textContent = stats.totalUsers;
        $("outage-areas").textContent = stats.outageAreas;

        let html = "";
        reports.forEach(r => {
            html += `
                <div class="card">
                    <h3>${escapeHtml(r.area)} (${escapeHtml(r.status)})</h3>
                    <p>${escapeHtml(r.notes)}</p>
                    <div class="admin-card-actions">
                        <button onclick="verifyReport(${r.id})" ${r.verified ? "disabled" : ""}>
                            ${r.verified ? "Verified" : "Verify"}
                        </button>
                        <button onclick="removeReport(${r.id})">Remove</button>
                    </div>
                </div>`;
        });

        $("admin-reports").innerHTML = html || "<p>No reports to review.</p>";
    } catch {
        $("admin-reports").innerHTML = "<p>Could not load admin data.</p>";
    }
}

async function verifyReport(id) {
    try {
        const res = await fetch(`${API}/reports/${id}/verify`, { method: "PATCH" });
        if (!res.ok) return;
        await showAdminReports();
    } catch {
        showMsg("advisory-message", "Cannot reach the server.");
    }
}

async function removeReport(id) {
    try {
        const res = await fetch(`${API}/reports/${id}`, { method: "DELETE" });
        if (!res.ok) return;
        await showAdminReports();
    } catch {
        showMsg("advisory-message", "Cannot reach the server.");
    }
}

async function showAdminAdvisories() {
    try {
        const res = await fetch(`${API}/advisories`);
        const advisories = await res.json();

        let html = "";
        advisories.forEach(a => {
            const type = normalizeAdvisoryType(a.type);
            const badgeLabel = type === "official" ? "Official" : "Published";
            html += `
                <div class="card">
                    <h3>${escapeHtml(a.title)} <span class="advisory-badge${type === "published" ? " advisory-badge--published" : ""}">${badgeLabel}</span></h3>
                    <p>${escapeHtml(a.content)}</p>
                    <div class="admin-card-actions">
                        <button onclick="editAdvisory(${a.id}, '${encodeArg(a.title)}', '${encodeArg(a.content)}', '${type}')">Edit</button>
                        <button onclick="deleteAdvisory(${a.id})">Remove</button>
                    </div>
                </div>`;
        });
        $("advisory-list").innerHTML = html || "<p>No advisories published yet.</p>";
    } catch {
        $("advisory-list").innerHTML = "<p>Could not load advisories.</p>";
    }
}

async function deleteAdvisory(id) {
    try {
        const res = await fetch(`${API}/advisories/${id}`, { method: "DELETE" });
        if (!res.ok) {
            showMsg("advisory-message", "Could not remove advisory.");
            return;
        }

        if (String($("advisory-edit-id").value) === String(id)) {
            resetAdvisoryForm();
        }

        cachedPublishedAdvisories = null;
        publishedAdvisoriesFailed = false;
        showMsg("advisory-message", "Advisory removed.");
        await showAdminAdvisories();
    } catch {
        showMsg("advisory-message", "Cannot reach the server.");
    }
}

function editAdvisory(id, encodedTitle, encodedContent, type = "published") {
    $("advisory-edit-id").value = id;
    if ($("advisory-type")) {
        $("advisory-type").value = normalizeAdvisoryType(type);
    }
    $("advisory-title").value = decodeURIComponent(encodedTitle);
    $("advisory-content").value = decodeURIComponent(encodedContent);
    $("advisory-form-heading").textContent = "Edit advisory";
    $("advisory-submit-btn").textContent = "Save";
    $("advisory-cancel-btn").style.display = "inline-block";
}

function resetAdvisoryForm() {
    $("advisory-form").reset();
    $("advisory-edit-id").value = "";
    if ($("advisory-type")) {
        $("advisory-type").value = "published";
    }
    $("advisory-form-heading").textContent = "Publish advisory";
    $("advisory-submit-btn").textContent = "Publish";
    $("advisory-cancel-btn").style.display = "none";
}

setupLogout();
if ($("register-form")) setupAuthPage();
if ($("profile-form")) setupDashboard();
if ($("report-form")) setupReportsPage();
if ($("admin-content")) setupAdminPage();

const API = "https://gridwatch-gh-backend-fyly.onrender.com/api";

const DEMO_ADMIN = {
    id: 0,
    name: "GridWatch Admin",
    email: "admin@gridwatch.gh",
    location: "Accra",
    backup: "Solar",
    role: "admin"
};

let cachedPublishedAdvisories = null;
let publishedAdvisoriesFailed = false;

function $(id) {
    return document.getElementById(id);
}

function showMsg(id, text) {
    if ($(id)) {$(id).textContent = text;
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

function goToHomePage(user) {
    location.href = user.role === "admin" ? "admin.html" : "dashboard.html";
}

function logoutUser() {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("authToken");
    sessionStorage.removeItem("currentUser");
    sessionStorage.removeItem("authToken");
    location.href = "index.html";
}

function setupLogout() {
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

    const isProtectedPage = Boolean($("profile-form") \vert{}\vert{} $("admin-content"));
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
    $("register-form").onsubmit = async function (e) {
        e.preventDefault();

        try {
            const res = await fetch(`${API}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: $("reg-name").value.trim(),
                    email: $("reg-email").value.trim().toLowerCase(),
                    password: $("reg-password").value,
                    location: $("reg-location").value.trim(),
                    backup: $("reg-backup").value
                })
            });

            const data = await res.json();
            if (!res.ok) {
                showMsg("auth-message", data.error || "Registration failed.");
                return;
            }

            setCurrentUser(data);
            goToHomePage(data);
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

            showMsg("auth-message", data.error || "Invalid login details.");
        } catch {
            if (email === DEMO_ADMIN.email && password === "admin123") {
                setCurrentUser(DEMO_ADMIN);
                goToHomePage(DEMO_ADMIN);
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
    $("profile-location").value = userLocation;
    $("profile-backup").value = userBackup;

    if (user.role !== "admin" && $("nav-admin-link")) {
        $("nav-admin-link").style.display = "none";
    }

    await showAreaSummary(userLocation);
    updateBackupRuntimeEstimate(userBackup);

    if ($("live-feed-filter")) {
        $("live-feed-filter").onchange = () =>

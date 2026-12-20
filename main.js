const API = "https://gridwatch-gh-backend-fyly.onrender.com/api";

// Shortcut for document.getElementById
function $(id) {
    return document.getElementById(id);
}

// Show a message inside the element with this id
function showMsg(id, text) {
    if ($(id)) {
        $(id).textContent = text;
    }
}

// Prevent HTML injection in rendered cards
function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Safe encode for inline onclick attributes (handles apostrophes)
function encodeArg(value) {
    return encodeURIComponent(String(value ?? "")).replace(/'/g, "%27");
}

// Get the logged-in user (or null if nobody is logged in)
function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("currentUser"));
    } catch {
        return null;
    }
}

// Save the logged-in user in browser storage
function setCurrentUser(user) {
    localStorage.setItem("currentUser", JSON.stringify(user));
}

// Send a user to their page: admins to admin.html, everyone else to dashboard.html
function goToHomePage(user) {
    location.href = user.role === "admin" ? "admin.html" : "dashboard.html";
}

function setupLogout() {
    $("logout-link").onclick = function (e) {
        e.preventDefault();
        localStorage.removeItem("currentUser");
        location.href = "index.html";
    };
}

function setupAuthPage() {
    // Register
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

    // Login
    $("login-form").onsubmit = async function (e) {
        e.preventDefault();

        try {
            const res = await fetch(`${API}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: $("login-email").value.trim().toLowerCase(),
                    password: $("login-password").value
                })
            });

            const data = await res.json();
            if (!res.ok) {
                showMsg("auth-message", data.error || "Invalid login details.");
                return;
            }

            setCurrentUser(data);
            goToHomePage(data);
        } catch {
            showMsg("auth-message", "Cannot reach the server.");
        }
    };

    // Reset password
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

    $("welcome-message").textContent = "Welcome, " + user.name;
    $("profile-name").value = user.name;
    $("profile-email").value = user.email;
    $("profile-location").value = user.location;
    $("profile-backup").value = user.backup;

    if (user.role !== "admin" && $("nav-admin-link")) {
        $("nav-admin-link").style.display = "none";
    }

    await showAreaSummary(user.location);

    // Save profile
    $("profile-form").onsubmit = async function (e) {
        e.preventDefault();

        try {
            const res = await fetch(`${API}/profile`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: user.email,
                    name: $("profile-name").value.trim(),
                    location: $("profile-location").value.trim(),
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
            $("welcome-message").textContent = "Welcome, " + user.name;
            showMsg("profile-message", "Profile saved.");
            await showAreaSummary(user.location);
        } catch {
            showMsg("profile-message", "Cannot reach the server.");
        }
    };

    // Change password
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

// Show the report numbers for the user's area
async function showAreaSummary(area) {
    try {
        const res = await fetch(`${API}/reports?area=${encodeURIComponent(area)}`);
        const allReports = await res.json();
        const matches = allReports.filter(r => r.area.toLowerCase() === area.toLowerCase());
        const outages = matches.filter(r => r.status === "Outage");

        $("user-area-title").textContent = area;
        $("area-total-count").textContent = matches.length;
        $("area-outage-count").textContent = outages.length;
        $("area-latest-status").textContent = matches.length > 0 ? matches[0].status : "None";

        let html = "";
        matches.slice(0, 3).forEach(r => {
            html += `<div class="card"><h3>${escapeHtml(r.status)}</h3><p>${escapeHtml(r.notes)}</p><p>${escapeHtml(r.time)}</p></div>`;
        });
        $("area-recent-list").innerHTML = html || "<p>No recent reports for this area.</p>";
    } catch {
        $("area-recent-list").innerHTML = "<p>Could not load area summary.</p>";
    }
}

function setupReportsPage() {
    // Post a report
    $("report-form").onsubmit = async function (e) {
        e.preventDefault();
        const user = getCurrentUser();

        try {
            const res = await fetch(`${API}/reports`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    area: $("report-area").value.trim(),
                    status: $("report-status").value,
                    notes: $("report-notes").value.trim() || "No notes.",
                    reporter: user ? user.name : "Community member"
                })
            });

            if (!res.ok) {
                showMsg("report-message", "Could not post report.");
                return;
            }

            $("report-form").reset();
            showMsg("report-message", "Report posted.");
            await showReports();
        } catch {
            showMsg("report-message", "Cannot reach the server.");
        }
    };

    // Update the list whenever a search or filter changes
    $("search-area").oninput = showReports;
    $("filter-status").onchange = showReports;
    $("sort-recency").onchange = showReports;
    $("filter-tip-category").onchange = showTips;

    // Clear button
    $("clear-filters").onclick = function () {
        $("search-area").value = "";
        $("filter-status").value = "";
        $("sort-recency").value = "newest";
        showReports();
    };

    // Bookmark buttons on the tips
    document.querySelectorAll("#tips-list .card").forEach(card => {
        const title = card.querySelector("h3").textContent;
        card.querySelector(".bookmark-btn").onclick = function () {
            toggleBookmark(title);
        };
    });

    showReports();
    showAdvisories();
    showTips();
}

// Show the reports that match the search and filters
async function showReports() {
    const search = encodeURIComponent($("search-area").value.trim());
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

// Add 1 to a report's confirm count
async function confirmReport(id) {
    try {
        const res = await fetch(`${API}/reports/${id}/confirm`, { method: "POST" });
        if (!res.ok) return;
        await showReports();
    } catch {
        showMsg("report-message", "Cannot reach the server.");
    }
}

// Show the official advisories
async function showAdvisories() {
    try {
        const res = await fetch(`${API}/advisories`);
        const advisories = await res.json();

        let html = "";
        advisories.forEach(a => {
            html += `<div class="card"><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.content)}</p></div>`;
        });
        $("public-advisory-list").innerHTML = html || 
            "<p>1.<b> Protect Your Appliances from Power Surges</b> : Unplug sensitive electronics such as televisions, laptops and refrigerators during power outages. Use quality surge protectors to reduce the risk of damage when electricity returns.<br><br>2. <b>Switch Off Appliances During Outages </b> : Switch off lights and appliances when power goes off. This helps prevent unexpected operation and reduces the load when electricity is restored.<br><br>3.<b> Maintain Your Backup Batteries </b>: Avoid overcharging batteries and follow the manufacturer's charging instructions. Keep batteries in a cool, dry and well-ventilated location.</p>";
    } catch {
        $("public-advisory-list").innerHTML = "<p>Could not load advisories.</p>";
    }
}

async function getBookmarks() {
    const user = getCurrentUser();
    if (!user) return [];

    try {
        const res = await fetch(`${API}/bookmarks?email=${encodeURIComponent(user.email)}`);
        if (!res.ok) return [];
        return await res.json();
    } catch {
        return [];
    }
}

// Add or remove a tip from the bookmarks
async function toggleBookmark(title) {
    const user = getCurrentUser();
    if (!user) {
        showMsg("guide-message", "Please login to save bookmarks.");
        return;
    }

    try {
        const bookmarks = await getBookmarks();
        const isBookmarked = bookmarks.includes(title);

        const res = await fetch(`${API}/bookmarks/toggle`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: user.email, title })
        });

        if (!res.ok) {
            showMsg("guide-message", "Could not update bookmark.");
            return;
        }

        showMsg("guide-message", isBookmarked ? "Removed bookmark." : "Bookmarked tip.");
        await showTips();
    } catch {
        showMsg("guide-message", "Cannot reach the server.");
    }
}

// Show or hide each tip based on the filter, and update the bookmark buttons
async function showTips() {
    const chosen = $("filter-tip-category").value;
    const bookmarks = await getBookmarks();

    document.querySelectorAll("#tips-list .card").forEach(card => {
        const category = card.querySelector("strong").textContent;
        const title = card.querySelector("h3").textContent;
        const isBookmarked = bookmarks.includes(title);

        card.querySelector(".bookmark-btn").textContent = isBookmarked ? "Bookmarked" : "Bookmark";

        const show = chosen === "" ||
                     chosen === category ||
                     (chosen === "Bookmarked" && isBookmarked);

        card.style.display = show ? "" : "none";
    });
}

function setupAdminPage() {
    const user = getCurrentUser();

    // Only admins can see this page
    if (!user || user.role !== "admin") {
        $("admin-content").style.display = "none";
        $("admin-blocked").style.display = "block";
        return;
    }

    showAdminReports();
    showAdminAdvisories();

    // Publish or save an advisory
    $("advisory-form").onsubmit = async function (e) {
        e.preventDefault();
        const editId = $("advisory-edit-id").value;
        const title = $("advisory-title").value.trim();
        const content = $("advisory-content").value.trim();

        try {
            const res = await fetch(`${API}/advisories`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: editId ? Number(editId) : null,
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
            await showAdminAdvisories();
        } catch {
            showMsg("advisory-message", "Cannot reach the server.");
        }
    };

    $("advisory-cancel-btn").onclick = resetAdvisoryForm;
}

// Show the numbers and the list of reports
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
                    <button onclick="verifyReport(${r.id})" ${r.verified ? "disabled" : ""}>
                        ${r.verified ? "Verified" : "Verify"}
                    </button>
                    <button onclick="removeReport(${r.id})">Remove</button>
                </div>`;
        });

        $("admin-reports").innerHTML = html || "<p>No reports to review.</p>";
    } catch {
        $("admin-reports").innerHTML = "<p>Could not load admin data.</p>";
    }
}

// Mark a report as verified
async function verifyReport(id) {
    try {
        const res = await fetch(`${API}/reports/${id}/verify`, { method: "PATCH" });
        if (!res.ok) return;
        await showAdminReports();
    } catch {
        showMsg("advisory-message", "Cannot reach the server.");
    }
}

// Delete a report
async function removeReport(id) {
    try {
        const res = await fetch(`${API}/reports/${id}`, { method: "DELETE" });
        if (!res.ok) return;
        await showAdminReports();
    } catch {
        showMsg("advisory-message", "Cannot reach the server.");
    }
}

// Show the list of advisories with Edit buttons
async function showAdminAdvisories() {
    try {
        const res = await fetch(`${API}/advisories`);
        const advisories = await res.json();

        let html = "";
        advisories.forEach(a => {
            html += `
                <div class="card">
                    <h3>${escapeHtml(a.title)}</h3>
                    <p>${escapeHtml(a.content)}</p>
                    <button onclick="editAdvisory(${a.id}, '${encodeArg(a.title)}', '${encodeArg(a.content)}')">Edit</button>
                </div>`;
        });
        $("advisory-list").innerHTML = html;
    } catch {
        $("advisory-list").innerHTML = "<p>Could not load advisories.</p>";
    }
}

// Put an advisory into the form so it can be edited
function editAdvisory(id, encodedTitle, encodedContent) {
    $("advisory-edit-id").value = id;
    $("advisory-title").value = decodeURIComponent(encodedTitle);
    $("advisory-content").value = decodeURIComponent(encodedContent);
    $("advisory-form-heading").textContent = "Edit advisory";
    $("advisory-submit-btn").textContent = "Save";
    $("advisory-cancel-btn").style.display = "inline-block";
}

// Put the advisory form back to "Publish" mode
function resetAdvisoryForm() {
    $("advisory-form").reset();
    $("advisory-edit-id").value = "";
    $("advisory-form-heading").textContent = "Publish advisory";
    $("advisory-submit-btn").textContent = "Publish";
    $("advisory-cancel-btn").style.display = "none";
}

if ($("logout-link")) setupLogout();
if ($("register-form")) setupAuthPage();
if ($("profile-form")) setupDashboard();
if ($("report-form")) setupReportsPage();
if ($("admin-content")) setupAdminPage();

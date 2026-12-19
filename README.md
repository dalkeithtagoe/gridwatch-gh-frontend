# GridWatch GH — Frontend

## Project Name & Overview
**GridWatch GH (Frontend)** is the user interface for the GridWatch GH Community Power Outage Log & Backup Planner. Built with semantic HTML, CSS (`css/style.css`), and vanilla JavaScript (`js/main.js`), it lets residents, students, and small businesses in Ghana:
- Register, log in, and reset passwords (`auth.html`)
- Manage location profiles and backup power setups (`dashboard.html`) and view area summaries
- Post, search, filter, sort, and confirm live power status reports (`reports.html`)
- Filter and bookmark safety & energy-saving tips and read official advisories (`reports.html`)
- Access a role-restricted admin panel for metrics, report moderation, and advisories (`admin.html`)

## Deployment Links
- **Frontend (GitHub Pages):** `https://<your-username>.github.io/<frontend-repo-name>/`
- **Backend API (Render):** `https://<your-render-service>.onrender.com/api`
- **Frontend GitHub Repository:** `https://github.com/<your-username>/<frontend-repo-name>`
- **Backend GitHub Repository:** `https://github.com/<your-username>/<backend-repo-name>`

## Login Details
- **Demo Admin Account:** Username: `admin@gridwatch.gh` | Password: `admin123`
- **Standard User Account:** Register on `auth.html` (or use `testuser@example.com` | `password123` if seeded in your database).

## Feature Checklist
- ✅ Accounts & location profiles (register, login, password reset, edit city/suburb & backup setup)
- ✅ Outage & power status feed (area, status, notes/duration, timestamp, search, filter, recency sort)
- ✅ Community advisories, tips & verification (confirm/upvote reports, filter/bookmark tips, area summary)
- ✅ Admin moderation & insights UI (role gate, verify/remove reports, publish/edit advisories, metrics)

## Installation Instructions (Local)
1. Clone the frontend repository:
   ```bash
   git clone https://github.com/<your-username>/<frontend-repo-name>.git
   cd <frontend-repo-name>
   ```
2. Set the backend API URL in `js/main.js`:
   - Local development: `const API = "http://localhost:3000/api";`
   - Deployed backend: `const API = "https://<your-render-service>.onrender.com/api";`
3. Open `index.html` using a local static server (such as VS Code **Live Server**).

## AI Accountability & Attribution Log
| AI Tool | Tasks Assisted | Modified / Verified by Me |
| :--- | :--- | :--- |
| Chat / Code Assistant | Wiring `fetch` calls in `js/main.js`, adding `adminHeaders()` (`x-user-email`) for protected admin actions, and structuring the README | Verified every element ID against `index.html`, `auth.html`, `dashboard.html`, `reports.html`, and `admin.html`, and tested login/logout redirects |
| Chat / Code Assistant | Escaping dynamic report/advisory text (`escapeHtml`, `encodeArg`) and keeping card layouts aligned with `css/style.css` | Confirmed apostrophes in advisory titles edit cleanly and checked mobile/desktop card grids |
| Chat / Code Assistant | Drafting feature checklist items and local/GitHub Pages setup steps | Replaced placeholder repo/Render URLs and verified live requests against the Render backend |

**Personal Reflection:** Keeping the frontend free of build tools made hosting on GitHub Pages simple, and my key design choice was hiding admin controls in the UI while also forwarding the user's email in `x-user-email` for backend role checks. I verified both standard-member and admin sessions end-to-end so unauthorized users cannot moderate reports.

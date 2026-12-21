# GridWatch GH — Frontend

## Project Overview
GridWatch GH is a community website for tracking power outages ("dumsor"), voltage drops, and provide backup power setups in Ghana as well as allow users share safety and energy tips. On the frontend, people can create an account, save their neighborhood and backup option (like solar, inverter, power bank, or none), post live power updates, search and confirm reports, bookmark safety tips, and let admins review reports and add advisory information. Built with semantic HTML, CSS (`style.css`), and basic JavaScript (`main.js`), the website has five distinct webpages with the following functional requirements:
- Register, log in, log out and reset passwords (`auth.html`)
- Manage location profiles and backup power setups (`dashboard.html`) and view area summaries
- Post, search, filter, sort, and confirm live power status reports (`reports.html`)
- Filter and bookmark safety & energy-saving tips and read official advisories (`reports.html`)
- Access a role-restricted admin panel for metrics, report moderation, and advisories (`admin.html`)

## Live Links & Repositories
- **Website (GitHub Pages):** `https://dalkeithtagoe.github.io/gridwatch-gh-frontend`
- **API Server (Render):** `https://gridwatch-gh-backend-fyly.onrender.com/api`
- **Frontend Code (GitHub):** `https://github.com/dalkeithtagoe/gridwatch-gh-frontend.git`

## Test Login Details
- **Admin Login:** Username: `admin@gridwatch.gh` | Password: `admin123`
- **Test User login:** Username: `testuser@example.com` | 
Password: `password123`
- **Regular User Login:** Sign up on the Account page with your `email` and `password`. Use the same `credentials` to log in

## Feature Checklist
- ✅ Sign up, sign in, and reset a forgotten password.
- ✅ Edit your area and backup power setup, and view a summary for your area.
- ✅ Post live power updates and filter them by area, status, or time.
- ✅ Confirm reports from neighbors, read official warnings, and bookmark safety tips.
- ✅ Admin screen to see counts, verify or delete reports, and publish warnings.

## How to Run on Your Computer
1. Download or clone the frontend code and open the folder.
2. In `main.js`, make sure `API` points to your backend (`http://localhost:3000/api` for local testing, or my Render link for live hosting).
3. Open `index.html` using a local web server extension (like Live Server in VS Code).

## AI Accountability & Attribution Log
| AI Tool | What It Helped With | What I Checked or Changed |
| :--- | :--- | :--- |
| Claude / Gemini | Connecting the forms and buttons in `main.js` to the backend API | Checked every button and form ID against the HTML pages and tested logging in and out |
| Claude / Gemini | Helped in maintaining site responsivity and maintaining consistent page layout using grids, flex-box and media queries | Tested editing warnings with apostrophes and checked how cards look on phone and desktop screens |
| Claude / Gemini | Helped provide a template for writing the readme file and developing the website overall. | Validated and tested GitHub and Render links and tested the live website against the server |

**Personal Reflection:** Keeping the website as basic HTML, CSS, and JavaScript made it easy to host on GitHub Pages without extra frameworks like React and Tailwind. I chose to hide admin buttons for regular users and also send the user's email with admin requests so the server can double-check permissions.

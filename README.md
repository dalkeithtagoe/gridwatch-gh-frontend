# GridWatch GH — Frontend

## Project Overview
GridWatch GH is a community website for tracking power outages ("dumsor"), voltage drops, and provide backup power setups in Ghana as well as allow users share safety and energy tips. On the frontend, people can create an account, save their neighborhood and backup option (like solar, inverter, power bank, or none), post live power updates, search and confirm reports, bookmark safety tips, and let admins review reports and post warnings. Built with semantic HTML, CSS (`style.css`), and basic JavaScript (`main.js`), the website has five html webpages with the following functional requirements:
- Register, log in, and reset passwords (`auth.html`)
- Manage location profiles and backup power setups (`dashboard.html`) and view area summaries
- Post, search, filter, sort, and confirm live power status reports (`reports.html`)
- Filter and bookmark safety & energy-saving tips and read official advisories (`reports.html`)
- Access a role-restricted admin panel for metrics, report moderation, and advisories (`admin.html`)

## Live Links & Repositories
- **Website (GitHub Pages):** `https://<your-username>.github.io/<frontend-repo-name>/`
- **API Server (Render):** `https://<your-render-service>.onrender.com/api`
- **Frontend Code (GitHub):** `https://github.com/<your-username>/<frontend-repo-name>`
- **Backend Code (GitHub):** `https://github.com/<your-username>/<backend-repo-name>`

## Test Login Details
- **Admin Login:** Username: `admin@gridwatch.gh` | Password: `admin123`
- **Regular User Login:** Sign up on the Account page (or use `testuser@example.com` | `password123` if already added to the database).

## Feature Checklist
- Sign up, sign in, and reset a forgotten password
- Edit your area and backup power setup, and view a summary for your area
- Post live power updates and filter them by area, status, or time
- Confirm reports from neighbors, read official warnings, and bookmark safety tips
- Admin screen to see counts, verify or delete reports, and publish warnings

## How to Run on Your Computer
1. Download or clone the frontend code and open the folder.
2. In `main.js`, make sure `API` points to your backend (`http://localhost:3000/api` for local testing, or your Render link for the live site).
3. Open `index.html` using a local web server extension (like Live Server in VS Code).

## AI Accountability & Attribution Log
| AI Tool | What It Helped With | What I Checked or Changed |
| :--- | :--- | :--- |
| Chat / Code Assistant | Connecting the forms and buttons in `main.js` to the backend API | Checked every button and form ID against the HTML pages and tested logging in and out |
| Chat / Code Assistant | Helped in maintaining site responsivity and maintaining consistent page layout using grids, flex-box and media queries | Tested editing warnings with apostrophes and checked how cards look on phone and desktop screens |
| Chat / Code Assistant | Helped provide a template for writing the readme file and developing the website overall. | Filled in the GitHub and Render links and tested the live website against the server |

**Personal Reflection:** Keeping the website as plain HTML, CSS, and JavaScript made it easy to host on GitHub Pages without extra frameworks like React and Tailwind. I chose to hide admin buttons for regular users and also send the user's email with admin requests so the server can double-check permissions.

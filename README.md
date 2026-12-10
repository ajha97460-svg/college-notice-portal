# College Notice & Announcement Portal
IT Fest Hackathon 2026 - Topic 15

A centralized college notice website. Authorized admins publish notices; students find them easily.

## Features
- Admin login and notice publishing form (create, edit, delete)
- Categories: exam, event, general
- Search and date-wise (monthly) archive
- Important notice highlighting (pinned to the top)
- Notice details page

## Setup and run
Requires Node.js 22.5+ (uses the built-in `node:sqlite`).

```
npm install
npm run seed     # optional: sample notices
npm start        # http://localhost:3000
```
Admin login (demo): `admin` / `admin123`. Override with `ADMIN_USER` and `ADMIN_PASS`.

## Third-party libraries
- express: web server and routing

## Team and ownership
| Member | Part owned |
|---|---|
| TBD | TBD |

## AI disclosure
AI tool used: Claude (via the YourQuantix assistant). Every AI-assisted part was reviewed, run and tested by the team.

| Task | AI used for | Files / modules |
|---|---|---|
| Project setup | Suggested structure and stack | package.json, .gitignore |
| Database and REST API | Drafted SQLite schema, API routes, password hashing; team to review | db.js, server.js, seed.js |
| Student and admin pages | Drafted HTML/CSS/JS pages; team to review | public/*.html, public/*.js, public/style.css |

## What we would improve
- Email or push notifications, file attachments, multiple admin roles

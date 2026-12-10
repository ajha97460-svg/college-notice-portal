# College Notice & Announcement Portal
IT Fest Hackathon 2026 - Topic 15

A centralized college notice website. Authorized admins publish notices; students find them easily.

## Features
- Staff login and notice publishing form (create, edit, delete)
- Optional attachment on a notice: PDF, PNG, JPG or WebP up to 5 MB (checked by file content), image preview on the details page
- Optional notice date (shown on the notice and used for the archive)
- Accounts with roles: admin (everything, manages accounts) and staff/teacher (publishes and edits only their own notices)
- Categories: exam, event, general
- Search and date-wise (monthly) archive
- Important notice highlighting (pinned to the top)
- Notice details page (with copy-link and print)
- Targeting by department and semester, optional expiry date (hidden from students after it)
- 'New' badge for recent notices a student has not opened, view counts for admins
- Pagination, loading and error messages, mobile-friendly layout
- Login rate limit (5 failed attempts locks the IP for 10 minutes)

## Setup and run
Requires Node.js 22.5+ (uses the built-in `node:sqlite`).

```
npm install
npm run seed     # optional: sample notices
npm start        # http://localhost:3000
```
Run the API tests with 
pm test.
Demo logins: admin dmin / dmin123 (override with ADMIN_USER and ADMIN_PASS) and staff 	eacher / 	eacher123 (created by 
pm run seed). Change these before any real use.
Uploaded files are stored in the uploads/ folder and the database is the file 
otices.db (neither is committed to git).

## Third-party libraries
- express: web server and routing

## Diagrams
Use case, DFD (level 0 and 1), ER, class, sequence, activity and architecture diagrams are in [docs/DIAGRAMS.md](docs/DIAGRAMS.md).

## Pitch
Slides: [docs/slides/College-Notice-Portal-Pitch.pptx](docs/slides/College-Notice-Portal-Pitch.pptx). Demo script and judge Q&A: [docs/slides/DEMO_AND_QA.md](docs/slides/DEMO_AND_QA.md).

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
| Expiry, targeting, pagination, rate limit, view counts | Drafted code and API tests; team to review | server.js, db.js, test/api.test.js |
| Research on improvements | Web research on notice board features | (no code) |
| File attachments, notice date, staff roles | Drafted code, API tests and a browser test script; team to review | server.js, db.js, public/admin.html, public/notice.html, test/api.test.js |
| System diagrams | Drafted the diagram sources (Mermaid) and rendered images; team to review against the code | docs/DIAGRAMS.md, docs/diagrams/* |
| Pitch slides, demo script, Q&A prep | Drafted the slide deck and speaking notes; team to review and adapt | docs/slides/* |

## What we would improve
- Email or push notifications, file attachments, multiple admin roles

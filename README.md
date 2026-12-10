# College Notice & Announcement Portal
IT Fest Hackathon 2026 - Topic 15

A centralized college notice website. Staff publish notices; students find them easily, with or without an account.

## Features
The five features required by the topic:
1. **Notice publishing form / admin page**: login-protected dashboard with a "+ Add notice" button, create, edit and delete.
2. **Categories**: exam, event, general (filter tabs).
3. **Search and date-wise archive**: keyword search and a month archive.
4. **Important notice highlighting**: important notices are pinned to the top in a different colour with an "Important" tag.
5. **Notice details page**: full text, date, category, audience, attachment, copy link, print.

Additional features:
- Optional attachment on a notice (PDF, PNG, JPG or WebP, up to 5 MB, checked by file content) and an optional notice date.
- Accounts with roles: **admin** (everything, manages staff and students) and **staff/teacher** (publishes, edits and deletes only their own notices).
- Dashboard summary cards (live, important, expired, views, per category) and "students who read this" counts.
- **Student accounts** for college members: register with a college registration code, then see notices for their own department and semester, with unread tracking on every device. Reading notices without an account still works.
- Targeting by department and semester, optional expiry date (hidden from students after it).
- Notifications without any login: browser push notifications (students choose category, department and semester), a "new since your last visit" banner, an RSS feed at `/feed.xml`, and a Share on WhatsApp button.
- Pagination, loading and error messages, mobile-friendly layout.
- Login rate limit (5 failed attempts locks the IP for 10 minutes), hashed passwords, escaped output, prepared SQL statements.

## Setup and run
Requires **Node.js 22.13 or newer** (it uses the built-in `node:sqlite`; developed and tested on Node 26).

```
npm install
npm run seed     # sample notices and demo accounts
npm start        # http://localhost:3000
```

Run the automated API tests with `npm test`.

Demo accounts created by `npm run seed` (for demonstration only; change them before any real use):

| Role | Where | Login |
|---|---|---|
| Admin | /admin.html | `admin` / `admin123` (override with `ADMIN_USER` and `ADMIN_PASS`) |
| Staff / teacher | /admin.html | `teacher` / `teacher123` |
| Student | /student.html | `BCA-001` / `student123` |

New students register at /student.html with the college registration code, which is `college2026` unless `STUDENT_CODE` is set. When `NODE_ENV=production`, the server refuses to start without `ADMIN_PASS` and `STUDENT_CODE`.

The database is the file `notices.db` and uploads go in `uploads/`. Browser push keys are generated on first start and saved in `vapid.json`. None of these are committed to git. Delete `notices.db` and run `npm run seed` to reset the data.

## Third-party libraries
- **express**: web server and routing
- **web-push**: sends browser push notifications (the push integration was built during the event)

Built-in Node.js modules are used for everything else (`node:sqlite`, `node:crypto`, `node:test`). The front end is plain HTML, CSS and JavaScript with no framework or UI kit.

## Diagrams and pitch
- Use case, DFD (level 0 and 1), ER, class, sequence, activity and architecture diagrams: [docs/DIAGRAMS.md](docs/DIAGRAMS.md)
- Slides: [docs/slides/College-Notice-Portal-Pitch-updated.pptx](docs/slides/College-Notice-Portal-Pitch-updated.pptx)
- Demo script and judge Q&A: [docs/slides/DEMO_AND_QA.md](docs/slides/DEMO_AND_QA.md)

## Team and ownership
| Member | Role and part owned |
|---|---|
| Ankit Kumar Jha (captain) | Led the project: chose the approach and features, gave all instructions to the AI assistant, decided what to keep, ran and tested the application. Owns the GitHub repository and the git history (all commits are made under his account). |
| TBD | TBD |
| TBD | TBD |
| TBD | TBD |

## AI disclosure
**AI tool used:** Claude (Anthropic), through the YourQuantix assistant.

**How it was used:** the team, led by captain Ankit Kumar Jha, chose the topic, decided the features, gave the instructions and made the decisions. Claude wrote most of the code, tests and documents in this repository from those instructions, suggested improvements and features, and did web research. The captain reviewed the results, ran the application and managed the git repository and its commits. This repository was **not** written by hand line by line. The team is responsible for understanding and explaining every part.

| Task | What AI did | Files / modules |
|---|---|---|
| Project setup and stack | Proposed the stack and structure | `package.json`, `.gitignore`, `README.md` |
| Database and REST API | Wrote the schema, routes, validation, password hashing | `db.js`, `server.js`, `seed.js` |
| Student pages | Wrote the home, details and search pages | `public/index.html`, `public/notice.html`, `public/common.js`, `public/style.css` |
| Admin pages and dashboard | Wrote login, publish/edit/delete, stats cards, staff and student lists | `public/admin.html`, `server.js` |
| Attachments, notice date, roles | Wrote upload checks, the date field and role rules | `server.js`, `db.js`, `public/admin.html`, `public/notice.html` |
| Notifications | Wrote push subscriptions, the service worker, banner, RSS, WhatsApp share | `push.js`, `match.js`, `public/push.js`, `public/sw.js`, `server.js` |
| Student accounts | Wrote registration, login, read tracking, personalised feed | `server.js`, `db.js`, `public/student.html`, `public/index.html` |
| Automated tests | Wrote the API tests | `test/api.test.js`, `test/push.test.js`, `test/student.test.js` |
| Diagrams | Wrote the Mermaid sources and rendered the images | `docs/DIAGRAMS.md`, `docs/diagrams/*` |
| Slides and speaking notes | Wrote the deck, demo script and Q&A | `docs/slides/*` |
| Research | Searched the web for notice-board features | no code |

**Tools used outside this repository** (not part of the delivered code): Mermaid CLI (diagram images), python-pptx (slide deck), and a throwaway browser-test script using puppeteer-core and Chrome (not committed).

**Other notes:** `.gitignore` was copied from a generic ignore-file template prepared before the event; it contains no project code. No code was copied from other projects.

## What we would improve
- Email and SMS alerts, a Nepali/English language switch
- Student ID verification against the college's records, and persistent sessions
- PostgreSQL for large colleges

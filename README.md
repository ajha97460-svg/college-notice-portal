# College Notice & Announcement Portal
Hackathon 2026 - Topic 15

A centralized college notice website. Staff publish notices; students find them easily, with or without an account. Students are also told about new notices without needing a login.

## Features
The five features required by the topic:
1. **Notice publishing form / admin page**: login-protected dashboard with a "+ Add notice" button, create, edit and delete.
2. **Categories**: exam, event, general (filter tabs and category tiles).
3. **Search and date-wise archive**: keyword search and a month archive.
4. **Important notice highlighting**: important notices are pinned to the top, coloured differently, tagged "Important" and shown in a scrolling ticker.
5. **Notice details page**: full text, date, category, audience, attachment, copy link, print, share on WhatsApp.

Additional features:
- Optional attachment on a notice (PDF, PNG, JPG or WebP, up to 5 MB, checked by file content) and an optional notice date.
- Accounts with roles: one **admin** (everything, manages staff and students) and any number of **staff/teacher** accounts that the admin adds (they publish, edit and delete only their own notices). The admin cannot add another admin.
- Admin dashboard: summary cards (live, important, expired, views, per category), "students who read this" counts, add and remove students, add and remove staff.
- **Student accounts** for college members: register with a college registration code (or be added by an admin), then see notices for their own department and semester, with unread tracking on every device. Reading notices without an account still works.
- Targeting by department and semester, optional expiry date (hidden from the main list after it, still reachable in the archive).
- Notifications without any login: browser push notifications (students choose category, department and semester), a "new since your last visit" banner, an RSS feed at `/feed.xml`, and a Share on WhatsApp button.
- **English and Nepali** on the student home page: one button switches all the wording, dates, error messages and the words on the floating 3D cards. The choice is remembered, and a browser set to Nepali starts in Nepali. Staff can add an optional Nepali title and details to every notice; the Nepali page shows those (and Nepali words are searchable), and falls back to the English text when there is none.
- Pagination, loading placeholders, error messages, mobile-friendly layout.
- Security: hashed passwords, 5-attempt login lock, 12-hour sessions, escaped output, prepared SQL statements, upload checks by content, security headers, no-store caching for login-bound pages.

## Architecture
```
Browser (HTML + CSS + JavaScript pages)
   |  fetch() JSON over HTTP
Express server (server.js + routes/ + lib/)  ->  routes, validation, roles, rate limit, uploads
   |            |
 db.js        push.js + match.js
 SQLite       web push to subscribed browsers
 notices.db   (VAPID keys in vapid.json)
 uploads/     attachment files
```

### Backend
| File | Responsibility |
|---|---|
| `server.js` (93 lines) | Sets the server up: security headers, request log, static pages, then connects the route files below. |
| `routes/auth.js` | Staff login, "who am I", logout. |
| `routes/students.js` | Student register, login, profile, read tracking; the admin's student list, add and remove. |
| `routes/staff.js` | Staff accounts (admin only; the admin can add staff only). |
| `routes/notices.js` | List, search, filter, archive, details, create, edit, delete. |
| `routes/uploads.js`, `routes/push.js`, `routes/feed.js`, `routes/stats.js` | Attachments, push subscriptions, the RSS feed, dashboard numbers. |
| `lib/config.js`, `lib/auth.js` | Settings; sessions, the 5-attempt login lock and the guards that check who may do what. |
| `lib/validate.js`, `lib/files.js` | Notice validation; upload type check by content and safe file names. |
| `db.js` | Opens the SQLite database, creates the tables (`notices`, `admins`, `students`, `notice_reads`, `push_subs`), adds missing columns on old databases, password hashing (scrypt). |
| `push.js`, `match.js` | Sends a browser push when a notice is published, only to subscribers whose choices match (category, department, semester). |
| `seed.js` | Sample notices and demo accounts. |
| `test/*.test.js` | 51 automated tests (`npm test`): auth, roles, validation, uploads, search, expiry, targeting, pagination, students, push, security. |

Roles are enforced on the server: visitors can only read, students can only read and track their own reading, staff can only change their own notices, and only admins manage accounts. A student token is never accepted by a staff route (this is tested).

### Frontend
| File | Responsibility |
|---|---|
| `public/index.html` | The earlier design, kept at `/classic`: hero with search and live numbers, important-notices ticker, category tiles with live counts, filter bar, notice grid, pagination, notifications panel, "how it works". |
| `public/new.html` | The student home page at `/` (also `/new.html`): one self-contained file with a fullscreen three.js scene (latest notices on a spiral around a crystal core), Day/Night mode, notice windows with shareable links (`#/notice/5`), student login and register windows, filters, archive and notifications. It uses the same server and API. Old notice links (RSS and push) redirect into its notice window. Staff pages stay in the classic site. |
| `public/i18n.js` | All English and Nepali wording in two lists, the date formatting (with Nepali month names), translation of the server's error messages, and the code that applies a language. One place to proofread the Nepali. |
| `public/notice.html`, `student.html`, `admin.html` | Notice details, student login and account page, staff login and dashboard (English only). |
| `public/common.js` | Shared code: API helper, header and footer, themes, scroll effects, 3D card tilt, category icons, logo helper. |
| `public/push.js`, `sw.js` | Browser side of push notifications and the service worker that shows them. |
| `public/style.css` | The whole design system: bundled font, six colour themes, layout, motion. |

### 3D design
- **Hero scene (`public/hero3d.js`, three.js):** a glowing crystal core in a turning wireframe, with your latest notices as glass cards orbiting it, orbit rings, drifting particles and a soft aurora behind it. The carousel turns by itself, follows the mouse, tilts as you scroll, slows down when you hover a card, and a click opens that notice. The notice texts are drawn from live data.
- **Safe fallback:** if a device has no WebGL, the page shows the college logo image instead. The animation pauses when the tab is hidden or the banner is off screen, and stays still for people who prefer reduced motion.
- **CSS 3D:** notice cards, category tiles, dashboard tiles and steps lean toward the mouse with a light glare, with raised icon tiles, pressable buttons, rise-in animations and a frosted-glass header.
- **Themes and readability:** six themes (Executive navy is the default, plus Emerald, Classic blue, Maroon and gold, Violet and Midnight). Every theme was checked for text contrast of at least 4.5:1.
- **Font and logo:** the font Plus Jakarta Sans is bundled with the project (no internet needed). The logo image `public/logo.png` was supplied by the team.

## Setup and run
Requires **Node.js 22.13 or newer** (it uses the built-in `node:sqlite`; developed and tested on Node 26).

```
npm install
npm run seed     # sample notices and demo accounts
npm start        # http://localhost:3000
```

Run the automated tests with `npm test`.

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
- **three** (three.js, MIT licence): draws the 3D hero scene. Served from this project's own `node_modules`, so no internet or CDN is needed.
- **@fontsource-variable/plus-jakarta-sans** (SIL Open Font Licence): the page font, also served locally.

Built-in Node.js modules are used for everything else (`node:sqlite`, `node:crypto`, `node:test`). The front end is plain HTML, CSS and JavaScript with no framework or UI kit.

## Known limits
- Sessions are kept in memory and end when the server restarts.
- Student IDs are not verified against a college database. Anyone with the registration code can register.
- Push notifications need `https://` or `localhost`, so they do not reach phones over plain local Wi-Fi.
- The 3D scene was checked with software rendering; check the motion on real hardware.
- Two admins editing the same notice: the last save wins.
- The Nepali wording (`public/i18n.js` and the Nepali text of the sample notices in `seed.js`) was written by the AI assistant and has **not yet been proofread by a native speaker**. Notices that staff publish show Nepali only if staff type the Nepali text; there is no automatic translation.
- Only the student home page has Nepali. The staff pages and the classic design are English only. Notices show in the language staff wrote them, and Nepali dates use the Gregorian calendar (not Bikram Sambat).

## Diagrams and pitch
- Use case, DFD (level 0 and 1), ER, class, sequence, activity and architecture diagrams: [docs/DIAGRAMS.md](docs/DIAGRAMS.md). The use case, ER and architecture diagrams were redrawn for the final app. The data-flow, class, sequence and activity diagrams were drawn earlier and do not yet show student accounts, push or the dashboard.
- Project report (Word, 12 pages): [docs/report/College-Notice-Portal-Project-Report.docx](docs/report/College-Notice-Portal-Project-Report.docx)
- Slides (15, with speaker notes and animation): [docs/slides/College-Notice-Portal-Pitch-FINAL.pptx](docs/slides/College-Notice-Portal-Pitch-FINAL.pptx)
- Demo script and short Q&A: [docs/slides/DEMO_AND_QA.md](docs/slides/DEMO_AND_QA.md)
- Full list of likely judges' questions with answers: [docs/JUDGES_QA.md](docs/JUDGES_QA.md)
- Every tool, library and technical term used, with plain definitions: [docs/TOOLS_AND_TERMS.md](docs/TOOLS_AND_TERMS.md)

## Team and ownership
| Member | Role |
|---|---|
| Ankit Kumar Jha (captain) | Led the project: chose the approach and features, gave the instructions to the AI assistant, decided what to keep, ran and tested the application, and manages the GitHub repository and the git history (commits are made under his account). Collects the bug reports and makes the updates. |
| Krishna Kumar Singh | Backend and database: tests and reports bugs in the server and the data. |
| Pralisha Bista | Pages and design (frontend): tests and reports bugs in the screens and on phones. |
| Nitisha Joshi | Testing and notifications: tests everything and reports bugs. |
| Bibak Dhami | Slides, diagrams and the demo talk: reports mismatches between the slides and the app. |

## AI disclosure
**AI tool used:** Claude (Anthropic), through the YourQuantix assistant.

**How it was used:** the team, led by captain Ankit Kumar Jha, chose the topic, decided the features, gave the instructions and made the decisions. Claude wrote most of the code, tests and documents in this repository from those instructions, suggested improvements and features, and did web research. The captain reviewed the results, ran the application and managed the git repository and its commits. This repository was **not** written by hand line by line, and the team is responsible for understanding and explaining every part.

| Task | What AI did | Files / modules |
|---|---|---|
| Project setup and stack | Proposed the stack and structure | `package.json`, `.gitignore`, `README.md` |
| Database and REST API | Wrote the schema, routes, validation, roles, rate limit, password hashing, sessions | `db.js`, `server.js`, `routes/*`, `lib/*`, `seed.js` |
| Notices, search, archive, targeting, expiry | Wrote the list, filters, pagination, archive, details and edit logic | `routes/notices.js`, `lib/validate.js`, `public/index.html`, `public/notice.html` |
| Attachments and notice date | Wrote the upload checks and the date field | `routes/uploads.js`, `lib/files.js`, `db.js`, `public/admin.html`, `public/notice.html` |
| Admin dashboard and accounts | Wrote login, publish/edit/delete, stats cards, staff and student management | `public/admin.html`, `routes/staff.js`, `routes/stats.js`, `routes/auth.js` |
| Student accounts | Wrote registration, admin-added students, login, read tracking, personalised feed | `routes/students.js`, `db.js`, `public/student.html`, `public/index.html` |
| Notifications | Wrote push subscriptions, the service worker, the banner, RSS and WhatsApp share | `push.js`, `match.js`, `public/push.js`, `public/sw.js`, `routes/push.js`, `routes/feed.js` |
| Front-end design and themes | Wrote the design system, six themes, contrast fixes, layout, animations and the footer and header | `public/style.css`, `public/common.js`, `public/*.html` |
| 3D scenes and the student home page | Wrote the three.js scenes (crystal core, notice cards, particles, interaction), the fullscreen student page with Day/Night, notice windows and in-page student login, and the fallbacks | `public/new.html`, `public/hero3d.js`, `server.js` (serves the library and the pages) |
| English / Nepali switch | Wrote the wording in both languages, the Nepali month names, the language button, the redraw logic, the optional Nepali notice fields (database, API, staff form) and the Nepali text of the 12 sample notices | `public/i18n.js`, `public/new.html`, `db.js`, `lib/validate.js`, `routes/notices.js`, `public/admin.html`, `seed.js` |
| Automated tests | Wrote the API tests (51) | `test/api.test.js`, `test/push.test.js`, `test/student.test.js`, `test/security.test.js` |
| Diagrams | Wrote the Mermaid sources and rendered the images | `docs/DIAGRAMS.md`, `docs/diagrams/*` |
| Slides, report and speaking notes | Wrote the deck, the project report, the demo script and Q&A | `docs/slides/*`, `docs/report/*` |
| Research | Searched the web for notice-board features | no code |

**Tools used outside this repository** (not part of the delivered code): Mermaid CLI (diagram images), python-pptx (slide deck), Pillow (turning the logo into a transparent image and icons), and throwaway browser-test scripts using puppeteer-core and Chrome (not committed).

**Other notes:** `.gitignore` was copied from a generic ignore-file template prepared before the event; it contains no project code. The logo image was supplied by the team. No code was copied from other projects.

## What we would improve
- A short architecture note with a request walk-through, and an audit log of who changed which notice
- Email and SMS alerts, Nepali on the staff pages, Bikram Sambat dates
- Student ID verification against the college's records, and persistent sessions
- PostgreSQL for large colleges

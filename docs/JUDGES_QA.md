# Judges' questions and answers

College Notice & Announcement Portal - Hackathon 2026

How to use this file
- Every answer below is based on the real code and history of this repository, checked on 10 December 2026.
- Answer in your own words. Each member should know sections A, J and K, plus the section for their own part.
- If you do not know, say so and say how you would find out. That scores better than a wrong answer.
- Judges' time: 5 minutes of demo, then 3 minutes of questions, so keep answers to 20-30 seconds.

Quick facts to remember
- Stack: Node.js + Express 5, built-in SQLite (`node:sqlite`), plain HTML/CSS/JavaScript, three.js for the 3D hero, web-push for notifications.
- Size: 26 server routes, 5 tables, 48 automated tests, 6 colour themes, about 2,000 lines of frontend and 780 of backend.
- Roles: visitor, student, staff (teacher), and exactly one admin.
- Demo logins: admin / admin123, teacher / teacher123, student BCA-001 / student123.

---

## A. Idea and topic fit

**A1. What problem does your project solve?**
Students miss notices because they are spread over the notice board, WhatsApp groups, social media and word of mouth. We built one portal where staff publish a notice once and every student can find it, with the important ones first.

**A2. Who are the users?**
Visitors and students (read, search, filter, get alerts), staff or teachers (publish and manage their own notices) and one admin (everything, plus staff and student accounts).

**A3. Why does a student not need to log in?**
A notice is public information. If reading needed an account, fewer students would use it. An account is optional and adds a personal feed and unread tracking.

**A4. Then why did you add student accounts?**
College members get notices for their own department and semester, unread counts on every device, and staff can see how many students have read a notice.

**A5. How do you make sure students actually find out about a notice?**
Three ways that need no login: browser push notifications (chosen by category, department and semester), an RSS feed, and a Share on WhatsApp button. There is also a "new since your last visit" banner and an important-notices ticker.

**A6. What makes your solution different from a WhatsApp group?**
Everything is searchable and archived by month, important notices are highlighted, notices can target one department and semester, they can expire, and nothing is lost when a message scrolls away.

**A7. What is the one core feature you would show first?**
Publish a notice as staff, then see it on top of the student page, search for it and open the details. That is the whole flow in 60 seconds.

**A8. Who would use this in a real college and what do they gain?**
The office and teachers save time because they publish once. Students stop checking five places. The college can see which notices were read.

---

## B. The five required features

**B1. Show me the notice publishing form.**
Log in at /admin.html, click "+ Add notice". The form has title, details, category, optional notice date, important checkbox, department, semester, expiry date, link and an optional PDF or image. Edit and delete are in the list below.

**B2. How do categories work?**
Three categories: exam, event, general. They appear as filter tabs, as three tiles with live counts, as coloured stripes and icons on each card, and in the push preferences.

**B3. How do search and the archive work?**
Search matches the title and the text. The archive is a month dropdown, and each month shows its count. Notices that have expired stay reachable in the archive so nothing is lost.

**B4. How are important notices highlighted?**
They sort first, have a different background, an "Important" tag and a star, and run in a ticker under the hero.

**B5. What is on the notice details page?**
Full text, date, category, who it is for, valid-until date, an image preview or download link for the attachment, a related link, copy link, print and Share on WhatsApp.

**B6. Which of the five features is the hardest and why?**
The archive and expiry together, because expired notices must disappear from the main list but stay in the archive, and the month counts must match what the list shows. We found a mismatch and fixed it, with a test.

---

## C. Architecture and technology choices

**C1. Explain your architecture.**
Three layers. The browser pages call a JSON API on a Node.js and Express server. The server reads and writes a local SQLite database and an uploads folder, and sends push messages through the browsers' own push services. See the architecture diagram.

**C2. Why Node.js and Express?**
One language on both sides, no heavy setup, and it runs on any laptop. Express keeps the routes simple and easy to read.

**C3. The topic suggests MySQL. Why SQLite?**
The topic says "could use". SQLite is built into Node, needs no installation and no server, and the whole database is one file, so there is nothing to break during the demo. It is a real SQL database with indexes and constraints.

**C4. Why no React or other framework?**
No build step and no dependency chain, so it runs on any laptop with just `npm install`. The trade-off is more manual code for the pages. For a project this size that was acceptable.

**C5. Why three.js?**
For the 3D hero. It is a standard, MIT-licensed library. We serve it from our own files, so it works without internet.

**C6. Is the 3D just decoration?**
No. The orbiting cards are your real latest notices, drawn from live data, and clicking one opens it. It also falls back to the logo on devices without WebGL.

**C7. What is the folder structure?**
`server.js` (setup), `routes/` (one file per topic), `lib/` (settings, login guards, validation, file checks), `db.js`, `push.js`, `match.js`, `seed.js` for the backend; `public/` for the pages, scripts and styles; `test/` for the 49 tests; `docs/` for diagrams, slides and the report.

**C8. Which libraries did you use and why?**
express (server), web-push (browser push), three (3D), and the Plus Jakarta Sans font package. Everything else is built into Node: `node:sqlite`, `node:crypto`, `node:test`. All are listed in the README.

**C9. Does it need internet to run?**
No. The library and font are served from the project. Only browser push needs the browser's own push service, which needs internet.

**C10. What is the weakest part of your architecture?**
The 26 routes are spread over eight small files in `routes/`, with shared code in `lib/`, so `server.js` is only about 90 lines. The weak spots left are in-memory sessions, no password reset, and no real foreign keys. We can explain every route, and the 49 tests cover them.

---

## D. Database

**D1. Show me the database.**
It is the file `notices.db` in the project folder. Open it in VS Code with the SQLite viewer, or show `db.js`, which creates the tables.

**D2. What tables do you have?**
Five: `notices`, `admins` (staff and the admin), `students`, `notice_reads` (which student opened which notice), and `push_subs` (anonymous push subscriptions).

**D3. Show the relationships.**
A notice is created by a staff account (stored as the username). A student and a notice are linked many-to-many through `notice_reads`. Push subscriptions stand alone and hold only the browser address and preferences. See the ER diagram.

**D4. Do you use foreign keys?**
`notice_reads` has a composite primary key. Elsewhere we link by value, for example `created_by` stores the username, and the code removes related rows itself when a notice or student is deleted. Real foreign key constraints would be a good improvement.

**D5. How do you stop SQL injection?**
Every query uses prepared statements with `?` parameters. Search text is also escaped so `%` and `_` are treated as normal characters.

**D6. How are passwords stored?**
Hashed with scrypt and a random 16-byte salt. The hash is compared with a constant-time function. Plain passwords are never stored or logged.

**D7. Do you have indexes?**
Yes: on `notices(created_at)`, `notices(category)` and `notice_reads(notice_id)`. Unique columns such as usernames also get an index automatically.

**D8. What happens to old databases when you add a column?**
`db.js` checks which columns exist and adds missing ones, so an older `notices.db` upgrades itself at start-up without losing data.

**D9. How would you back it up?**
Copy `notices.db` and the `uploads/` folder. Neither is in git, on purpose, because they hold live data.

**D10. What happens when a notice or an account is deleted?**
Deleting a notice also deletes its attachment file and its read records. Deleting a student removes their read records and ends their session. Deleting a staff account leaves their notices, which the admin can still edit.

---

## E. Backend and API

**E1. How many routes and how are they grouped?**
26: login and sessions, staff accounts, student accounts, students list for the admin, notices (list, archive, details, create, edit, delete), upload, dashboard stats, push subscribe and unsubscribe, RSS feed.

**E2. Walk me through publishing a notice.**
The page sends the file to `/api/upload` (type checked by content, saved with a random name), then sends the form and the file name to `/api/notices`. The server checks the login, validates every field, saves the row, answers 201, and then tells matching push subscribers in the background. See the sequence diagram.

**E3. Where does validation happen?**
On the server, in one shared function. Title up to 150 characters, text up to 5000, valid category, links must start with http or https, dates must be real calendar dates, semester 1 to 8. The browser checks too, but the server never trusts it.

**E4. How is pagination done?**
On the server with LIMIT and OFFSET. The home page asks for 9 notices per page. The API allows at most 100 per request.

**E5. How does expiry work?**
A notice can have a "hide after" date. After it, the notice leaves the main list. It stays in the archive, and staff can still see it with an "Expired" tag.

**E6. How do you know what a student has read?**
When a logged-in student opens a notice, a row is added to `notice_reads` (ignored if it already exists). The unread count is the number of notices meant for the student that have no such row.

**E7. What happens on errors?**
The API answers with a JSON error and a proper status: 400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 duplicate, 413 file too large, 429 too many attempts. Unknown API addresses also answer in JSON.

**E8. Is the API documented?**
The routes are in `routes/` with comments, and the README describes each file. A formal API document (for example OpenAPI) is a possible next step.

---

## F. Security

**F1. How does login work?**
The server checks the password hash, then creates a random 24-byte token and returns it. The page sends it in an `Authorization` header on every request. Students use a separate token and a separate session list.

**F2. How long does a login last?**
12 hours. After that the token stops working. Logging out removes it at once.

**F3. How do you stop password guessing?**
After 5 wrong attempts an address is locked for 10 minutes, even for the right password. Very long passwords (over 200 characters) are refused before hashing so they cannot waste server time.

**F4. Can a student act as staff?**
No. A student token is rejected by every staff route, and a staff token by every student route. We have a test for exactly this.

**F5. Can a teacher use admin functions?**
No. The server answers 403 for the admin-only routes. Hiding buttons in the page is only for tidiness. The real check is on the server.

**F6. Can the admin create another admin?**
No. There is exactly one admin. The server refuses to create a second one, even if someone sends the request by hand, and the form has no such option.

**F7. How do you stop script injection (XSS)?**
All notice text is escaped before it is shown. We did not add a Content-Security-Policy header yet, which is a sensible next step.

**F8. What about CSRF?**
Our login token is sent in a header by our own JavaScript, not in a cookie, so a malicious site cannot make the browser send it automatically. The trade-off is that the token lives in browser storage, which is why escaping the output matters.

**F9. How do you secure file uploads?**
Maximum 5 MB, only PDF, PNG, JPG and WebP, identified by the first bytes of the file and not by its name, saved under a random name, and served with a "no sniffing" header. A test checks that a disguised file is rejected.

**F10. Which security headers do you send?**
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: same-origin`. Login pages and API answers are marked "no-store" so a back-button cannot show old private data.

**F11. Are the default passwords a risk?**
For the demo, yes, which is why they are listed as demo only. With `NODE_ENV=production` the server refuses to start unless a real admin password and student registration code are set.

**F12. Could a stranger register as a student?**
Only with the college registration code, or if an admin adds them. We do not verify student IDs against the college's records. Say that plainly, and that it is the first thing a real deployment must add.

**F13. How safe are push subscriptions?**
The server only accepts subscription addresses from real browser push services, so nobody can make our server send requests to arbitrary addresses. Subscriptions hold no personal data.

**F14. What personal data do you store?**
Students: name, ID, department, semester and a password hash, plus which notices they opened. Staff: username and password hash. Push subscriptions: anonymous. No tracking or third-party analytics. Fonts and libraries are served locally.

**F15. Do you use HTTPS?**
Not on the local demo. A real deployment would run behind HTTPS, which also lets push work on phones.

---

## G. Frontend and 3D design

**G1. Who designed the interface?**
The team directed it and chose the look. The code was written with the AI assistant, as the AI disclosure says. Be ready to explain the colour themes and layout in your own words.

**G2. How does the 3D hero work?**
three.js draws a glowing crystal core with the latest notices as glass cards orbiting it. Each card's picture is drawn from live notice data. The scene follows the mouse, tilts as you scroll, slows down when you hover a card, and a click opens that notice.

**G3. What if the device cannot do 3D?**
It shows the college logo instead and everything else still works. The animation also pauses when the tab is hidden or off screen, and stays still for people who prefer reduced motion.

**G4. Does it work on phones?**
The layout is responsive and was checked at phone width (390 pixels) in a browser with no sideways scrolling. We have not tested on a real phone yet. Say that honestly.

**G5. What are the six themes for?**
Looks and comfort: Executive navy (default), Emerald, Classic blue, Maroon and gold, Violet and a dark Midnight theme. The choice is saved in the browser.

**G6. How did you check readability?**
We checked 114 text and background colour pairs across the six themes, and all are at or above the 4.5:1 contrast ratio. We also measured the real contrast of text on the rendered pages.

**G7. What about accessibility?**
Good contrast, visible focus outlines, labelled buttons and fields, a skip of motion for users who prefer it, and a logical heading structure. We have not tested with a screen reader.

**G8. Why is the font bundled?**
So the site looks the same offline and does not depend on a font service. It is Plus Jakarta Sans, under the Open Font Licence.

**G9. Where did the logo come from?**
The logo image was supplied by the team. Be ready to say who made it. We converted it to a transparent version and made the tab icons from it.

**G10. Why the 3D tilt on cards?**
A small depth effect on devices with a mouse to make the page feel responsive. It is switched off on touch screens and for reduced-motion users.


**G11. Does it work in Nepali?**
Yes, on the student home page. One button switches all the wording, the dates, the error messages and the words on the floating 3D cards between English and Nepali, and the choice is remembered. All the wording is in one file, public/i18n.js. The Nepali was written with the AI assistant and still needs a native speaker to proofread it, and the staff pages are English only. Staff can type an optional Nepali title and details for each notice. The Nepali page shows those, and shows the English text when there is no Nepali. There is no automatic translation.
---

## H. Notifications

**H1. How do you inform students who have no login?**
Browser push notifications. A student opens "Get notified", picks category, department and semester, and allows notifications. The browser keeps an anonymous subscription. When staff publish a matching notice, the server sends a push.

**H2. How does the server decide who gets a push?**
A subscriber matches if their category is empty or equal, and their department and semester are empty or equal to the notice's (a notice for everyone matches everyone). This is a small tested function in `match.js`.

**H3. What if a subscriber's browser is gone?**
When the push service says the subscription is gone (404 or 410), we delete it automatically.

**H4. Does push work on phones?**
Only over `https://` or `localhost`. A phone on plain local Wi-Fi uses `http`, so push will not work there. A real deployment with HTTPS fixes this. Show push on the laptop.

**H5. Did you see the notification appear?**
The server accepted the push for the matching subscriber and skipped the other, but our automated browser never showed the pop-up. Test it on your own laptop before the demo and say what you saw.

**H6. Why no email or SMS?**
They need outside accounts and credentials, so we kept to what works without a login: push, RSS and WhatsApp share. Email and SMS are listed as future work.

---

## I. Testing and quality

**I1. How did you test?**
48 automated API tests (`npm test`) covering login, roles, validation, uploads, search, filters, archive, expiry, targeting, pagination, students, read tracking, push, security and session expiry. We also checked all pages in a real browser on desktop and phone size, and ran a fresh clone of the GitHub repo.

**I2. Show me the tests pass.**
Run `npm test`. Expected: 48 pass, 0 fail.

**I3. Are the browser checks in the repository?**
No. They were throwaway scripts using puppeteer-core and Chrome. The README says so. The 48 API tests are in the repository.

**I4. What bugs did testing find?**
Real ones: a login lock that locked again right after it expired; sessions that never expired; impossible dates like 2026-13-45 accepted; search symbols acting as wildcards; dashboard data reappearing after logout; and a hero headline that became invisible in a dark theme.

**I5. How do you know a fix did not break something?**
The tests run after every change, and each fixed bug got its own test.

**I6. What is not tested?**
Real phones, real push delivery, the 3D motion on real hardware, and heavy load. Say it before they ask.

**I7. Did you check for vulnerable libraries?**
`npm audit` reports 0 vulnerabilities.

---

## J. Rules, fair play and git

**J1. When did you start coding?**
The repository was created after the topic was drawn. The first commit is at 13:24 on 10 December 2026 and nothing existed before. Check the exact kick-off time with your teammates and say it consistently.

**J2. Did you use pre-built code, templates or UI kits?**
No. The front end is plain HTML, CSS and JavaScript. The only template-like file is `.gitignore`, copied from a generic ignore-file template prepared before the event. It has no project code, and the README says so.

**J3. Show me your commit history.**
More than 40 small commits on one day with clear messages, for example "feat: file attachments, notice date, staff accounts with roles, and tests". The history was never rewritten.

**J4. Why are almost all commits under one name?**
Because the captain made the commits. Teammates reported bugs and the captain made the updates. If judges ask for more, point to each teammate's own commit if they made one.

**J5. Is there anything odd in the history?**
One commit, `d5dca57`, changed no files, because its README change was already included in the commit before it. One README edit was made through the GitHub website. Nothing else unusual.

**J6. Did you reuse an old project?**
No. Nothing in the repository predates the topic draw, and no code was copied from other projects.

**J7. What third-party code did you use?**
express, web-push, three.js and a font package, all listed in the README. The core integration (publishing, roles, push) was built during the event.

**J8. Does the repository have what the rules require?**
A public GitHub link with full history, a README with setup steps and an AI disclosure, and slides. It also has a report, diagrams and tests.

**J9. Can I run your project from the repository?**
Yes. `npm install`, `npm run seed`, `npm start`, then open http://localhost:3000. We tested this from a fresh clone and all tests passed.

**J10. Did you submit this anywhere else?**
No. It was built for this hackathon only.

---

## K. AI use and ownership (be direct)

**K1. Did you use AI?**
Yes. We used Claude (Anthropic) and we disclose it in the README. The team chose the topic and features, gave the instructions and made the decisions. Claude wrote most of the code, tests and documents.

**K2. So who wrote the code?**
Mostly the AI assistant, from our instructions. The captain ran, reviewed and tested the results and managed the repository. This repository was not written by hand line by line. Do not claim otherwise.

**K3. How does the README disclose it?**
A table lists each area, what AI did, and which files. It also lists the tools used outside the repository.

**K4. Can you explain the code?**
Each member must be able to explain their part: how a notice goes from the form to the database, how roles and uploads are checked, how push reaches a student. If you cannot explain a part, say so and describe what you would read to learn it.

**K5. Show me something the AI got wrong and how you caught it.**
Real examples from this build: the login lock locked again right after it expired; `web-push` would not import in this Node version and had to be loaded another way; a function name clashed and the 3D scene silently did not start; sessions never expired; a hero headline turned dark on a dark background. Tests and screenshots caught these.

**K6. Could you rebuild this without AI?**
Answer for your own part. A fair answer: the core would take longer, and these parts we would have to learn first (name them).

**K7. What did the humans decide?**
The topic approach, the feature list, one admin only, staff added by the admin, students optional, push without login, the look and themes, and what to ship.

**K8. What did AI help with besides code?**
Diagrams, slides, the report, test ideas and web research on notice-board features. All are listed.

**K9. How did you verify the AI's code?**
By running it, by 48 automated tests, by real-browser checks and by reading the results. Only say "we reviewed it" if each member really did.

**K10. Is using AI cheating?**
Not under the rules: AI is allowed if disclosed, verified and explainable. Undisclosed AI use is what is penalised. We disclosed it.

---

## L. Team and process

**L1. Who did what?**
Ankit Kumar Jha (captain): leads, directs the AI, runs and tests, manages git, makes the updates. Krishna Kumar Singh: backend and database bug reports. Pralisha Bista: pages and design, tests on phones. Nitisha Joshi: testing and notifications. Bibak Dhami: slides, diagrams and the demo talk. Update this to what each person really did before judging.

**L2. How did you work as a team?**
Teammates tested and reported bugs to the captain, who fixed them with the assistant and committed. Each report had: where, what I did, what happened, what should happen.

**L3. How did you manage time?**
Core five features first, then extras, then polish, tests, diagrams, slides and report. The sleep rotation kept at least 3 members on site.

**L4. What was the hardest moment?**
Pick a true one: for example bugs found late such as dashboard data reappearing after logout, or the first 3D scene that did not render until we fixed a clash.

**L5. What would you do differently?**
Start with the route modules from day one, write the team's own commits earlier, and test on real phones sooner.

---

## M. Scale, deployment and future

**M1. How would it handle 10,000 students?**
Pagination already limits each answer. We would move from SQLite to PostgreSQL, add caching, put the server behind HTTPS and a reverse proxy, and use full-text search for the search box.

**M2. What breaks if you run two servers?**
Sessions and the login lock are kept in memory, so they would not be shared. We would move them to a shared store such as the database or Redis.

**M3. What happens when the server restarts?**
Data is safe in the database. Logged-in users have to log in again, because sessions are in memory.

**M4. How would you deploy it?**
Run it on a small server with a process manager, set the admin password and student code, and put HTTPS in front. Back up the database file and uploads folder.

**M5. What if the admin forgets the password?**
There is no reset feature yet. It would need a database edit or a reset command. Say this honestly. It is on the improvement list.

**M6. What if two people edit the same notice?**
The last save wins. A real system would add a version check.

**M7. What are your known limits?**
Sessions in memory; student IDs not verified; push needs HTTPS or localhost; 3D checked only in software; last save wins; no password reset; expired notices can still be opened by a direct link.

**M8. What are your next steps?**
An architecture note and an audit log, email and SMS alerts, Nepali on the staff pages, verify student IDs against college records, persistent sessions, and PostgreSQL for large colleges.

---

## N. Tricky questions

**N1. "Is this just a CRUD app?"**
The core is, by design, because the topic is a notice board. The depth is in roles, targeted audiences, expiry, read tracking, anonymous push, upload checks, security, tests and the 3D interface.

**N2. "Why should we believe your numbers?"**
Because anyone can check: `npm test` shows 48 pass, `npm audit` shows 0 vulnerabilities, and the repository runs from a fresh clone.

**N3. "What would you remove if you had to cut features?"**
The 3D hero, then the themes. The five required features and the security would stay.

**N4. "Which part are you least sure about?"**
Real-hardware behaviour of the 3D scene and push on phones. We tested in software browsers only.

**N5. "Is the AI disclosure complete?"**
It lists every area of code, tests, diagrams, slides and the report, plus outside tools. If a judge finds something missing, say it is a miss and add it.

**N6. "Why is the report longer than the topic needs?"**
Because the judging covers architecture, code and honesty, so we documented them. The core feature list is on page 2.

---

## O. If the demo fails

1. Say what failed and move to the screen recording of the demo.
2. If the site will not open: run `npm start` in the project folder and open http://localhost:3000. If the port is busy, run `$env:PORT=3001; npm start`.
3. If the page looks empty: run `npm run seed` and restart.
4. If the 3D does not appear: it falls back to the logo. Explain that this is the designed fallback.
5. If push shows no pop-up: show the server log line "push: notice N sent to ..." and the RSS feed at /feed.xml as proof.
6. Keep the tests ready: `npm test` takes about 15 seconds.
7. Close other programs before the demo. The laptop used for building had little free memory.

## Before you go in: checklist
- [ ] `npm test` shows 48 pass.
- [ ] Site opens on this laptop; admin, teacher and student logins work.
- [ ] Push tested once on this laptop.
- [ ] Each member can explain their own part without the screen.
- [ ] README team table matches what each person really did.
- [ ] Final push done before the submission cutoff (commits after it are ignored).

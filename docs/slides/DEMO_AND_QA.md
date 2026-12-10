# Demo script and judge Q&A

## Before you go on stage (5 minutes)
- [ ] Laptop charged, charger plugged in, Wi-Fi not needed (the app runs locally).
- [ ] Terminal 1: `npm run seed` then `npm start`. Keep the terminal visible so the API request log shows.
- [ ] Browser tabs open: http://localhost:3000 (student, the 3D home page), http://localhost:3000/admin.html (staff).
- [ ] VS Code open with `db.js`, `server.js` and `notices.db` (SQLite viewer) in tabs.
- [ ] A small PDF or PNG ready on the desktop for the attachment demo.
- [ ] A screen recording of the full demo as a backup, in case the live demo fails.
- [ ] Logged out of the admin page, so you can show the login.
- [ ] Slides open in presentation mode. Run `npm test` once and note the real pass count; update slide 11 if it differs.

## 5-minute demo script
| Time | Who | What to do and say |
|---|---|---|
| 0:00 | Speaker 1 | Slides 1-3: "Students miss notices because they are scattered. We built one portal." |
| 0:30 | Speaker 1 | Slide 4: five required features are built, plus extras. |
| 0:45 | Speaker 2 | LIVE: log in as admin, fill the form, tick Important, attach the file, click Publish. |
| 1:45 | Speaker 2 | Show the terminal: the POST request lines appear. |
| 2:00 | Speaker 3 | Open the student page: the new notice is on top, yellow, with a New badge. |
| 2:30 | Speaker 3 | Search a keyword, click the Exams tab, pick a month in the archive. |
| 3:15 | Speaker 3 | Open the details page: text, date, attachment preview, copy link. |
| 3:45 | Speaker 4 | Slides 9-10: architecture, then data and security, 30 seconds. Show `notices.db` if time. |
| 4:15 | Speaker 4 | Slides 11-12: tests, then the honest AI disclosure. |
| 4:45 | Speaker 1 | Slides 13-14: limits, next steps and thank you. Stop at 5:00. |

Rehearse this twice with a timer. The clock is strict: 5 minutes, then 3 minutes of questions.

## Likely judge questions and honest answers
Every member must answer in their own words. These are starting points.

**Idea and impact**
- *What problem does it solve?* Students miss notices spread over WhatsApp, the notice board and word of mouth. One portal keeps everything in one place.
- *Who uses it?* Staff and teachers publish; students read without logging in.
- *What would you add with more time?* Email and SMS alerts, Nepali on the staff pages, and a check of student IDs against college records. (Not built. The English and Nepali switch on the student home page, student accounts, read receipts, browser push, the banner, RSS and WhatsApp share ARE built.)

**Code and architecture**
- *Walk me through publishing a notice.* The page sends the file to `/api/upload`, then the form to `/api/notices`. The server checks the login, validates the fields and saves the row in SQLite. (See diagram 6.)
- *Why this stack?* Node.js with Express and built-in SQLite: nothing extra to install, one file for data, easy to run on any laptop.
- *Where is the database?* `notices.db` in the project folder. SQLite runs inside the Node server. Open it in VS Code to show the two tables.
- *How would it scale to 10,000 students?* Move to PostgreSQL, add caching and a reverse proxy. Pagination already limits each response to 8 notices.
- *What if two admins edit the same notice?* The last save wins. A real system would add version checks. (Be honest: we do not handle this.)

**Security**
- *How are passwords stored?* Hashed with scrypt and a random salt; never as plain text.
- *What stops a bad file upload?* The server checks the real file content, not the name; only PDF, PNG, JPG and WebP up to 5 MB; files get random names.
- *What about attacks on the login?* Five wrong attempts lock that address for 10 minutes.
- *Known limits (say these before they ask):* sessions are kept in memory and reset on restart; the demo passwords must be changed; there is no HTTPS locally.

**AI and ownership**
- *Which parts did AI write?* Say exactly what the README says: the team chose the topic and features and gave the instructions; Claude wrote most of the code, tests, diagrams and slides. Only claim that "the team reviewed and tested it" if each member really did. Know your own part well enough to explain it without the screen.
- *Show me something AI got wrong and how you fixed it.* Prepare a real example from your session. (For instance: an early version of the admin page had a form-field access problem that was fixed after review.) Use only what your team really saw.
- *Could you rebuild this part without AI?* Answer for your own part. If the honest answer is "not fully", say what you would need to learn.

**Team**
- *Who built what?* Fill in the team table in the README and make it match what each person can explain.
- *Why is there a big commit at hour X?* Explain it honestly. Some commits are larger because features were built together.

## Rules reminders for the day
- The repo history must stay as it is; do not rewrite or squash commits.
- All commits after the cutoff are ignored. Push before the deadline.
- Submit: repo link, README (with setup steps and the AI disclosure), and the slides.

**Notifications (no login)**
- *Students have no login, so how do you inform them?* Browser push notifications. A student opens "Get notified", picks category, department and semester, and allows notifications. The browser keeps an anonymous subscription, so no account is needed. When staff publish a matching notice, the server sends a push. Returning visitors also see a "new since your last visit" banner, there is an RSS feed, and each notice has a Share on WhatsApp button for the class groups.
- *Does it work on phones?* Push needs https:// or localhost. A phone on the local Wi-Fi uses plain http, so it will not work there; demo it on the laptop. A real deployment with HTTPS would work on phones (iPhones need the site added to the home screen).
- *What did you verify?* The server accepted the push for the matching subscriber and skipped the non-matching one. We did not see the pop-up appear in our automated browser, so show the real pop-up live on your own laptop before the demo and have a fallback story.

**Student login**
- *Is there a student login?* Yes, optional. Reading notices needs no account. Students who are members of the college register at /student.html with a college registration code, their student ID, name, department and semester. After login the home page shows notices for their department and semester, marks unread notices, and counts unread notices across devices. Staff see how many students read each notice.
- *How do you know someone is really a student?* Only people who know the college registration code can register, and admins can see and remove any student account. We do not verify student IDs against a college database or by email, so a real deployment should add that. Say this before they ask.
- *Can a student publish or edit notices?* No. Student and staff sessions are separate; a student token is rejected by every staff endpoint (we have a test for this).
- *Demo logins:* student BCA-001 / student123; the registration code is college2026 unless you set STUDENT_CODE.

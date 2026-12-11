# Speech for the presentation (5 minutes)

College Notice & Announcement Portal - Hackathon 2026

How to use this
- About 480 spoken words (3 to 4 minutes of talking) plus the live demo clicks make exactly 5:00.
- Four speakers are suggested. Change the names to your own split. Say each part in your own words. This text is a base, not something to read out.
- Press the Right arrow once for each slide. The animations need no extra clicks.
- Before you start: the site runs at http://localhost:3000, you are logged out, and the screen recording backup is ready.
- Every number below was checked on 11 December 2026. If you change the code, run `npm test` again and fix the number.

---

## SPEAKER 1 (captain): slides 1 to 5, 0:00 to 1:20

**Slide 1, title (0:00 - 0:10)**
"Good morning, judges. We are team [team name]. I am Ankit, with Krishna, Pralisha, Nitisha and Bibak. Our project is the College Notice and Announcement Portal."

**Slide 2, the problem (0:10 - 0:30)**
"Notices are on the notice board, in WhatsApp groups and on social media. If a student misses one group, they can miss the exam routine. Old notices are hard to find, and nobody knows which one is urgent."

**Slide 3, our solution (0:30 - 0:50)**
"Our solution is one portal. Staff publish a notice once. Students read it, with no login, in English or Nepali. They can search, filter and use the archive, and they get alerts."

**Slide 4, the five features (0:50 - 1:10)**
"All five required features are built: a publishing form, categories, search with an archive, important notices first, and a details page. Automated tests cover each one."

**Slide 5, extras (1:10 - 1:20)**
"We added student accounts, one admin with staff accounts, a dashboard, and English and Nepali. Now we will show it live."

---

## SPEAKER 2: slides 6 and 8, the live demo, 1:20 to 3:10

**Slide 6, switch to the live site now (1:20 - 2:35)**
Do this in order, and talk while you click:
1. Open http://localhost:3000/admin.html. Log in as `admin` / `admin123`.
2. Click "+ Add notice". Type a title and a short text. Choose Exam. Tick "Mark as important". Attach the small file. Click Publish.
3. Say: "I am staff. I publish one important exam notice with a file."
4. Open the home page http://localhost:3000. Say: "Now I am a student. The notice is on top with an Important tag, and it runs in this strip. No login needed."
5. Type a word in the search box. Click the Exams tile. Pick a month in the archive.
6. Click the notice. Say: "Full text, the file, copy link, print and WhatsApp share."

**Slide 8, the dashboard (2:35 - 3:10)**
Go back to the admin page.
"The admin sees live numbers and how many students read each notice. There is exactly one admin, and the admin only adds staff. A teacher edits only their own notices. The server checks this, not only the page."

---

## SPEAKER 3: slides 7, 9 and 10, 3:10 to 3:55

**Slide 7, the 3D page and Nepali (3:10 - 3:30)**
Open the home page. Click the language button.
"This page uses three.js. The floating cards are the real, latest notices, and a click opens one. This button switches the page to Nepali. Notices show in Nepali when staff type the Nepali text. Otherwise they show in English. There is no automatic translation."

**Slide 9, architecture (3:30 - 3:45)**
"A Node.js and Express server, split into small files by topic. Data is in a local SQLite file. Push alerts use the browsers' own services. Nothing needs the cloud."

**Slide 10, the tools we used (3:45 - 3:55)**
"Frontend: plain HTML, CSS and JavaScript, and three.js for the 3D. Backend: Node.js with Express. Database: SQLite, one file, built into Node. Only four libraries are installed; the rest is built in."

---

## SPEAKER 4: slides 11 and 12, 3:55 to 4:25

**Slide 11, data and security (3:55 - 4:15)**
"Five tables. Passwords are hashed with scrypt and a salt. Five wrong logins lock an address for ten minutes. Uploads are checked by content, not by name. The server checks the role on every request."

**Slide 12, quality (4:15 - 4:25)**
"51 automated tests pass. The library check shows zero known vulnerabilities. We checked 114 text colour pairs across six themes. We also ran a fresh copy from GitHub, and it worked."

---

## SPEAKER 1 again: slides 13 to 15, 4:25 to 5:00

**Slide 13, AI disclosure (4:25 - 4:42)**
"We want to be open about AI. We used Claude. We chose the topic and features, gave the instructions and made the decisions. Claude wrote most of the code, tests and documents. We ran and tested it, and we are responsible for all of it. Every area and file is in our README."

**Slide 14, limits (4:42 - 4:55)**
"Our limits: sessions reset on restart, student IDs are not checked against college records, and push needs https or localhost. The Nepali is not yet proofread by a native speaker. Next we would add an audit log."

**Slide 15, thank you (4:55 - 5:00)**
"Thank you. We are happy to answer questions."

---

## Opening line for the questions (Q&A, 3 minutes)
"Please ask any of us. Each of us can explain our own part."

Answer in 20 to 30 seconds. If you do not know, say so and say how you would find out. The full list of likely questions is in `docs/JUDGES_QA.md`.

---

## If you are running late
Skip slide 9 and slide 5. Say slides 10, 11 and 12 together in 30 seconds. Never skip the demo, slide 13 (AI) or slide 14 (limits).

## If the demo fails
1. Say "Let me show the recording", and play the backup video.
2. If the site does not open: `npm start` in the project folder, then http://localhost:3000.
3. If the page looks empty: `npm run seed`, then restart.
4. If the 3D does not show: it is a designed fallback. Say so, and carry on.
5. For push, use `http://localhost:3000` in Chrome on the laptop. It does not work over an `http://192...` address.

## Do not say
- Do not say the team wrote the code by hand. Say what is true: you directed it, ran it, tested it and can explain it.
- Do not say the Nepali was checked by a native speaker, unless someone has really done it.
- Do not say the 3D was tested on many phones. Say only what you have seen yourself.

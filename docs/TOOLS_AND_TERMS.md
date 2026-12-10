# Tools, technologies and terms used in this project

College Notice & Announcement Portal - Hackathon 2026

Each entry says what the thing is, in plain words, and what we used it for. Versions are the ones installed on the build computer on 11 December 2026.

---

## 1. Languages and formats
| Name | What it is | Where we used it |
|---|---|---|
| **JavaScript** | The programming language of the web. It runs in browsers and, through Node.js, on servers. | The whole backend and all page behaviour. |
| **HTML** | The language that gives a web page its structure (headings, buttons, forms). | Every page in `public/`. |
| **CSS** | The language that sets how a page looks: colours, layout, animation. | `public/style.css` and the styles inside `public/new.html`. |
| **SQL** | The language used to ask a database for data or to change it. | All queries in `server.js` and `db.js`. |
| **JSON** | A simple text format for sending data, for example `{"title": "Exam"}`. | Every answer of our API. |
| **Markdown** | A light way to write formatted text in plain files. | README and the documents in `docs/`. |
| **ES modules** | JavaScript's built-in way to split code into files that `import` each other. | `common.js`, `push.js` and the page scripts. |

## 2. Runtime and package manager
| Name | What it is | Where we used it |
|---|---|---|
| **Node.js** (v26.10; project needs 22.13 or newer) | A program that runs JavaScript outside the browser. | Runs the server (`server.js`). |
| **npm** (11.19) | Node's package manager. It downloads libraries and runs project commands. | `npm install`, `npm start`, `npm run seed`, `npm test`. |
| **package.json** | The file that lists the project's libraries and commands. | Project root. |

## 3. Libraries we installed (4)
| Name | What it is | Where we used it |
|---|---|---|
| **Express 5.3** | A small library for building web servers and APIs in Node. | All 26 routes. |
| **web-push 4.0** | A library that sends push notifications to browsers. | Alerts when a notice is published (`push.js`). |
| **three.js 0.187** | A library that draws 3D graphics in the browser. MIT licence. | The 3D crystal and floating notice cards. |
| **Plus Jakarta Sans** (font package) | A free font under the Open Font Licence. | The page font, served from our own server so it works offline. |

## 4. Built into Node.js (no install needed)
| Name | What it is | Where we used it |
|---|---|---|
| **node:sqlite** | Node's built-in SQLite database. | Stores all data in the file `notices.db`. |
| **node:crypto** | Built-in security functions. | Password hashing, random tokens, safe comparisons. |
| **node:test** | Built-in test runner. | The 49 automated tests. |
| **node:fs, node:path, node:os** | Built-in file, path and system-information tools. | Uploads, static files, printing the phone address. |

## 5. Browser features we rely on
| Name | What it is | Where we used it |
|---|---|---|
| **Fetch API** | The browser's way to call a server and read the answer. | Every page asks the API for notices. |
| **localStorage** | A small storage area inside the browser. | Login token, Day/Night choice, theme, last visit time. |
| **Service worker** | A script the browser keeps running in the background, even with the page closed. | Shows push notifications (`sw.js`). |
| **Push API and Notification API** | Browser standards for receiving and showing push messages. | Alerts without a login. |
| **VAPID keys** | A pair of keys that prove which server sent a push message. | Generated on first start and kept in `vapid.json` (not in git). |
| **WebGL** | The browser's way to use the graphics chip. | Lets three.js draw the 3D scene. |
| **Canvas 2D** | A drawing surface in the page. | Draws the picture on each floating notice card. |
| **CSS variables, Grid and Flexbox** | CSS features for themes and flexible layouts. | Six colour themes, the notice grid, the header. |
| **Media queries** | CSS rules that apply only on certain screen sizes. | Phone, tablet and laptop layouts. |
| **IntersectionObserver / ResizeObserver** | Browser tools that tell code when something enters the screen or changes size. | Fade-in on scroll, pausing the 3D when off screen, resizing it. |
| **requestAnimationFrame** | The browser's timer for smooth animation. | The 3D animation loop. |
| **Hash routing** (`#/notice/5`) | Using the part of the address after `#` to decide what to show. | Every notice opens in a window with its own link. |
| **Clipboard API** | Lets a page copy text. | "Copy link" button. |
| **prefers-reduced-motion** | A browser setting for people who want less movement. | Animation stays still for those users. |
| **Secure context** | A page opened with `https://` or `localhost`. | Notifications only work in a secure context. |

## 6. Ideas and techniques
| Term | What it means | In our project |
|---|---|---|
| **Client-server** | The browser (client) asks a computer (server) for data. | Pages ask the Express server. |
| **REST API** | A set of web addresses that read or change data, answering in JSON. | 26 routes such as `GET /api/notices`. |
| **Route / middleware** | A route answers one address. Middleware runs on many requests first (for example checking a login). | Login checks, security headers, error answers. |
| **CRUD** | Create, read, update, delete. | Publish, show, edit and delete notices. |
| **Pagination** | Showing a long list a page at a time. | 9 notices per page, at most 100 per request. |
| **Prepared statement** | An SQL query where user input is passed separately and cannot change the query. | Stops SQL injection. |
| **Index** | A lookup table that makes searches faster. | On notice date, category and reads. |
| **Composite key** | A key made of two columns together. | `notice_reads` (student plus notice). |
| **Migration** | Changing an old database to the new layout without losing data. | `db.js` adds missing columns on start. |
| **Seed data** | Sample data loaded to try the app. | `npm run seed`. |
| **Hashing, salt, scrypt** | Turning a password into a one-way code; a salt is random extra data so equal passwords look different; scrypt is a slow hash that makes guessing costly. | How passwords are stored. |
| **Constant-time comparison** | Comparing in a way that does not leak, through timing, how close a guess was. | Checking password hashes. |
| **Session token / Bearer header** | A random code the server gives after login; the page sends it with each request. | 12-hour logins; separate tokens for staff and students. |
| **Role-based access control** | What you may do depends on your role. | Visitor, student, staff, one admin. |
| **Rate limiting / lockout** | Slowing or blocking repeated tries. | 5 wrong passwords lock an address for 10 minutes. |
| **XSS and escaping** | XSS is injecting script through text; escaping turns special characters into harmless text. | All notice text is escaped before display. |
| **CSRF** | Tricking a browser into sending a request it did not intend. | Reduced because our token is not a cookie. |
| **Magic bytes** | The first bytes of a file that reveal its true type. | Uploads are checked by content, not by name. |
| **Security headers** | Instructions the server sends that make browsers safer. | `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `no-store`; no `X-Powered-By`. |
| **CORS** | Rules about which other websites may call an API. | No wildcard allowed. |
| **RSS** | A standard feed format listing new items. | `/feed.xml`. |
| **Responsive design** | One page that adapts to phone, tablet and computer. | Checked at phone sizes from 360 pixels wide. |
| **WCAG contrast** | A standard for text readability; 4.5:1 is the minimum for normal text. | Checked for 114 colour pairs across 6 themes. |
| **Graceful fallback** | If a feature is missing, a simpler version still works. | No 3D support: the page keeps its gradient background. |
| **Skeleton loading** | Grey placeholder shapes shown while data loads. | Notice list. |
| **Automated test / browser check** | A script that checks the app by itself. Our API tests are in git; browser checks were throwaway scripts. | `npm test` runs 49 tests. |

## 7. Development and testing tools
| Name | What it is | Where we used it |
|---|---|---|
| **Git** (2.55) | Records every change to the code, with history. | The commit trail. |
| **GitHub** and **GitHub CLI (`gh`)** | A website that hosts Git repositories, and its command-line tool. | Public repository `ajha97460-svg/college-notice-portal`. |
| **VS Code** | A code editor. | Editing and viewing `notices.db`. |
| **PowerShell** | The Windows command line. | Running commands, tests and the server. |
| **Google Chrome** | A web browser. | Testing, and the browser the 3D page is checked in. |
| **puppeteer-core** | A library that controls Chrome from code. | Throwaway browser-check scripts (not in git). |
| **npm audit** | Checks libraries for known security problems. | Reports 0 vulnerabilities. |

## 8. Documents, diagrams and images
| Name | What it is | Where we used it |
|---|---|---|
| **Mermaid / Mermaid CLI** | Diagrams written as text, turned into pictures by a tool. | The 9 diagrams in `docs/diagrams`. |
| **python-docx** | A Python library that writes Word files. | The project report. |
| **python-pptx** | A Python library that writes PowerPoint files. | The 14-slide deck. |
| **Pillow** | A Python image library. | Transparent logo and tab icons. |
| **LibreOffice** | A free office suite. | Rendering the report and slides to check them. |

## 9. AI assistant
| Name | What it is | Where we used it |
|---|---|---|
| **Claude (Anthropic), through the YourQuantix assistant** | An AI model that writes and checks code and documents from instructions. | It wrote most of the code, tests and documents. This is disclosed in the README. |

## 10. On the build computer but not part of the app
Tailscale (a private network tool), Windows Mobile Hotspot (a Wi-Fi sharing feature used while testing on a phone), and a temporary Python environment for the document tools.

import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { db, ensureAdmin, hashPassword, verifyPassword } from './db.js';
import { publicKey, saveSubscription, removeSubscription, countSubscriptions, notifySubscribers } from './push.js';

ensureAdmin();

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.disable('x-powered-by'); // do not announce the framework to every visitor
app.use(express.json());

// Request log: shows every API call the pages make (method, URL, status, time)
app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  const start = Date.now();
  res.on('finish', () => {
    const time = new Date().toLocaleTimeString();
    console.log(`[${time}] ${req.method.padEnd(6)} ${req.originalUrl}  ->  ${res.statusCode}  (${Date.now() - start} ms)`);
  });
  next();
});

// Pages and API answers that depend on who is logged in must never be cached or restored from the back button.
app.use((req, res, next) => {
  // Basic hardening headers on every response.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (req.path.startsWith('/api/') || req.path === '/admin.html' || req.path === '/student.html') {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});
// three.js (3D banner) is served from this project's own node_modules, so no internet or CDN is needed.
app.use('/vendor/three', express.static(path.resolve('node_modules/three/build'), { maxAge: '1d' }));
// The page font (Plus Jakarta Sans, SIL Open Font Licence) is also served from node_modules, so no Google Fonts or internet is needed.
app.use('/vendor/fonts', express.static(path.resolve('node_modules/@fontsource-variable/plus-jakarta-sans/files'), { maxAge: '7d' }));
// The 3D student page is the home page. The older design stays at /classic. Old notice links (RSS, push) open the new notice window.
app.get('/', (req, res) => res.sendFile(path.resolve('public/new.html')));
app.get('/favicon.ico', (req, res) => res.redirect(301, '/favicon.png')); // browsers ask for this address by themselves
app.get('/classic', (req, res) => res.sendFile(path.resolve('public/index.html')));
app.get('/notice.html', (req, res, next) => (/^\d+$/.test(String(req.query.id || '')) ? res.redirect(302, '/#/notice/' + req.query.id) : next()));
app.use(express.static('public', { index: false }));
app.use('/uploads', express.static(UPLOAD_DIR, {
  setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

const CATEGORIES = ['exam', 'event', 'general'];
// There is exactly one admin (created at start-up). The admin can only ever create STAFF accounts.
const ATTACHMENT_RE = /^[a-f0-9]{32}\.(pdf|png|jpg|webp)$/;
const sessions = new Map(); // token -> { id, username, role } (in memory, fine for a demo)
const studentSessions = new Map(); // student token -> { id, student_id, name } (separate from staff sessions)
if (process.env.NODE_ENV === 'production' && !process.env.STUDENT_CODE) {
  throw new Error('Set STUDENT_CODE before running in production (the default demo code is public).');
}
const STUDENT_CODE = process.env.STUDENT_CODE || 'college2026'; // the college shares this code so only members can register

// ---- login rate limit: 5 failed attempts per IP, then locked for 10 minutes ----
const MAX_FAILS = 5;
const LOCK_MS = Number(process.env.LOGIN_LOCK_MS) || 10 * 60 * 1000;
const SESSION_MS = Number(process.env.SESSION_MS) || 12 * 60 * 60 * 1000; // logins expire after 12 hours
const attempts = new Map();
const isLocked = ip => {
  const a = attempts.get(ip);
  return !!a && a.count >= MAX_FAILS && a.until > Date.now();
};
function recordFail(ip) {
  const a = attempts.get(ip);
  const windowOpen = !!a && a.until > Date.now(); // once the lock time has passed, counting starts again from 1
  attempts.set(ip, { count: windowOpen ? a.count + 1 : 1, until: Date.now() + LOCK_MS });
}

// Sessions live in memory and expire, so a stolen or forgotten token stops working.
function openSession(map, data) {
  const token = crypto.randomBytes(24).toString('hex');
  map.set(token, { ...data, exp: Date.now() + SESSION_MS });
  return token;
}
function readSession(map, token) {
  const s = map.get(token);
  if (!s) return undefined;
  if (s.exp < Date.now()) { map.delete(token); return undefined; }
  return s;
}

const tokenOf = req => (req.headers.authorization || '').replace('Bearer ', '');
const currentUser = req => readSession(sessions, tokenOf(req));
const currentStudent = req => readSession(studentSessions, String(req.headers['x-student-token'] || ''));
function requireStudent(req, res, next) {
  const st = currentStudent(req);
  if (!st) return res.status(401).json({ error: 'Student login required' });
  req.student = st;
  next();
}

function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  req.user = user;
  next();
}
function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    next();
  });
}
const canModify = (user, notice) => user.role === 'admin' || notice.created_by === user.username;

// ---- file type check by content (not by file name) ----
function detectType(buf) {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}
const cleanName = n => String(n || '').replace(/[\\/]/g, '').replace(/[^\x20-\x7e]/g, '').trim().slice(0, 120);
const removeFile = name => {
  if (name && ATTACHMENT_RE.test(name)) fs.rmSync(path.join(UPLOAD_DIR, name), { force: true });
};

// A real calendar date in YYYY-MM-DD form (rejects 2026-13-45 and 2026-02-30).
function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const MAX_PASSWORD = 200; // scrypt on a huge password would waste server time

function validate(body) {
  const title = String(body.title || '').trim();
  const text = String(body.body || '').trim();
  const category = String(body.category || '');
  const link = String(body.link || '').trim();
  const expires = String(body.expires_at || '').trim();
  const noticeDate = String(body.notice_date || '').trim();
  const department = String(body.department || '').trim();
  const semesterRaw = String(body.semester ?? '').trim();
  const attachment = String(body.attachment || '').trim();
  if (!title) return { error: 'Title is required' };
  if (title.length > 150) return { error: 'Title is too long (max 150)' };
  if (!text) return { error: 'Details are required' };
  if (text.length > 5000) return { error: 'Details are too long (max 5000 characters)' };
  if (!CATEGORIES.includes(category)) return { error: 'Invalid category' };
  if (link.length > 500) return { error: 'Link is too long (max 500)' };
  if (link && !/^https?:\/\//i.test(link)) return { error: 'Link must start with http:// or https://' };
  if (expires && !isRealDate(expires)) return { error: 'Expiry date must be a real date (YYYY-MM-DD)' };
  if (noticeDate && !isRealDate(noticeDate)) return { error: 'Notice date must be a real date (YYYY-MM-DD)' };
  if (department.length > 40) return { error: 'Department name is too long' };
  if (semesterRaw && !/^[1-8]$/.test(semesterRaw)) return { error: 'Semester must be 1 to 8' };
  if (attachment) {
    if (!ATTACHMENT_RE.test(attachment) || !fs.existsSync(path.join(UPLOAD_DIR, attachment))) {
      return { error: 'Attachment not found. Upload the file again.' };
    }
  }
  return {
    value: {
      title, body: text, category,
      link: link || null,
      is_important: body.is_important ? 1 : 0,
      expires_at: expires || null,
      notice_date: noticeDate || null,
      department: department || null,
      semester: semesterRaw ? Number(semesterRaw) : null,
      attachment: attachment || null,
      attachment_name: attachment ? (cleanName(body.attachment_name) || attachment) : null,
    },
  };
}

// ---- auth ----
app.post('/api/login', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  const { username, password } = req.body || {};
  if (String(password || '').length > MAX_PASSWORD) return res.status(400).json({ error: 'Password is too long' });
  const user = db.prepare('SELECT * FROM admins WHERE username = ?').get(String(username || ''));
  if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
    recordFail(ip);
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  attempts.delete(ip);
  const token = openSession(sessions, { id: user.id, username: user.username, role: user.role });
  res.json({ token, username: user.username, role: user.role });
});

app.get('/api/me', requireAuth, (req, res) => res.json({ username: req.user.username, role: req.user.role }));

app.post('/api/logout', requireAuth, (req, res) => {
  sessions.delete(tokenOf(req));
  res.json({ ok: true });
});

// ---- student accounts (members of the college) ----
const studentProfile = s => ({ id: s.id, student_id: s.student_id, name: s.name, department: s.department, semester: s.semester });
function unreadCount(student) {
  return db.prepare(
    `SELECT COUNT(*) AS c FROM notices n
     WHERE (n.expires_at IS NULL OR n.expires_at >= date('now','localtime'))
       AND (n.department IS NULL OR n.department = ?)
       AND (n.semester IS NULL OR n.semester = ?)
       AND NOT EXISTS (SELECT 1 FROM notice_reads r WHERE r.notice_id = n.id AND r.student_id = ?)`
  ).get(student.department, student.semester, student.id).c;
}
function startStudentSession(student) {
  return openSession(studentSessions, { id: student.id, student_id: student.student_id, name: student.name });
}

// Checks the student fields. Used by self-registration and by "admin adds a student".
function checkStudentFields(b) {
  const v = {
    studentId: String(b.student_id || '').trim(),
    name: String(b.name || '').trim(),
    department: String(b.department || '').trim(),
    semester: String(b.semester ?? '').trim(),
    password: String(b.password || ''),
  };
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(v.studentId)) return { status: 400, error: 'Student ID: 3-30 letters, numbers, - or _' };
  if (v.name.length < 2 || v.name.length > 80) return { status: 400, error: 'Enter the full name (2-80 characters)' };
  if (!v.department || v.department.length > 40) return { status: 400, error: 'Choose a department' };
  if (!/^[1-8]$/.test(v.semester)) return { status: 400, error: 'Semester must be 1 to 8' };
  if (v.password.length < 6) return { status: 400, error: 'Password must be at least 6 characters' };
  if (v.password.length > MAX_PASSWORD) return { status: 400, error: 'Password is too long (max 200)' };
  if (db.prepare('SELECT id FROM students WHERE student_id = ? COLLATE NOCASE').get(v.studentId)) {
    return { status: 409, error: 'That student ID is already registered.' };
  }
  return { value: v };
}
function insertStudent(v) {
  const info = db.prepare('INSERT INTO students (student_id, name, department, semester, password_hash) VALUES (?, ?, ?, ?, ?)')
    .run(v.studentId, v.name, v.department, Number(v.semester), hashPassword(v.password));
  return db.prepare('SELECT * FROM students WHERE id = ?').get(Number(info.lastInsertRowid));
}

app.post('/api/student/register', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  const b = req.body || {};
  if (String(b.code || '').trim() !== STUDENT_CODE) {
    recordFail(ip);
    return res.status(403).json({ error: 'Wrong college registration code. Ask the college office.' });
  }
  const { value, error, status } = checkStudentFields(b);
  if (error) return res.status(status).json({ error: status === 409 ? error + ' Log in instead.' : error });
  const student = insertStudent(value);
  res.status(201).json({ token: startStudentSession(student), student: studentProfile(student) });
});

app.post('/api/student/login', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  if (String(req.body?.password || '').length > MAX_PASSWORD) return res.status(400).json({ error: 'Password is too long' });
  const student = db.prepare('SELECT * FROM students WHERE student_id = ? COLLATE NOCASE').get(String(req.body?.student_id || '').trim());
  if (!student || !verifyPassword(String(req.body?.password || ''), student.password_hash)) {
    recordFail(ip);
    return res.status(401).json({ error: 'Wrong student ID or password' });
  }
  attempts.delete(ip);
  res.json({ token: startStudentSession(student), student: studentProfile(student) });
});

app.get('/api/student/me', requireStudent, (req, res) => {
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.student.id);
  if (!student) return res.status(401).json({ error: 'Student login required' });
  res.json({ ...studentProfile(student), unread: unreadCount(student) });
});

app.put('/api/student/profile', requireStudent, (req, res) => {
  const department = String(req.body?.department || '').trim();
  const semester = String(req.body?.semester ?? '').trim();
  if (!department || department.length > 40) return res.status(400).json({ error: 'Choose your department' });
  if (!/^[1-8]$/.test(semester)) return res.status(400).json({ error: 'Semester must be 1 to 8' });
  db.prepare('UPDATE students SET department = ?, semester = ? WHERE id = ?').run(department, Number(semester), req.student.id);
  res.json({ ok: true });
});

app.post('/api/student/logout', requireStudent, (req, res) => {
  studentSessions.delete(String(req.headers['x-student-token']));
  res.json({ ok: true });
});

// ---- staff accounts (admin only) ----
app.get('/api/staff', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT id, username, role FROM admins ORDER BY id').all());
});

app.post('/api/staff', requireAdmin, (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  const role = req.body?.role;
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) return res.status(400).json({ error: 'Username: 3-30 letters, numbers, . _ -' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (password.length > MAX_PASSWORD) return res.status(400).json({ error: 'Password is too long (max 200)' });
  if (role !== undefined && role !== '' && role !== 'staff') return res.status(400).json({ error: 'Only staff accounts can be added. There is one admin.' });
  if (db.prepare('SELECT id FROM admins WHERE username = ?').get(username)) {
    return res.status(409).json({ error: 'That username already exists' });
  }
  const info = db.prepare("INSERT INTO admins (username, password_hash, role) VALUES (?, ?, 'staff')")
    .run(username, hashPassword(password));
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.delete('/api/staff/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT * FROM admins WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
  if (target.role === 'admin' && db.prepare("SELECT COUNT(*) AS c FROM admins WHERE role = 'admin'").get().c <= 1) {
    return res.status(400).json({ error: 'You cannot delete the last admin' });
  }
  db.prepare('DELETE FROM admins WHERE id = ?').run(id);
  for (const [token, u] of sessions) if (u.id === id) sessions.delete(token);
  res.json({ ok: true });
});

// ---- dashboard numbers for logged-in staff ----
app.get('/api/stats', requireAuth, (req, res) => {
  const one = (sql, ...p) => db.prepare(sql).get(...p).c;
  const live = "(expires_at IS NULL OR expires_at >= date('now','localtime'))";
  const stats = {
    total: one('SELECT COUNT(*) AS c FROM notices'),
    active: one(`SELECT COUNT(*) AS c FROM notices WHERE ${live}`),
    expired: one(`SELECT COUNT(*) AS c FROM notices WHERE NOT ${live}`),
    important: one(`SELECT COUNT(*) AS c FROM notices WHERE is_important = 1 AND ${live}`),
    mine: one('SELECT COUNT(*) AS c FROM notices WHERE created_by = ?', req.user.username),
    views: db.prepare('SELECT COALESCE(SUM(views), 0) AS c FROM notices').get().c,
    byCategory: Object.fromEntries(CATEGORIES.map(c => [c, one(`SELECT COUNT(*) AS c FROM notices WHERE category = ? AND ${live}`, c)])),
    topViewed: db.prepare('SELECT id, title, views FROM notices ORDER BY views DESC, id DESC LIMIT 3').all(),
  };
  if (req.user.role === 'admin') {
    stats.students = one('SELECT COUNT(*) AS c FROM students');
    stats.subscribers = countSubscriptions();
  }
  res.json(stats);
});

// ---- student list for admins ----
app.get('/api/students', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT id, student_id, name, department, semester, created_at FROM students ORDER BY id DESC LIMIT 500').all());
});

// An admin adds a student directly (no college code needed). The student can then log in with the ID and password given.
app.post('/api/students', requireAdmin, (req, res) => {
  const { value, error, status } = checkStudentFields(req.body || {});
  if (error) return res.status(status).json({ error });
  const student = insertStudent(value);
  res.status(201).json({ id: student.id, student: studentProfile(student) });
});

app.delete('/api/students/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM students WHERE id = ?').run(id);
  if (!info.changes) return res.status(404).json({ error: 'Student not found' });
  db.prepare('DELETE FROM notice_reads WHERE student_id = ?').run(id);
  for (const [token, s] of studentSessions) if (s.id === id) studentSessions.delete(token);
  res.json({ ok: true });
});

// ---- file upload (PDF, PNG, JPG, WebP; max 5 MB) ----
app.post('/api/upload', requireAuth, express.raw({ type: () => true, limit: '5mb' }), (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ error: 'No file received' });
  const ext = detectType(buf);
  if (!ext) return res.status(400).json({ error: 'Only PDF, PNG, JPG or WebP files are allowed' });
  const file = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, file), buf);
  res.status(201).json({ file, name: cleanName(req.query.name) || `attachment.${ext}` });
});

// ---- notices (public read) ----
const EFFECTIVE_DATE = 'COALESCE(notice_date, date(created_at))';

// ---- push notifications (no login: the browser keeps an anonymous subscription) ----
app.get('/api/push/key', (req, res) => res.json({ key: publicKey }));

// Only real browser push services are accepted, so nobody can make this server send requests to arbitrary addresses.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
function isPushEndpoint(ep) {
  try {
    const u = new URL(ep);
    return u.protocol === 'https:' && !u.username && !u.password && PUSH_HOSTS.test(u.hostname);
  } catch { return false; }
}

app.post('/api/push/subscribe', (req, res) => {
  const { subscription, category, department, semester } = req.body || {};
  const ep = subscription?.endpoint, k = subscription?.keys;
  if (typeof ep !== 'string' || !isPushEndpoint(ep) || ep.length > 600 || !k || typeof k.p256dh !== 'string' || typeof k.auth !== 'string') {
    return res.status(400).json({ error: 'Invalid subscription' });
  }
  if (category && !CATEGORIES.includes(category)) return res.status(400).json({ error: 'Invalid category' });
  if (semester && !/^[1-8]$/.test(String(semester))) return res.status(400).json({ error: 'Semester must be 1 to 8' });
  if (String(department || '').length > 40) return res.status(400).json({ error: 'Department name is too long' });
  if (countSubscriptions() >= 5000) return res.status(503).json({ error: 'Too many subscribers' });
  saveSubscription({ subscription, category, department: String(department || '').trim(), semester: semester ? Number(semester) : null });
  res.status(201).json({ ok: true });
});

app.post('/api/push/unsubscribe', (req, res) => {
  if (typeof req.body?.endpoint === 'string') removeSubscription(req.body.endpoint);
  res.json({ ok: true });
});

// ---- RSS feed of the latest notices ----
const xml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
app.get('/feed.xml', (req, res) => {
  const origin = `${req.protocol}://${req.get('host')}`;
  const rows = db.prepare(
    `SELECT * FROM notices WHERE (expires_at IS NULL OR expires_at >= date('now','localtime'))
     ORDER BY created_at DESC, id DESC LIMIT 20`
  ).all();
  const items = rows.map(n => `
    <item>
      <title>${xml((n.is_important ? '[Important] ' : '') + n.title)}</title>
      <link>${xml(`${origin}/notice.html?id=${n.id}`)}</link>
      <guid>${xml(`${origin}/notice.html?id=${n.id}`)}</guid>
      <category>${xml(n.category)}</category>
      <pubDate>${new Date(n.created_at.replace(' ', 'T') + 'Z').toUTCString()}</pubDate>
      <description>${xml(n.body)}</description>
    </item>`).join('');
  res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>College Notice Board</title>
  <link>${xml(origin)}</link>
  <description>Latest college notices and announcements</description>${items}
</channel></rss>`);
});

app.get('/api/notices', (req, res) => {
  const { q, category, month, important, department, semester, since } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const where = [];
  const params = [];

  // Expired notices are hidden from the main list. They stay reachable in the date archive
  // (when a month is chosen), so nothing is lost, and logged-in staff can ask to see them all.
  const browsingArchive = /^\d{4}-\d{2}$/.test(month || '');
  if (!browsingArchive && !(currentUser(req) && req.query.expired === '1')) {
    where.push("(expires_at IS NULL OR expires_at >= date('now','localtime'))");
  }
  if (q) {
    // escape % and _ so a search for "100%" means exactly that
    const like = '%' + String(q).slice(0, 100).replace(/[\\%_]/g, c => '\\' + c) + '%';
    where.push("(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\')");
    params.push(like, like);
  }
  if (CATEGORIES.includes(category)) {
    where.push('category = ?');
    params.push(category);
  }
  if (/^\d{4}-\d{2}$/.test(month || '')) {
    where.push(`strftime('%Y-%m', ${EFFECTIVE_DATE}) = ?`);
    params.push(month);
  }
  if (important === '1') where.push('is_important = 1');
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(since || '')) {
    where.push('created_at > ?');
    params.push(since);
  }
  if (department) {
    where.push('(department IS NULL OR department = ?)');
    params.push(String(department));
  }
  if (/^[1-8]$/.test(semester || '')) {
    where.push('(semester IS NULL OR semester = ?)');
    params.push(Number(semester));
  }

  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db.prepare(`SELECT COUNT(*) AS c FROM notices ${w}`).get(...params).c;
  const items = db.prepare(
    `SELECT * FROM notices ${w}
     ORDER BY is_important DESC, ${EFFECTIVE_DATE} DESC, created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(...params, limit, (page - 1) * limit);
  const student = currentStudent(req);
  if (student && items.length) {
    const ids = items.map(n => n.id);
    const read = new Set(db.prepare(
      `SELECT notice_id FROM notice_reads WHERE student_id = ? AND notice_id IN (${ids.map(() => '?').join(',')})`
    ).all(student.id, ...ids).map(r => r.notice_id));
    for (const n of items) n.is_read = read.has(n.id);
  }
  if (currentUser(req) && items.length) {
    const counts = db.prepare('SELECT notice_id, COUNT(*) AS c FROM notice_reads GROUP BY notice_id').all();
    const byId = new Map(counts.map(r => [r.notice_id, r.c]));
    for (const n of items) n.readers = byId.get(n.id) || 0; // only staff see how many students read a notice
  }
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

app.get('/api/archive', (req, res) => {
  res.json(db.prepare(
    `SELECT strftime('%Y-%m', ${EFFECTIVE_DATE}) AS month, COUNT(*) AS count FROM notices GROUP BY month ORDER BY month DESC`
  ).all());
});

app.get('/api/notices/:id', (req, res) => {
  const id = Number(req.params.id);
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!notice) return res.status(404).json({ error: 'Notice not found' });
  if (!currentUser(req)) db.prepare('UPDATE notices SET views = views + 1 WHERE id = ?').run(id);
  const student = currentStudent(req);
  if (student) db.prepare('INSERT OR IGNORE INTO notice_reads (student_id, notice_id) VALUES (?, ?)').run(student.id, id);
  res.json(notice);
});

// ---- notices (staff write; staff can only change their own, admins can change all) ----
app.post('/api/notices', requireAuth, (req, res) => {
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  const info = db.prepare(
    `INSERT INTO notices (title, body, category, is_important, link, expires_at, notice_date,
                          department, semester, attachment, attachment_name, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(value.title, value.body, value.category, value.is_important, value.link, value.expires_at,
    value.notice_date, value.department, value.semester, value.attachment, value.attachment_name, req.user.username);
  const id = Number(info.lastInsertRowid);
  res.status(201).json({ id });
  // Tell subscribers in the background; a push failure must never break publishing.
  notifySubscribers({ ...value, id }).then(r => {
    if (r.matched) console.log(`push: notice ${id} sent to ${r.sent} of ${r.matched} matching subscribers`);
  }).catch(err => console.error('push error:', err.message));
});

app.put('/api/notices/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!old) return res.status(404).json({ error: 'Notice not found' });
  if (!canModify(req.user, old)) return res.status(403).json({ error: 'You can only edit your own notices' });
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  db.prepare(
    `UPDATE notices SET title=?, body=?, category=?, is_important=?, link=?, expires_at=?, notice_date=?,
                        department=?, semester=?, attachment=?, attachment_name=? WHERE id=?`
  ).run(value.title, value.body, value.category, value.is_important, value.link, value.expires_at,
    value.notice_date, value.department, value.semester, value.attachment, value.attachment_name, id);
  if (old.attachment && old.attachment !== value.attachment) removeFile(old.attachment);
  res.json({ ok: true });
});

app.delete('/api/notices/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!old) return res.status(404).json({ error: 'Notice not found' });
  if (!canModify(req.user, old)) return res.status(403).json({ error: 'You can only delete your own notices' });
  db.prepare('DELETE FROM notices WHERE id = ?').run(id);
  db.prepare('DELETE FROM notice_reads WHERE notice_id = ?').run(id);
  removeFile(old.attachment);
  res.json({ ok: true });
});

// ---- errors (too-large upload, bad JSON, ...) ----
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'File too large (max 5 MB)' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request data' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Notice portal running at http://localhost:${port}`);
  // Show the address to type on a phone that is on the same Wi-Fi (a phone cannot use "localhost").
  const lan = Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'));
  if (lan.length) {
    console.log('On a phone on the same Wi-Fi, open:');
    for (const i of lan) console.log(`  http://${i.address}:${port}`);
  }
});

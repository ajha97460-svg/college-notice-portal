import express from 'express';
import crypto from 'node:crypto';
import { db, ensureAdmin, verifyPassword } from './db.js';

ensureAdmin();

const app = express();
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

app.use(express.static('public'));

const CATEGORIES = ['exam', 'event', 'general'];
const sessions = new Set(); // in-memory admin tokens (fine for a demo)

// ---- login rate limit: 5 failed attempts per IP, then locked for 10 minutes ----
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60 * 1000;
const attempts = new Map();
const isLocked = ip => {
  const a = attempts.get(ip);
  return !!a && a.count >= MAX_FAILS && a.until > Date.now();
};
function recordFail(ip) {
  const a = attempts.get(ip);
  const count = a && a.until > Date.now() - LOCK_MS ? a.count + 1 : 1;
  attempts.set(ip, { count, until: Date.now() + LOCK_MS });
}

const tokenOf = req => (req.headers.authorization || '').replace('Bearer ', '');
const isAdmin = req => sessions.has(tokenOf(req));

function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Admin login required' });
  next();
}

function validate(body) {
  const title = String(body.title || '').trim();
  const text = String(body.body || '').trim();
  const category = String(body.category || '');
  const link = String(body.link || '').trim();
  const expires = String(body.expires_at || '').trim();
  const department = String(body.department || '').trim();
  const semesterRaw = String(body.semester ?? '').trim();
  if (!title) return { error: 'Title is required' };
  if (title.length > 150) return { error: 'Title is too long (max 150)' };
  if (!text) return { error: 'Details are required' };
  if (!CATEGORIES.includes(category)) return { error: 'Invalid category' };
  if (link && !/^https?:\/\//i.test(link)) return { error: 'Link must start with http:// or https://' };
  if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) return { error: 'Expiry date must be YYYY-MM-DD' };
  if (department.length > 40) return { error: 'Department name is too long' };
  if (semesterRaw && !/^[1-8]$/.test(semesterRaw)) return { error: 'Semester must be 1 to 8' };
  return {
    value: {
      title, body: text, category,
      link: link || null,
      is_important: body.is_important ? 1 : 0,
      expires_at: expires || null,
      department: department || null,
      semester: semesterRaw ? Number(semesterRaw) : null,
    },
  };
}

// ---- auth ----
app.post('/api/login', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  const { username, password } = req.body || {};
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(String(username || ''));
  if (!admin || !verifyPassword(String(password || ''), admin.password_hash)) {
    recordFail(ip);
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  attempts.delete(ip);
  const token = crypto.randomBytes(24).toString('hex');
  sessions.add(token);
  res.json({ token });
});

app.post('/api/logout', requireAdmin, (req, res) => {
  sessions.delete(tokenOf(req));
  res.json({ ok: true });
});

// ---- notices (public read) ----
app.get('/api/notices', (req, res) => {
  const { q, category, month, important, department, semester } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const where = [];
  const params = [];

  // Expired notices are hidden from students; admins can ask to see them.
  if (!(isAdmin(req) && req.query.expired === '1')) {
    where.push("(expires_at IS NULL OR expires_at >= date('now','localtime'))");
  }
  if (q) {
    where.push('(title LIKE ? OR body LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (CATEGORIES.includes(category)) {
    where.push('category = ?');
    params.push(category);
  }
  if (/^\d{4}-\d{2}$/.test(month || '')) {
    where.push("strftime('%Y-%m', created_at) = ?");
    params.push(month);
  }
  if (important === '1') where.push('is_important = 1');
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
    `SELECT * FROM notices ${w} ORDER BY is_important DESC, created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(...params, limit, (page - 1) * limit);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

app.get('/api/archive', (req, res) => {
  res.json(db.prepare(
    "SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS count FROM notices GROUP BY month ORDER BY month DESC"
  ).all());
});

app.get('/api/notices/:id', (req, res) => {
  const id = Number(req.params.id);
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!notice) return res.status(404).json({ error: 'Notice not found' });
  if (!isAdmin(req)) db.prepare('UPDATE notices SET views = views + 1 WHERE id = ?').run(id);
  res.json(notice);
});

// ---- notices (admin write) ----
app.post('/api/notices', requireAdmin, (req, res) => {
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  const info = db.prepare(
    `INSERT INTO notices (title, body, category, is_important, link, expires_at, department, semester)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(value.title, value.body, value.category, value.is_important, value.link,
    value.expires_at, value.department, value.semester);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/notices/:id', requireAdmin, (req, res) => {
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  const info = db.prepare(
    `UPDATE notices SET title=?, body=?, category=?, is_important=?, link=?, expires_at=?, department=?, semester=?
     WHERE id=?`
  ).run(value.title, value.body, value.category, value.is_important, value.link,
    value.expires_at, value.department, value.semester, Number(req.params.id));
  if (!info.changes) return res.status(404).json({ error: 'Notice not found' });
  res.json({ ok: true });
});

app.delete('/api/notices/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM notices WHERE id = ?').run(Number(req.params.id));
  if (!info.changes) return res.status(404).json({ error: 'Notice not found' });
  res.json({ ok: true });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Notice portal running at http://localhost:${port}`));

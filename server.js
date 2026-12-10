import express from 'express';
import crypto from 'node:crypto';
import { db, ensureAdmin, verifyPassword } from './db.js';

ensureAdmin();

const app = express();
app.use(express.json());
app.use(express.static('public'));

const CATEGORIES = ['exam', 'event', 'general'];
const sessions = new Set(); // in-memory admin tokens (fine for a demo)

function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!sessions.has(token)) return res.status(401).json({ error: 'Admin login required' });
  next();
}

function validate(body) {
  const title = String(body.title || '').trim();
  const text = String(body.body || '').trim();
  const category = String(body.category || '');
  const link = String(body.link || '').trim();
  if (!title) return { error: 'Title is required' };
  if (!text) return { error: 'Details are required' };
  if (!CATEGORIES.includes(category)) return { error: 'Invalid category' };
  if (link && !/^https?:\/\//i.test(link)) return { error: 'Link must start with http:// or https://' };
  return { value: { title, body: text, category, link: link || null, is_important: body.is_important ? 1 : 0 } };
}

// ---- auth ----
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(String(username || ''));
  if (!admin || !verifyPassword(String(password || ''), admin.password_hash)) {
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  sessions.add(token);
  res.json({ token });
});

app.post('/api/logout', requireAdmin, (req, res) => {
  sessions.delete((req.headers.authorization || '').replace('Bearer ', ''));
  res.json({ ok: true });
});

// ---- notices (public read) ----
app.get('/api/notices', (req, res) => {
  const { q, category, month, important } = req.query;
  const where = [];
  const params = [];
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
  const sql = `SELECT * FROM notices ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY is_important DESC, created_at DESC, id DESC`;
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/archive', (req, res) => {
  res.json(db.prepare(
    "SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS count FROM notices GROUP BY month ORDER BY month DESC"
  ).all());
});

app.get('/api/notices/:id', (req, res) => {
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(Number(req.params.id));
  if (!notice) return res.status(404).json({ error: 'Notice not found' });
  res.json(notice);
});

// ---- notices (admin write) ----
app.post('/api/notices', requireAdmin, (req, res) => {
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  const info = db.prepare(
    'INSERT INTO notices (title, body, category, is_important, link) VALUES (?, ?, ?, ?, ?)'
  ).run(value.title, value.body, value.category, value.is_important, value.link);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.put('/api/notices/:id', requireAdmin, (req, res) => {
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  const info = db.prepare(
    'UPDATE notices SET title=?, body=?, category=?, is_important=?, link=? WHERE id=?'
  ).run(value.title, value.body, value.category, value.is_important, value.link, Number(req.params.id));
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

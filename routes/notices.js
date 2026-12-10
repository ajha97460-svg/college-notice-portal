// Notices: public reading (list, search, archive, details) and staff writing (create, edit, delete).
import express from 'express';
import { db } from '../db.js';
import { notifySubscribers } from '../push.js';
import { CATEGORIES } from '../lib/config.js';
import { currentUser, currentStudent, requireAuth, canModify } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import { removeFile } from '../lib/files.js';

const router = express.Router();

const EFFECTIVE_DATE = 'COALESCE(notice_date, date(created_at))';

router.get('/notices', (req, res) => {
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
    where.push("(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR title_ne LIKE ? ESCAPE '\\' OR body_ne LIKE ? ESCAPE '\\')");
    params.push(like, like, like, like);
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

router.get('/archive', (req, res) => {
  res.json(db.prepare(
    `SELECT strftime('%Y-%m', ${EFFECTIVE_DATE}) AS month, COUNT(*) AS count FROM notices GROUP BY month ORDER BY month DESC`
  ).all());
});

router.get('/notices/:id', (req, res) => {
  const id = Number(req.params.id);
  const notice = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!notice) return res.status(404).json({ error: 'Notice not found' });
  if (!currentUser(req)) db.prepare('UPDATE notices SET views = views + 1 WHERE id = ?').run(id);
  const student = currentStudent(req);
  if (student) db.prepare('INSERT OR IGNORE INTO notice_reads (student_id, notice_id) VALUES (?, ?)').run(student.id, id);
  res.json(notice);
});

// ---- staff write; staff can only change their own, the admin can change all ----
router.post('/notices', requireAuth, (req, res) => {
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  const info = db.prepare(
    `INSERT INTO notices (title, body, category, is_important, link, expires_at, notice_date,
                          department, semester, attachment, attachment_name, created_by, title_ne, body_ne)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(value.title, value.body, value.category, value.is_important, value.link, value.expires_at,
    value.notice_date, value.department, value.semester, value.attachment, value.attachment_name, req.user.username, value.title_ne, value.body_ne);
  const id = Number(info.lastInsertRowid);
  res.status(201).json({ id });
  // Tell subscribers in the background; a push failure must never break publishing.
  notifySubscribers({ ...value, id }).then(r => {
    if (r.matched) console.log(`push: notice ${id} sent to ${r.sent} of ${r.matched} matching subscribers`);
  }).catch(err => console.error('push error:', err.message));
});

router.put('/notices/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!old) return res.status(404).json({ error: 'Notice not found' });
  if (!canModify(req.user, old)) return res.status(403).json({ error: 'You can only edit your own notices' });
  const { value, error } = validate(req.body || {});
  if (error) return res.status(400).json({ error });
  db.prepare(
    `UPDATE notices SET title=?, body=?, category=?, is_important=?, link=?, expires_at=?, notice_date=?,
                        department=?, semester=?, attachment=?, attachment_name=?, title_ne=?, body_ne=? WHERE id=?`
  ).run(value.title, value.body, value.category, value.is_important, value.link, value.expires_at,
    value.notice_date, value.department, value.semester, value.attachment, value.attachment_name, value.title_ne, value.body_ne, id);
  if (old.attachment && old.attachment !== value.attachment) removeFile(old.attachment);
  res.json({ ok: true });
});

router.delete('/notices/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const old = db.prepare('SELECT * FROM notices WHERE id = ?').get(id);
  if (!old) return res.status(404).json({ error: 'Notice not found' });
  if (!canModify(req.user, old)) return res.status(403).json({ error: 'You can only delete your own notices' });
  db.prepare('DELETE FROM notices WHERE id = ?').run(id);
  db.prepare('DELETE FROM notice_reads WHERE notice_id = ?').run(id);
  removeFile(old.attachment);
  res.json({ ok: true });
});

export default router;

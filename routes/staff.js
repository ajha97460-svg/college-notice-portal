// Staff accounts. Only the admin can list, add or remove them. There is exactly one admin, and the admin can only add STAFF.
import express from 'express';
import { db, hashPassword } from '../db.js';
import { MAX_PASSWORD } from '../lib/config.js';
import { sessions, requireAdmin } from '../lib/auth.js';

const router = express.Router();

router.get('/staff', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT id, username, role FROM admins ORDER BY id').all());
});

router.post('/staff', requireAdmin, (req, res) => {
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

router.delete('/staff/:id', requireAdmin, (req, res) => {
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

export default router;

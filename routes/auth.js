// Staff login, "who am I" and logout.
import express from 'express';
import { db, verifyPassword } from '../db.js';
import { MAX_PASSWORD } from '../lib/config.js';
import { sessions, isLocked, recordFail, clearFails, openSession, requireAuth, tokenOf } from '../lib/auth.js';

const router = express.Router();

router.post('/login', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  const { username, password } = req.body || {};
  if (String(password || '').length > MAX_PASSWORD) return res.status(400).json({ error: 'Password is too long' });
  const user = db.prepare('SELECT * FROM admins WHERE username = ?').get(String(username || ''));
  if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
    recordFail(ip);
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  clearFails(ip);
  const token = openSession(sessions, { id: user.id, username: user.username, role: user.role });
  res.json({ token, username: user.username, role: user.role });
});

router.get('/me', requireAuth, (req, res) => res.json({ username: req.user.username, role: req.user.role }));

router.post('/logout', requireAuth, (req, res) => {
  sessions.delete(tokenOf(req));
  res.json({ ok: true });
});

export default router;

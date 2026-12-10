// Dashboard numbers for logged-in staff.
import express from 'express';
import { db } from '../db.js';
import { countSubscriptions } from '../push.js';
import { CATEGORIES } from '../lib/config.js';
import { requireAuth } from '../lib/auth.js';

const router = express.Router();

router.get('/stats', requireAuth, (req, res) => {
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

export default router;

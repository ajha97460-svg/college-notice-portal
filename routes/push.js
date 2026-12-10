// Push notifications (no login: the browser keeps an anonymous subscription). Mounted at /api/push.
import express from 'express';
import { publicKey, saveSubscription, removeSubscription, countSubscriptions } from '../push.js';
import { CATEGORIES } from '../lib/config.js';

const router = express.Router();

router.get('/key', (req, res) => res.json({ key: publicKey }));

// Only real browser push services are accepted, so nobody can make this server send requests to arbitrary addresses.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
function isPushEndpoint(ep) {
  try {
    const u = new URL(ep);
    return u.protocol === 'https:' && !u.username && !u.password && PUSH_HOSTS.test(u.hostname);
  } catch { return false; }
}

router.post('/subscribe', (req, res) => {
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

router.post('/unsubscribe', (req, res) => {
  if (typeof req.body?.endpoint === 'string') removeSubscription(req.body.endpoint);
  res.json({ ok: true });
});

export default router;

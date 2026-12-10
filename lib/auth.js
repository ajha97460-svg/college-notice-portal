// Who is logged in: sessions, the login rate limit, and the guards that protect routes.
import crypto from 'node:crypto';
import { MAX_FAILS, LOCK_MS, SESSION_MS } from './config.js';

export const sessions = new Map(); // token -> { id, username, role } (in memory, fine for a demo)
export const studentSessions = new Map(); // student token -> { id, student_id, name } (separate from staff sessions)

// ---- login rate limit: 5 failed attempts per IP, then locked for 10 minutes ----
const attempts = new Map();
export const isLocked = ip => {
  const a = attempts.get(ip);
  return !!a && a.count >= MAX_FAILS && a.until > Date.now();
};
export function recordFail(ip) {
  const a = attempts.get(ip);
  const windowOpen = !!a && a.until > Date.now(); // once the lock time has passed, counting starts again from 1
  attempts.set(ip, { count: windowOpen ? a.count + 1 : 1, until: Date.now() + LOCK_MS });
}
export const clearFails = ip => attempts.delete(ip);

// Sessions live in memory and expire, so a stolen or forgotten token stops working.
export function openSession(map, data) {
  const token = crypto.randomBytes(24).toString('hex');
  map.set(token, { ...data, exp: Date.now() + SESSION_MS });
  return token;
}
export function readSession(map, token) {
  const s = map.get(token);
  if (!s) return undefined;
  if (s.exp < Date.now()) { map.delete(token); return undefined; }
  return s;
}

export const tokenOf = req => (req.headers.authorization || '').replace('Bearer ', '');
export const currentUser = req => readSession(sessions, tokenOf(req));
export const currentStudent = req => readSession(studentSessions, String(req.headers['x-student-token'] || ''));

export function requireStudent(req, res, next) {
  const st = currentStudent(req);
  if (!st) return res.status(401).json({ error: 'Student login required' });
  req.student = st;
  next();
}
export function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  req.user = user;
  next();
}
export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    next();
  });
}
// Staff may change only their own notices. The admin may change all of them.
export const canModify = (user, notice) => user.role === 'admin' || notice.created_by === user.username;

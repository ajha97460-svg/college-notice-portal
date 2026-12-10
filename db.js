import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';

export const db = new DatabaseSync(process.env.DB_PATH || 'notices.db');

db.exec(`
CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('exam','event','general')),
  is_important INTEGER NOT NULL DEFAULT 0,
  link TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);
`);

// Migration: columns added after the first version (safe to run on old databases)
const existing = db.prepare('PRAGMA table_info(notices)').all().map(c => c.name);
const added = [
  ['expires_at', 'TEXT'],                       // YYYY-MM-DD, notice hidden after this day
  ['department', 'TEXT'],                       // null = all departments
  ['semester', 'INTEGER'],                      // null = all semesters
  ['views', 'INTEGER NOT NULL DEFAULT 0'],      // times the details page was opened
];
for (const [name, ddl] of added) {
  if (!existing.includes(name)) db.exec(`ALTER TABLE notices ADD COLUMN ${name} ${ddl}`);
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export function ensureAdmin() {
  const username = process.env.ADMIN_USER || 'admin';
  const password = process.env.ADMIN_PASS || 'admin123';
  const exists = db.prepare('SELECT id FROM admins WHERE username = ?').get(username);
  if (!exists) {
    db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)')
      .run(username, hashPassword(password));
  }
}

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
CREATE TABLE IF NOT EXISTS push_subs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  category TEXT,
  department TEXT,
  semester INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT UNIQUE NOT NULL,       -- roll / registration number given by the college
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notice_reads (
  student_id INTEGER NOT NULL,
  notice_id INTEGER NOT NULL,
  read_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (student_id, notice_id)
);
`);

// Migration: columns added after the first version (safe to run on old databases)
function addMissingColumns(table, columns) {
  const existing = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
  for (const [name, ddl] of columns) {
    if (!existing.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddl}`);
  }
}

addMissingColumns('notices', [
  ['expires_at', 'TEXT'],                       // YYYY-MM-DD, notice hidden after this day
  ['department', 'TEXT'],                       // null = all departments
  ['semester', 'INTEGER'],                      // null = all semesters
  ['views', 'INTEGER NOT NULL DEFAULT 0'],      // times the details page was opened
  ['notice_date', 'TEXT'],                      // YYYY-MM-DD date shown on the notice (null = publish date)
  ['attachment', 'TEXT'],                       // stored file name in uploads/
  ['attachment_name', 'TEXT'],                  // original file name shown to users
  ['created_by', 'TEXT'],                       // username of the author
  ['title_ne', 'TEXT'],                         // optional Nepali title, written by staff
  ['body_ne', 'TEXT'],                          // optional Nepali details, written by staff
]);

addMissingColumns('admins', [
  ['role', "TEXT NOT NULL DEFAULT 'admin'"],    // 'admin' (full control) or 'staff' (own notices only)
]);

// Indexes keep the list, archive and read-count queries fast as notices grow.
db.exec(`
CREATE INDEX IF NOT EXISTS idx_notices_created ON notices(created_at);
CREATE INDEX IF NOT EXISTS idx_notices_category ON notices(category);
CREATE INDEX IF NOT EXISTS idx_reads_notice ON notice_reads(notice_id);
`);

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
  if (process.env.NODE_ENV === 'production' && !process.env.ADMIN_PASS) {
    throw new Error('Set ADMIN_PASS before running in production (the default demo password is public).');
  }
  const password = process.env.ADMIN_PASS || 'admin123';
  const exists = db.prepare('SELECT id FROM admins WHERE username = ?').get(username);
  if (!exists) {
    db.prepare("INSERT INTO admins (username, password_hash, role) VALUES (?, ?, 'admin')")
      .run(username, hashPassword(password));
  }
}

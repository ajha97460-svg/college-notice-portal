// Shared settings. They are read once, when the server starts.
import fs from 'node:fs';
import path from 'node:path';

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const CATEGORIES = ['exam', 'event', 'general'];
export const ATTACHMENT_RE = /^[a-f0-9]{32}\.(pdf|png|jpg|webp)$/;
export const MAX_PASSWORD = 200; // scrypt on a huge password would waste server time

if (process.env.NODE_ENV === 'production' && !process.env.STUDENT_CODE) {
  throw new Error('Set STUDENT_CODE before running in production (the default demo code is public).');
}
export const STUDENT_CODE = process.env.STUDENT_CODE || 'college2026'; // the college shares this code so only members can register

// login rate limit: 5 failed attempts per IP, then locked for 10 minutes
export const MAX_FAILS = 5;
export const LOCK_MS = Number(process.env.LOGIN_LOCK_MS) || 10 * 60 * 1000;
export const SESSION_MS = Number(process.env.SESSION_MS) || 12 * 60 * 60 * 1000; // logins expire after 12 hours

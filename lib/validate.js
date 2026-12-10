// Checks a notice before it is saved. The server never trusts what the browser sent.
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR, CATEGORIES, ATTACHMENT_RE } from './config.js';
import { cleanName } from './files.js';

// A real calendar date in YYYY-MM-DD form (rejects 2026-13-45 and 2026-02-30).
export function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function validate(body) {
  const title = String(body.title || '').trim();
  const text = String(body.body || '').trim();
  const category = String(body.category || '');
  const link = String(body.link || '').trim();
  const expires = String(body.expires_at || '').trim();
  const noticeDate = String(body.notice_date || '').trim();
  const department = String(body.department || '').trim();
  const semesterRaw = String(body.semester ?? '').trim();
  const attachment = String(body.attachment || '').trim();
  const titleNe = String(body.title_ne || '').trim();   // optional Nepali version of the title
  const bodyNe = String(body.body_ne || '').trim();     // optional Nepali version of the details
  if (!title) return { error: 'Title is required' };
  if (title.length > 150) return { error: 'Title is too long (max 150)' };
  if (!text) return { error: 'Details are required' };
  if (text.length > 5000) return { error: 'Details are too long (max 5000 characters)' };
  if (titleNe.length > 150) return { error: 'Nepali title is too long (max 150)' };
  if (bodyNe.length > 5000) return { error: 'Nepali details are too long (max 5000 characters)' };
  if (!CATEGORIES.includes(category)) return { error: 'Invalid category' };
  if (link.length > 500) return { error: 'Link is too long (max 500)' };
  if (link && !/^https?:\/\//i.test(link)) return { error: 'Link must start with http:// or https://' };
  if (expires && !isRealDate(expires)) return { error: 'Expiry date must be a real date (YYYY-MM-DD)' };
  if (noticeDate && !isRealDate(noticeDate)) return { error: 'Notice date must be a real date (YYYY-MM-DD)' };
  if (department.length > 40) return { error: 'Department name is too long' };
  if (semesterRaw && !/^[1-8]$/.test(semesterRaw)) return { error: 'Semester must be 1 to 8' };
  if (attachment) {
    if (!ATTACHMENT_RE.test(attachment) || !fs.existsSync(path.join(UPLOAD_DIR, attachment))) {
      return { error: 'Attachment not found. Upload the file again.' };
    }
  }
  return {
    value: {
      title, body: text, category,
      title_ne: titleNe || null,
      body_ne: bodyNe || null,
      link: link || null,
      is_important: body.is_important ? 1 : 0,
      expires_at: expires || null,
      notice_date: noticeDate || null,
      department: department || null,
      semester: semesterRaw ? Number(semesterRaw) : null,
      attachment: attachment || null,
      attachment_name: attachment ? (cleanName(body.attachment_name) || attachment) : null,
    },
  };
}

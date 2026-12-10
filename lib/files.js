// Uploaded files: type check by content (not by file name), safe names, and removal.
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR, ATTACHMENT_RE } from './config.js';

export function detectType(buf) {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}
export const cleanName = n => String(n || '').replace(/[\\/]/g, '').replace(/[^\x20-\x7e]/g, '').trim().slice(0, 120);
export const removeFile = name => {
  if (name && ATTACHMENT_RE.test(name)) fs.rmSync(path.join(UPLOAD_DIR, name), { force: true });
};

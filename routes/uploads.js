// File upload for attachments (PDF, PNG, JPG, WebP; max 5 MB). The type is checked by content.
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from '../lib/config.js';
import { requireAuth } from '../lib/auth.js';
import { detectType, cleanName } from '../lib/files.js';

const router = express.Router();

router.post('/upload', requireAuth, express.raw({ type: () => true, limit: '5mb' }), (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ error: 'No file received' });
  const ext = detectType(buf);
  if (!ext) return res.status(400).json({ error: 'Only PDF, PNG, JPG or WebP files are allowed' });
  const file = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, file), buf);
  res.status(201).json({ file, name: cleanName(req.query.name) || `attachment.${ext}` });
});

export default router;

// College Notice Portal - the web server.
// This file only sets the server up. The work is split by topic:
//   lib/      settings, login guards, file checks, notice validation
//   routes/   one file per topic: auth, students, staff, stats, uploads, push, feed, notices
//   db.js     the database      push.js + match.js     browser push notifications
import express from 'express';
import path from 'node:path';
import os from 'node:os';
import { ensureAdmin } from './db.js';
import { UPLOAD_DIR } from './lib/config.js';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/students.js';
import staffRoutes from './routes/staff.js';
import statsRoutes from './routes/stats.js';
import uploadRoutes from './routes/uploads.js';
import pushRoutes from './routes/push.js';
import feedRoutes from './routes/feed.js';
import noticeRoutes from './routes/notices.js';

ensureAdmin();

const app = express();
app.disable('x-powered-by'); // do not announce the framework to every visitor
app.use(express.json());

// Request log: shows every API call the pages make (method, URL, status, time)
app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  const start = Date.now();
  res.on('finish', () => {
    const time = new Date().toLocaleTimeString();
    console.log(`[${time}] ${req.method.padEnd(6)} ${req.originalUrl}  ->  ${res.statusCode}  (${Date.now() - start} ms)`);
  });
  next();
});

// Pages and API answers that depend on who is logged in must never be cached or restored from the back button.
app.use((req, res, next) => {
  // Basic hardening headers on every response.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (req.path.startsWith('/api/') || req.path === '/admin.html' || req.path === '/student.html') {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// ---- pages and files ----
// three.js (3D banner) is served from this project's own node_modules, so no internet or CDN is needed.
app.use('/vendor/three', express.static(path.resolve('node_modules/three/build'), { maxAge: '1d' }));
// The page font (Plus Jakarta Sans, SIL Open Font Licence) is also served from node_modules, so no Google Fonts or internet is needed.
app.use('/vendor/fonts', express.static(path.resolve('node_modules/@fontsource-variable/plus-jakarta-sans/files'), { maxAge: '7d' }));
// The 3D student page is the home page. The older design stays at /classic. Old notice links (RSS, push) open the new notice window.
app.get('/', (req, res) => res.sendFile(path.resolve('public/new.html')));
app.get('/favicon.ico', (req, res) => res.redirect(301, '/favicon.png')); // browsers ask for this address by themselves
app.get('/classic', (req, res) => res.sendFile(path.resolve('public/index.html')));
app.get('/notice.html', (req, res, next) => (/^\d+$/.test(String(req.query.id || '')) ? res.redirect(302, '/#/notice/' + req.query.id) : next()));
app.use(express.static('public', { index: false }));
app.use('/uploads', express.static(UPLOAD_DIR, {
  setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

// ---- the API, one file per topic ----
app.use('/api', authRoutes);       // staff login, who am I, logout
app.use('/api', studentRoutes);    // student accounts and the admin's student tools
app.use('/api', staffRoutes);      // staff accounts (admin only)
app.use('/api', statsRoutes);      // dashboard numbers
app.use('/api', uploadRoutes);     // attachment upload
app.use('/api/push', pushRoutes);  // browser push subscriptions
app.use(feedRoutes);               // /feed.xml
app.use('/api', noticeRoutes);     // notices and the archive

// ---- errors (too-large upload, bad JSON, ...) ----
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'File too large (max 5 MB)' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request data' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Notice portal running at http://localhost:${port}`);
  // Show the address to type on a phone that is on the same Wi-Fi (a phone cannot use "localhost").
  const lan = Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'));
  if (lan.length) {
    console.log('On a phone on the same Wi-Fi, open:');
    for (const i of lan) console.log(`  http://${i.address}:${port}`);
  }
});

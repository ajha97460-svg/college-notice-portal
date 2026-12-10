import fs from 'node:fs';
import { createRequire } from 'node:module';
import { db } from './db.js';
import { matches } from './match.js';

// web-push is a CommonJS package, so it is loaded with require.
const webpush = createRequire(import.meta.url)('web-push');

// VAPID keys identify this server to the browser's push service.
// They come from the environment, or are generated once and saved in vapid.json (not committed).
const KEY_FILE = process.env.VAPID_FILE || 'vapid.json';
function loadKeys() {
  if (process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE) {
    return { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE };
  }
  if (fs.existsSync(KEY_FILE)) return JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'));
  const keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(KEY_FILE, JSON.stringify(keys));
  return keys;
}
const keys = loadKeys();
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:notices@college.local', keys.publicKey, keys.privateKey);

export const publicKey = keys.publicKey;

export function saveSubscription({ subscription, category, department, semester }) {
  db.prepare(
    `INSERT INTO push_subs (endpoint, p256dh, auth, category, department, semester)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth,
       category = excluded.category, department = excluded.department, semester = excluded.semester`
  ).run(subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth,
    category || null, department || null, semester || null);
}

export const removeSubscription = endpoint =>
  db.prepare('DELETE FROM push_subs WHERE endpoint = ?').run(endpoint);

export const countSubscriptions = () => db.prepare('SELECT COUNT(*) AS c FROM push_subs').get().c;

// Sends a push to every matching subscriber. `send` can be replaced in tests.
export async function notifySubscribers(notice, send = webpush.sendNotification) {
  const subs = db.prepare('SELECT * FROM push_subs').all().filter(s => matches(s, notice));
  const payload = JSON.stringify({
    title: (notice.is_important ? 'Important: ' : '') + notice.title,
    body: notice.body.length > 110 ? notice.body.slice(0, 110) + '...' : notice.body,
    url: `/notice.html?id=${notice.id}`,
  });
  let sent = 0;
  await Promise.allSettled(subs.map(async s => {
    try {
      await send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 });
      sent++;
    } catch (err) {
      // The browser says this subscription is gone: forget it.
      if (err.statusCode === 404 || err.statusCode === 410) removeSubscription(s.endpoint);
      else console.error('push failed:', err.statusCode || err.message);
    }
  }));
  return { matched: subs.length, sent };
}

// RSS feed of the latest notices, at /feed.xml.
import express from 'express';
import { db } from '../db.js';

const router = express.Router();

const xml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

router.get('/feed.xml', (req, res) => {
  const origin = `${req.protocol}://${req.get('host')}`;
  const rows = db.prepare(
    `SELECT * FROM notices WHERE (expires_at IS NULL OR expires_at >= date('now','localtime'))
     ORDER BY created_at DESC, id DESC LIMIT 20`
  ).all();
  const items = rows.map(n => `
    <item>
      <title>${xml((n.is_important ? '[Important] ' : '') + n.title)}</title>
      <link>${xml(`${origin}/notice.html?id=${n.id}`)}</link>
      <guid>${xml(`${origin}/notice.html?id=${n.id}`)}</guid>
      <category>${xml(n.category)}</category>
      <pubDate>${new Date(n.created_at.replace(' ', 'T') + 'Z').toUTCString()}</pubDate>
      <description>${xml(n.body)}</description>
    </item>`).join('');
  res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>College Notice Board</title>
  <link>${xml(origin)}</link>
  <description>Latest college notices and announcements</description>${items}
</channel></rss>`);
});

export default router;

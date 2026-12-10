import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { matches } from '../match.js';

test('matching: empty preference means everything', () => {
  const n = { category: 'exam', department: 'BCA', semester: 4 };
  assert.equal(matches({}, n), true);
  assert.equal(matches({ category: 'exam' }, n), true);
  assert.equal(matches({ category: 'event' }, n), false);
});

test('matching: department and semester', () => {
  assert.equal(matches({ department: 'BCA' }, { category: 'general', department: 'BBA' }), false);
  assert.equal(matches({ department: 'BCA' }, { category: 'general', department: 'BCA' }), true);
  assert.equal(matches({ department: 'BCA', semester: 4 }, { category: 'general', department: null, semester: null }), true);
  assert.equal(matches({ semester: 4 }, { category: 'general', semester: 2 }), false);
  assert.equal(matches({ semester: '4' }, { category: 'general', semester: 4 }), true);
});

// ---- HTTP side: subscribe API, RSS feed, "since" filter ----
const PORT = 3998;
const base = `http://127.0.0.1:${PORT}`;
let child, dir, token;
const call = (path, { method = 'GET', body, auth } = {}) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
const sub = (n = 1) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/test${n}`, keys: { p256dh: 'BPubKeyExample', auth: 'authsecret' } });

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'push-test-'));
  child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(dir, 't.db'), UPLOAD_DIR: join(dir, 'up'), VAPID_FILE: join(dir, 'vapid.json') },
    stdio: 'ignore',
  });
  for (let i = 0; i < 300; i++) {
    try { await fetch(base + '/api/archive'); break; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  token = (await (await call('/api/login', { method: 'POST', body: { username: 'admin', password: 'admin123' } })).json()).token;
});
after(() => { child.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* may be locked */ } });

test('server hands out a VAPID public key', async () => {
  const { key } = await (await call('/api/push/key')).json();
  assert.ok(typeof key === 'string' && key.length > 40);
});

test('subscribe validates input and works without login', async () => {
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: sub(1), category: 'exam' } })).status, 201);
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: sub(1), category: 'exam' } })).status, 201, 'same endpoint updates, not duplicates');
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: { endpoint: 'http://insecure.test/x', keys: { p256dh: 'a', auth: 'b' } } } })).status, 400);
  // only real browser push services are accepted (no server-side requests to arbitrary addresses)
  for (const bad of ['https://internal.example/x', 'https://localhost/x', 'https://fcm.googleapis.com.evil.test/x', 'https://user:pw@fcm.googleapis.com/x']) {
    assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: { endpoint: bad, keys: { p256dh: 'a', auth: 'b' } } } })).status, 400, bad);
  }
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: { endpoint: 'https://x.test/1' } } })).status, 400);
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: sub(2), category: 'bad' } })).status, 400);
  assert.equal((await call('/api/push/subscribe', { method: 'POST', body: { subscription: sub(2), semester: 9 } })).status, 400);
  assert.equal((await call('/api/push/unsubscribe', { method: 'POST', body: { endpoint: sub(1).endpoint } })).status, 200);
});

test('publishing still succeeds when push delivery fails (fake endpoints)', async () => {
  await call('/api/push/subscribe', { method: 'POST', body: { subscription: sub(3), category: 'exam' } });
  const res = await call('/api/notices', { method: 'POST', body: { title: 'Exam today', body: 'Bring ID', category: 'exam', is_important: true }, auth: token });
  assert.equal(res.status, 201);
});

test('RSS feed lists notices and escapes markup', async () => {
  await call('/api/notices', { method: 'POST', body: { title: 'Fish & <Chips>', body: 'a < b', category: 'general' }, auth: token });
  const res = await call('/feed.xml');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /rss\+xml/);
  const text = await res.text();
  assert.ok(text.includes('<rss version="2.0">'));
  assert.ok(text.includes('Fish &amp; &lt;Chips&gt;'));
  assert.ok(!text.includes('<Chips>'));
});

test('"since" returns only newer notices', async () => {
  const all = (await (await call('/api/notices')).json()).total;
  assert.ok(all >= 2);
  const future = (await (await call('/api/notices?since=2999-01-01 00:00:00')).json()).total;
  assert.equal(future, 0);
  const past = (await (await call('/api/notices?since=2000-01-01 00:00:00')).json()).total;
  assert.equal(past, all);
});


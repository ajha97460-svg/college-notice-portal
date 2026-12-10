import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 3996;
const base = `http://127.0.0.1:${PORT}`;
let child, dir;
const call = (path, { method = 'GET', body, admin } = {}) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(admin ? { Authorization: `Bearer ${admin}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
const login = (password) => call('/api/login', { method: 'POST', body: { username: 'admin', password } });
const sleep = ms => new Promise(r => setTimeout(r, ms));

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'sec-test-'));
  child = spawn(process.execPath, ['server.js'], {
    // short times so the test can see a lock expire and a session expire
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(dir, 's.db'), UPLOAD_DIR: join(dir, 'up'), VAPID_FILE: join(dir, 'v.json'), LOGIN_LOCK_MS: '1500', SESSION_MS: '2000' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 300; i++) {
    try { await fetch(base + '/api/archive'); break; } catch { await sleep(100); }
  }
});
after(() => { child.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* may be locked */ } });

test('security headers are sent on every response', async () => {
  for (const path of ['/', '/api/notices', '/admin.html']) {
    const res = await call(path);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', path);
    assert.equal(res.headers.get('x-frame-options'), 'DENY', path);
    assert.equal(res.headers.get('referrer-policy'), 'same-origin', path);
  }
});

test('very long passwords are refused before any expensive hashing', async () => {
  assert.equal((await login('p'.repeat(201))).status, 400);
});
test('login lock lifts after the lock time, and counting starts again (one wrong try is not a new lock)', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await login('wrong')).status, 401);
  assert.equal((await login('wrong')).status, 429, 'locked after 5 failures');
  assert.equal((await login('admin123')).status, 429, 'even the right password is refused while locked');
  await sleep(2600); // lock time (1.5 s) has passed, with a wide margin so a slow or busy PC cannot make this flaky
  assert.equal((await login('wrong')).status, 401, 'one wrong try after the lock must be a normal failure, not a new lock');
  assert.equal((await login('admin123')).status, 200, 'the right password works again');
});

test('sessions expire', async () => {
  const { token } = await (await login('admin123')).json();
  assert.equal((await call('/api/me', { admin: token })).status, 200);
  await sleep(2300); // session time is 2 s
  assert.equal((await call('/api/me', { admin: token })).status, 401);
  assert.equal((await call('/api/notices', { method: 'POST', body: { title: 't', body: 'b', category: 'general' }, admin: token })).status, 401);
});


test('the server does not announce Express in its headers', async () => {
  const res = await fetch(`${base}/api/archive`);
  assert.equal(res.headers.get('x-powered-by'), null);
});

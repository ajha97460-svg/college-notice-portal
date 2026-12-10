import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 3999;
const base = `http://localhost:${PORT}`;
let child, dir, token;

const call = (path, { method = 'GET', body, auth } = {}) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
const json = async res => res.json();
const make = (extra = {}) => ({ title: 'T', body: 'B', category: 'general', ...extra });

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'notice-test-'));
  child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(dir, 'test.db'), UPLOAD_DIR: join(dir, 'uploads') },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try { await fetch(base + '/api/archive'); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('server did not start');
});

after(() => {
  child.kill();
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* file may still be locked */ }
});

test('publishing requires admin login', async () => {
  const res = await call('/api/notices', { method: 'POST', body: make() });
  assert.equal(res.status, 401);
});

test('wrong password is rejected, correct password gives a token', async () => {
  assert.equal((await call('/api/login', { method: 'POST', body: { username: 'admin', password: 'nope' } })).status, 401);
  const ok = await call('/api/login', { method: 'POST', body: { username: 'admin', password: 'admin123' } });
  assert.equal(ok.status, 200);
  token = (await json(ok)).token;
  assert.ok(token);
});

test('validation rejects bad input', async () => {
  const bad = [
    make({ title: '' }), make({ category: 'nope' }), make({ link: 'javascript:alert(1)' }),
    make({ expires_at: '31/12/2026' }), make({ semester: 9 }),
  ];
  for (const b of bad) assert.equal((await call('/api/notices', { method: 'POST', body: b, auth: token })).status, 400);
});

test('create, read, edit and delete a notice', async () => {
  const created = await call('/api/notices', { method: 'POST', body: make({ title: 'Hello', body: 'World' }), auth: token });
  assert.equal(created.status, 201);
  const { id } = await json(created);
  assert.equal((await json(await call(`/api/notices/${id}`))).title, 'Hello');
  assert.equal((await call(`/api/notices/${id}`, { method: 'PUT', body: make({ title: 'Edited' }), auth: token })).status, 200);
  assert.equal((await json(await call(`/api/notices/${id}`))).title, 'Edited');
  assert.equal((await call(`/api/notices/${id}`, { method: 'DELETE', auth: token })).status, 200);
  assert.equal((await call(`/api/notices/${id}`)).status, 404);
});

test('important notices come first; search and category filters work', async () => {
  await call('/api/notices', { method: 'POST', body: make({ title: 'Plain library notice', category: 'general' }), auth: token });
  await call('/api/notices', { method: 'POST', body: make({ title: 'Exam routine', category: 'exam', is_important: true }), auth: token });
  const all = await json(await call('/api/notices'));
  assert.equal(all.items[0].title, 'Exam routine');
  assert.equal((await json(await call('/api/notices?q=library'))).total, 1);
  assert.equal((await json(await call('/api/notices?category=exam'))).items[0].title, 'Exam routine');
});

test('expired notices are hidden from students but visible to admins', async () => {
  await call('/api/notices', { method: 'POST', body: make({ title: 'Old news', expires_at: '2020-01-01' }), auth: token });
  const titles = async (path, auth) => (await json(await call(path, { auth }))).items.map(n => n.title);
  assert.ok(!(await titles('/api/notices')).includes('Old news'));
  assert.ok((await titles('/api/notices?expired=1', token)).includes('Old news'));
});

test('department and semester targeting', async () => {
  await call('/api/notices', { method: 'POST', body: make({ title: 'BCA sem 4 only', department: 'BCA', semester: 4 }), auth: token });
  const titles = async q => (await json(await call('/api/notices?' + q))).items.map(n => n.title);
  assert.ok((await titles('department=BCA&semester=4')).includes('BCA sem 4 only'));
  assert.ok(!(await titles('department=BBA')).includes('BCA sem 4 only'));
  assert.ok(!(await titles('semester=2')).includes('BCA sem 4 only'));
});

test('pagination splits results', async () => {
  for (let i = 0; i < 5; i++) await call('/api/notices', { method: 'POST', body: make({ title: `Page ${i}` }), auth: token });
  const p1 = await json(await call('/api/notices?limit=3&page=1'));
  const p2 = await json(await call('/api/notices?limit=3&page=2'));
  assert.equal(p1.items.length, 3);
  assert.ok(p1.pages >= 2);
  assert.notEqual(p1.items[0].id, p2.items[0].id);
});

test('views are counted for students', async () => {
  const { id } = await json(await call('/api/notices', { method: 'POST', body: make({ title: 'Count me' }), auth: token }));
  await call(`/api/notices/${id}`);
  await call(`/api/notices/${id}`);
  assert.equal((await json(await call(`/api/notices/${id}`, { auth: token }))).views, 2);
});

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const upload = (buf, auth, name = 'routine.png') =>
  fetch(`${base}/api/upload?name=${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: buf,
  });

test('upload needs login and only accepts PDF/PNG/JPG/WebP by content', async () => {
  assert.equal((await upload(PNG)).status, 401);
  assert.equal((await upload(Buffer.from('just some plain text here'), token)).status, 400);
  assert.equal((await upload(Buffer.from('MZ fake program disguised as routine.png'), token)).status, 400);
  const ok = await upload(PNG, token);
  assert.equal(ok.status, 201);
  const { file, name } = await json(ok);
  assert.equal(name, 'routine.png');
  const served = await fetch(`${base}/uploads/${file}`);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');
});

test('a notice can carry an attachment, and bad attachment names are rejected', async () => {
  const { file, name } = await json(await upload(PNG, token));
  const created = await call('/api/notices', { method: 'POST', body: make({ title: 'With file', attachment: file, attachment_name: name }), auth: token });
  const { id } = await json(created);
  const n = await json(await call(`/api/notices/${id}`));
  assert.equal(n.attachment, file);
  assert.equal(n.attachment_name, 'routine.png');
  for (const bad of ['../server.js', 'nothere.pdf', '..%2Fx.png']) {
    assert.equal((await call('/api/notices', { method: 'POST', body: make({ attachment: bad }), auth: token })).status, 400);
  }
});

test('notice date controls the archive month', async () => {
  await call('/api/notices', { method: 'POST', body: make({ title: 'Old dated', notice_date: '2025-05-05' }), auth: token });
  const months = (await json(await call('/api/archive'))).map(m => m.month);
  assert.ok(months.includes('2025-05'));
  assert.equal((await call('/api/notices', { method: 'POST', body: make({ notice_date: '5 May' }), auth: token })).status, 400);
});

test('staff accounts: staff edit only their own notices; only admins manage users', async () => {
  const created = await call('/api/staff', { method: 'POST', body: { username: 'teacher1', password: 'secret1', role: 'staff' }, auth: token });
  assert.equal(created.status, 201);
  assert.equal((await call('/api/staff', { method: 'POST', body: { username: 'teacher1', password: 'secret1' }, auth: token })).status, 409);
  assert.equal((await call('/api/staff', { method: 'POST', body: { username: 'x', password: 'secret1' }, auth: token })).status, 400);

  const login = await json(await call('/api/login', { method: 'POST', body: { username: 'teacher1', password: 'secret1' } }));
  assert.equal(login.role, 'staff');
  const staffToken = login.token;

  const own = (await json(await call('/api/notices', { method: 'POST', body: make({ title: 'By teacher' }), auth: staffToken }))).id;
  const adminOwned = (await json(await call('/api/notices', { method: 'POST', body: make({ title: 'By admin' }), auth: token }))).id;
  assert.equal((await call(`/api/notices/${own}`, { method: 'PUT', body: make({ title: 'Teacher edit' }), auth: staffToken })).status, 200);
  assert.equal((await call(`/api/notices/${adminOwned}`, { method: 'PUT', body: make({ title: 'Hack' }), auth: staffToken })).status, 403);
  assert.equal((await call(`/api/notices/${adminOwned}`, { method: 'DELETE', auth: staffToken })).status, 403);
  assert.equal((await call(`/api/notices/${own}`, { method: 'PUT', body: make({ title: 'Admin edit' }), auth: token })).status, 200);

  assert.equal((await call('/api/staff', { auth: staffToken })).status, 403);
  assert.equal((await call('/api/staff', { method: 'POST', body: { username: 'sneaky', password: 'secret1' }, auth: staffToken })).status, 403);

  const users = await json(await call('/api/staff', { auth: token }));
  const t1 = users.find(u => u.username === 'teacher1');
  const adminUser = users.find(u => u.username === 'admin');
  assert.equal((await call(`/api/staff/${adminUser.id}`, { method: 'DELETE', auth: token })).status, 400);
  assert.equal((await call(`/api/staff/${t1.id}`, { method: 'DELETE', auth: token })).status, 200);
  assert.equal((await call('/api/me', { auth: staffToken })).status, 401);
});

test('login is locked after too many failed attempts', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call('/api/login', { method: 'POST', body: { username: 'admin', password: 'wrong' } });
  assert.equal(last.status, 429);
});

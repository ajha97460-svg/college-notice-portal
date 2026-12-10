import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 3997;
const base = `http://127.0.0.1:${PORT}`;
const CODE = 'test-code-123';
let child, dir, adminToken, studentToken, studentId;

const call = (path, { method = 'GET', body, admin, student } = {}) =>
  fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(admin ? { Authorization: `Bearer ${admin}` } : {}),
      ...(student ? { 'X-Student-Token': student } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
const json = r => r.json();
const reg = (extra = {}) => ({ student_id: 'BCA-001', name: 'Sita Sharma', department: 'BCA', semester: 4, password: 'secret1', code: CODE, ...extra });
const make = (extra = {}) => ({ title: 'T', body: 'B', category: 'general', ...extra });
const publish = async extra => (await json(await call('/api/notices', { method: 'POST', body: make(extra), admin: adminToken }))).id;

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'student-test-'));
  child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(dir, 's.db'), UPLOAD_DIR: join(dir, 'up'), VAPID_FILE: join(dir, 'v.json'), STUDENT_CODE: CODE },
    stdio: 'ignore',
  });
  for (let i = 0; i < 300; i++) {
    try { await fetch(base + '/api/archive'); break; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  adminToken = (await json(await call('/api/login', { method: 'POST', body: { username: 'admin', password: 'admin123' } }))).token;
});
after(() => { child.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* may be locked */ } });

test('registration needs the college code and valid details', async () => {
  const bad = [
    reg({ code: 'wrong' }), reg({ student_id: 'a' }), reg({ name: '' }), reg({ department: '' }),
    reg({ semester: 9 }), reg({ password: '123' }),
  ];
  const statuses = [];
  for (const b of bad) statuses.push((await call('/api/student/register', { method: 'POST', body: b })).status);
  assert.deepEqual(statuses, [403, 400, 400, 400, 400, 400]);
});

test('a student can register, and the same ID cannot register twice', async () => {
  const ok = await call('/api/student/register', { method: 'POST', body: reg() });
  assert.equal(ok.status, 201);
  const data = await json(ok);
  studentToken = data.token;
  studentId = data.student.id;
  assert.equal(data.student.name, 'Sita Sharma');
  assert.equal(data.student.password_hash, undefined, 'never send the password hash');
  assert.equal((await call('/api/student/register', { method: 'POST', body: reg({ student_id: 'bca-001' }) })).status, 409, 'IDs are case-insensitive');
});

test('login works with the right password only', async () => {
  assert.equal((await call('/api/student/login', { method: 'POST', body: { student_id: 'BCA-001', password: 'nope' } })).status, 401);
  const ok = await call('/api/student/login', { method: 'POST', body: { student_id: 'bca-001', password: 'secret1' } });
  assert.equal(ok.status, 200);
  assert.ok((await json(ok)).token);
});

test('a student token is NOT a staff token (accounts are separate)', async () => {
  assert.equal((await call('/api/notices', { method: 'POST', body: make(), admin: studentToken })).status, 401);
  assert.equal((await call('/api/staff', { admin: studentToken })).status, 401);
  assert.equal((await call('/api/students', { admin: studentToken })).status, 401);
  assert.equal((await call('/api/me', { admin: studentToken })).status, 401);
  // and a staff token is not a student token
  assert.equal((await call('/api/student/me', { student: adminToken })).status, 401);
});

test('reading a notice marks it read; unread count follows the student', async () => {
  const forBca4 = await publish({ title: 'BCA sem 4 notice', department: 'BCA', semester: 4 });
  const forBba = await publish({ title: 'BBA only notice', department: 'BBA', semester: 2 });
  const everyone = await publish({ title: 'For everyone' });

  let me = await json(await call('/api/student/me', { student: studentToken }));
  assert.equal(me.unread, 2, 'only BCA sem 4 + everyone (not the BBA notice)');

  const list = await json(await call('/api/notices?limit=50', { student: studentToken }));
  assert.ok(list.items.every(n => n.is_read === false));

  await call(`/api/notices/${everyone}`, { student: studentToken });
  await call(`/api/notices/${everyone}`, { student: studentToken }); // reading twice must not double count
  me = await json(await call('/api/student/me', { student: studentToken }));
  assert.equal(me.unread, 1);

  const after = await json(await call('/api/notices?limit=50', { student: studentToken }));
  assert.equal(after.items.find(n => n.id === everyone).is_read, true);
  assert.equal(after.items.find(n => n.id === forBca4).is_read, false);

  // anonymous visitors get no read flags
  const anon = await json(await call('/api/notices?limit=50'));
  assert.equal(anon.items[0].is_read, undefined);
  assert.equal(anon.items[0].readers, undefined, 'readers count is staff only');

  // staff see how many students read each notice
  const staffList = await json(await call('/api/notices?limit=50', { admin: adminToken }));
  assert.equal(staffList.items.find(n => n.id === everyone).readers, 1);
  assert.equal(staffList.items.find(n => n.id === forBba).readers, 0);
});

test('profile update changes what counts as unread', async () => {
  assert.equal((await call('/api/student/profile', { method: 'PUT', body: { department: 'BBA', semester: 2 }, student: studentToken })).status, 200);
  const me = await json(await call('/api/student/me', { student: studentToken }));
  assert.equal(me.department, 'BBA');
  assert.equal(me.unread, 1, 'the BBA notice is now unread; everyone-notice already read');
  assert.equal((await call('/api/student/profile', { method: 'PUT', body: { department: 'BBA', semester: 12 }, student: studentToken })).status, 400);
  assert.equal((await call('/api/student/profile', { method: 'PUT', body: { department: 'BBA', semester: 2 } })).status, 401);
});

test('public reading still works without any login', async () => {
  assert.equal((await call('/api/notices')).status, 200);
  assert.equal((await call('/api/notices/1')).status, 200);
});

test('admins can list and delete students; their session stops working', async () => {
  const list = await json(await call('/api/students', { admin: adminToken }));
  assert.equal(list.length, 1);
  assert.equal(list[0].password_hash, undefined);
  assert.equal((await call(`/api/students/${studentId}`, { method: 'DELETE', admin: adminToken })).status, 200);
  assert.equal((await call('/api/student/me', { student: studentToken })).status, 401);
  assert.equal((await call(`/api/students/${studentId}`, { method: 'DELETE', admin: adminToken })).status, 404);
});

test('student logout ends the session', async () => {
  const data = await json(await call('/api/student/register', { method: 'POST', body: reg({ student_id: 'BCA-002' }) }));
  assert.equal((await call('/api/student/logout', { method: 'POST', student: data.token })).status, 200);
  assert.equal((await call('/api/student/me', { student: data.token })).status, 401);
});

test('dashboard stats: staff only, with admin-only extras', async () => {
  assert.equal((await call('/api/stats')).status, 401);
  assert.equal((await call('/api/stats', { admin: studentToken })).status, 401, 'a student token is not staff');
  const s = await json(await call('/api/stats', { admin: adminToken }));
  assert.ok(s.total >= 3);
  assert.equal(s.total, s.active + s.expired);
  assert.equal(s.mine, s.total, 'every notice in this test was published by admin');
  assert.equal(typeof s.byCategory.exam, 'number');
  assert.equal(typeof s.students, 'number');
  assert.equal(typeof s.subscribers, 'number');
  // a staff (teacher) account gets the numbers but not the admin-only ones
  await call('/api/staff', { method: 'POST', body: { username: 'statsteacher', password: 'secret1', role: 'staff' }, admin: adminToken });
  const t = (await json(await call('/api/login', { method: 'POST', body: { username: 'statsteacher', password: 'secret1' } }))).token;
  const ts = await json(await call('/api/stats', { admin: t }));
  assert.equal(ts.mine, 0);
  assert.equal(ts.students, undefined);
  assert.equal(ts.subscribers, undefined);
});

test('pages and API answers tied to a login are never cached (no stale data after logout or Back)', async () => {
  for (const path of ['/admin.html', '/student.html', '/api/notices', '/api/stats']) {
    const res = await call(path, { admin: path === '/api/stats' ? adminToken : undefined });
    assert.equal(res.headers.get('cache-control'), 'no-store', path);
  }
});

test('admins can add a student directly, and that student can log in', async () => {
  const add = body => call('/api/students', { method: 'POST', body, admin: adminToken });
  const ok = await add({ student_id: 'BIM-100', name: 'Anita Rai', department: 'BIM', semester: 3, password: 'given-pw1' });
  assert.equal(ok.status, 201);
  const made = await json(ok);
  assert.equal(made.student.name, 'Anita Rai');
  assert.equal(made.student.password_hash, undefined);

  // duplicate (any capitals), and bad input
  assert.equal((await add({ student_id: 'bim-100', name: 'Other Person', department: 'BIM', semester: 3, password: 'abcdef' })).status, 409);
  assert.equal((await add({ student_id: 'x', name: 'Other Person', department: 'BIM', semester: 3, password: 'abcdef' })).status, 400);
  assert.equal((await add({ student_id: 'BIM-101', name: 'A', department: 'BIM', semester: 3, password: 'abcdef' })).status, 400);
  assert.equal((await add({ student_id: 'BIM-101', name: 'Other Person', department: '', semester: 3, password: 'abcdef' })).status, 400);
  assert.equal((await add({ student_id: 'BIM-101', name: 'Other Person', department: 'BIM', semester: 9, password: 'abcdef' })).status, 400);
  assert.equal((await add({ student_id: 'BIM-101', name: 'Other Person', department: 'BIM', semester: 3, password: '123' })).status, 400);

  // the new student logs in with the ID and password the admin gave
  const login = await call('/api/student/login', { method: 'POST', body: { student_id: 'BIM-100', password: 'given-pw1' } });
  assert.equal(login.status, 200);
  const { token: st } = await json(login);
  const me = await json(await call('/api/student/me', { student: st }));
  assert.equal(me.department, 'BIM');

  // appears in the admin's list
  const list = await json(await call('/api/students', { admin: adminToken }));
  assert.ok(list.some(s => s.student_id === 'BIM-100'));

  // only admins may add students: not visitors, not students, not teachers
  const body = { student_id: 'BIM-102', name: 'Third Person', department: 'BIM', semester: 3, password: 'abcdef' };
  assert.equal((await call('/api/students', { method: 'POST', body })).status, 401);
  assert.equal((await call('/api/students', { method: 'POST', body, admin: st })).status, 401, 'a student token is not staff');
  await call('/api/staff', { method: 'POST', body: { username: 'addteacher', password: 'secret1', role: 'staff' }, admin: adminToken });
  const t = (await json(await call('/api/login', { method: 'POST', body: { username: 'addteacher', password: 'secret1' } }))).token;
  assert.equal((await call('/api/students', { method: 'POST', body, admin: t })).status, 403, 'a teacher cannot add students');
});

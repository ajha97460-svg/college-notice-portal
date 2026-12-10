// Student accounts (members of the college), and the admin's tools to manage students.
import express from 'express';
import { db, hashPassword, verifyPassword } from '../db.js';
import { STUDENT_CODE, MAX_PASSWORD } from '../lib/config.js';
import { studentSessions, isLocked, recordFail, clearFails, openSession, requireStudent, requireAdmin } from '../lib/auth.js';

const router = express.Router();

const studentProfile = s => ({ id: s.id, student_id: s.student_id, name: s.name, department: s.department, semester: s.semester });
function unreadCount(student) {
  return db.prepare(
    `SELECT COUNT(*) AS c FROM notices n
     WHERE (n.expires_at IS NULL OR n.expires_at >= date('now','localtime'))
       AND (n.department IS NULL OR n.department = ?)
       AND (n.semester IS NULL OR n.semester = ?)
       AND NOT EXISTS (SELECT 1 FROM notice_reads r WHERE r.notice_id = n.id AND r.student_id = ?)`
  ).get(student.department, student.semester, student.id).c;
}
function startStudentSession(student) {
  return openSession(studentSessions, { id: student.id, student_id: student.student_id, name: student.name });
}

// Checks the student fields. Used by self-registration and by "admin adds a student".
function checkStudentFields(b) {
  const v = {
    studentId: String(b.student_id || '').trim(),
    name: String(b.name || '').trim(),
    department: String(b.department || '').trim(),
    semester: String(b.semester ?? '').trim(),
    password: String(b.password || ''),
  };
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(v.studentId)) return { status: 400, error: 'Student ID: 3-30 letters, numbers, - or _' };
  if (v.name.length < 2 || v.name.length > 80) return { status: 400, error: 'Enter the full name (2-80 characters)' };
  if (!v.department || v.department.length > 40) return { status: 400, error: 'Choose a department' };
  if (!/^[1-8]$/.test(v.semester)) return { status: 400, error: 'Semester must be 1 to 8' };
  if (v.password.length < 6) return { status: 400, error: 'Password must be at least 6 characters' };
  if (v.password.length > MAX_PASSWORD) return { status: 400, error: 'Password is too long (max 200)' };
  if (db.prepare('SELECT id FROM students WHERE student_id = ? COLLATE NOCASE').get(v.studentId)) {
    return { status: 409, error: 'That student ID is already registered.' };
  }
  return { value: v };
}
function insertStudent(v) {
  const info = db.prepare('INSERT INTO students (student_id, name, department, semester, password_hash) VALUES (?, ?, ?, ?, ?)')
    .run(v.studentId, v.name, v.department, Number(v.semester), hashPassword(v.password));
  return db.prepare('SELECT * FROM students WHERE id = ?').get(Number(info.lastInsertRowid));
}

// ---- what a student does ----
router.post('/student/register', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  const b = req.body || {};
  if (String(b.code || '').trim() !== STUDENT_CODE) {
    recordFail(ip);
    return res.status(403).json({ error: 'Wrong college registration code. Ask the college office.' });
  }
  const { value, error, status } = checkStudentFields(b);
  if (error) return res.status(status).json({ error: status === 409 ? error + ' Log in instead.' : error });
  const student = insertStudent(value);
  res.status(201).json({ token: startStudentSession(student), student: studentProfile(student) });
});

router.post('/student/login', (req, res) => {
  const ip = req.ip;
  if (isLocked(ip)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  if (String(req.body?.password || '').length > MAX_PASSWORD) return res.status(400).json({ error: 'Password is too long' });
  const student = db.prepare('SELECT * FROM students WHERE student_id = ? COLLATE NOCASE').get(String(req.body?.student_id || '').trim());
  if (!student || !verifyPassword(String(req.body?.password || ''), student.password_hash)) {
    recordFail(ip);
    return res.status(401).json({ error: 'Wrong student ID or password' });
  }
  clearFails(ip);
  res.json({ token: startStudentSession(student), student: studentProfile(student) });
});

router.get('/student/me', requireStudent, (req, res) => {
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.student.id);
  if (!student) return res.status(401).json({ error: 'Student login required' });
  res.json({ ...studentProfile(student), unread: unreadCount(student) });
});

router.put('/student/profile', requireStudent, (req, res) => {
  const department = String(req.body?.department || '').trim();
  const semester = String(req.body?.semester ?? '').trim();
  if (!department || department.length > 40) return res.status(400).json({ error: 'Choose your department' });
  if (!/^[1-8]$/.test(semester)) return res.status(400).json({ error: 'Semester must be 1 to 8' });
  db.prepare('UPDATE students SET department = ?, semester = ? WHERE id = ?').run(department, Number(semester), req.student.id);
  res.json({ ok: true });
});

router.post('/student/logout', requireStudent, (req, res) => {
  studentSessions.delete(String(req.headers['x-student-token']));
  res.json({ ok: true });
});

// ---- what the admin does with students ----
router.get('/students', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT id, student_id, name, department, semester, created_at FROM students ORDER BY id DESC LIMIT 500').all());
});

// An admin adds a student directly (no college code needed). The student can then log in with the ID and password given.
router.post('/students', requireAdmin, (req, res) => {
  const { value, error, status } = checkStudentFields(req.body || {});
  if (error) return res.status(status).json({ error });
  const student = insertStudent(value);
  res.status(201).json({ id: student.id, student: studentProfile(student) });
});

router.delete('/students/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM students WHERE id = ?').run(id);
  if (!info.changes) return res.status(404).json({ error: 'Student not found' });
  db.prepare('DELETE FROM notice_reads WHERE student_id = ?').run(id);
  for (const [token, s] of studentSessions) if (s.id === id) studentSessions.delete(token);
  res.json({ ok: true });
});

export default router;

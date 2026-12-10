import { db, hashPassword } from './db.js';

// [title, body, category, important, created_at, department, semester, expires_at]
const samples = [
  ['Mid-term exam routine published', 'The mid-term examination routine for all programs is now final. Exams begin next Sunday at 10:00 AM. Bring your admit card and ID.', 'exam', 1, '2026-11-20 09:00:00', null, null, null],
  ['Library timing change', 'The library will stay open until 6 PM on weekdays starting this week.', 'general', 0, '2026-11-25 11:30:00', null, null, null],
  ['IT Fest 2026 registration open', 'Register your team for the IT Fest hackathon at the college office before the deadline.', 'event', 1, '2026-12-01 08:00:00', null, null, null],
  ['Scholarship application deadline', 'Applications for the merit scholarship close on Friday. Submit forms to the administration office.', 'general', 1, '2026-12-03 14:00:00', null, null, '2027-12-31'],
  ['Sports week schedule', 'Inter-class sports week starts next month. Kabaddi, football and volleyball. Check with your class representative.', 'event', 0, '2026-12-05 10:15:00', null, null, null],
  ['BCA 4th semester project submission', 'BCA fourth semester students must submit the project proposal to the department head by the end of this week.', 'general', 1, '2026-12-06 09:30:00', 'BCA', 4, null],
  ['BBA 2nd semester internal assessment', 'Internal assessment for BBA second semester begins on Monday. Syllabus is on the notice board outside the office.', 'exam', 0, '2026-12-07 13:00:00', 'BBA', 2, null],
  ['Guest lecture: careers in software', 'A guest lecture on careers in software development will be held in the main hall. Open to all students.', 'event', 0, '2026-12-08 10:00:00', null, null, null],
  ['Fee payment reminder', 'Students who have not paid the current term fee should do so at the accounts section before the deadline to avoid a fine.', 'general', 1, '2026-12-08 15:00:00', null, null, null],
  ['Result of last semester published', 'Results of the last semester examinations are available at the examination section. Bring your ID card.', 'exam', 0, '2026-12-09 09:00:00', null, null, null],
  ['Blood donation camp', 'The college is organizing a blood donation camp with the Red Cross. Volunteers are welcome.', 'event', 0, '2026-12-09 12:00:00', null, null, null],
  ['Old notice: summer break (expired)', 'This notice has expired and is hidden from students. Admins still see it with an Expired badge.', 'general', 0, '2026-08-01 09:00:00', null, null, '2026-08-31'],
];

const count = db.prepare('SELECT COUNT(*) AS c FROM notices').get().c;
if (count > 0) {
  console.log(`Database already has ${count} notices; skipping seed.`);
} else {
  const insert = db.prepare(
    `INSERT INTO notices (title, body, category, is_important, created_at, department, semester, expires_at, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'admin')`
  );
  for (const s of samples) insert.run(...s);
  console.log(`Seeded ${samples.length} sample notices.`);
}

// Demo staff account (teacher): can publish and edit only their own notices.
if (!db.prepare('SELECT id FROM admins WHERE username = ?').get('teacher')) {
  db.prepare("INSERT INTO admins (username, password_hash, role) VALUES (?, ?, 'staff')")
    .run('teacher', hashPassword('teacher123'));
  console.log('Created demo staff account: teacher / teacher123');
}

// Demo student account (register code for new students: see STUDENT_CODE in README).
if (!db.prepare('SELECT id FROM students WHERE student_id = ?').get('BCA-001')) {
  db.prepare('INSERT INTO students (student_id, name, department, semester, password_hash) VALUES (?, ?, ?, ?, ?)')
    .run('BCA-001', 'Demo Student', 'BCA', 4, hashPassword('student123'));
  console.log('Created demo student account: BCA-001 / student123');
}
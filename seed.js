import { db } from './db.js';

const samples = [
  ['Mid-term exam routine published', 'The mid-term examination routine for all programs is now final. Exams begin next Sunday at 10:00 AM. Bring your admit card and ID.', 'exam', 1, '2026-11-20 09:00:00'],
  ['Library timing change', 'The library will stay open until 6 PM on weekdays starting this week.', 'general', 0, '2026-11-25 11:30:00'],
  ['IT Fest 2026 registration open', 'Register your team for the IT Fest hackathon at the college office before the deadline.', 'event', 1, '2026-12-01 08:00:00'],
  ['Scholarship application deadline', 'Applications for the merit scholarship close on Friday. Submit forms to the administration office.', 'general', 1, '2026-12-03 14:00:00'],
  ['Sports week schedule', 'Inter-class sports week starts next month. Kabaddi, football and volleyball. Check with your class representative.', 'event', 0, '2026-12-05 10:15:00'],
];

const count = db.prepare('SELECT COUNT(*) AS c FROM notices').get().c;
if (count > 0) {
  console.log(`Database already has ${count} notices; skipping seed.`);
} else {
  const insert = db.prepare(
    'INSERT INTO notices (title, body, category, is_important, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  for (const s of samples) insert.run(...s);
  console.log(`Seeded ${samples.length} sample notices.`);
}

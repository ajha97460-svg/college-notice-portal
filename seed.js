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

// Nepali text for the sample notices, matched by English title. It is written with the AI assistant and should be proofread by a native speaker.
// It only fills notices whose Nepali text is still empty, so it is safe to run on an existing database.
const NEPALI = {
  'Mid-term exam routine published': ['मध्य-सत्र परीक्षाको तालिका प्रकाशित', 'सबै कार्यक्रमका लागि मध्य-सत्र परीक्षाको तालिका अन्तिम भएको छ। परीक्षा आउँदो आइतबार बिहान 10:00 बजे सुरु हुन्छ। प्रवेशपत्र र परिचयपत्र ल्याउनुहोस्।'],
  'Library timing change': ['पुस्तकालयको समय परिवर्तन', 'यो हप्तादेखि पुस्तकालय हप्ताका कार्यदिनमा साँझ 6 बजेसम्म खुला रहनेछ।'],
  'IT Fest 2026 registration open': ['आईटी फेस्ट 2026 को दर्ता खुल्यो', 'आईटी फेस्ट ह्याकाथनका लागि आफ्नो टोली म्यादभित्र कलेज कार्यालयमा दर्ता गराउनुहोस्।'],
  'Scholarship application deadline': ['छात्रवृत्ति आवेदनको अन्तिम मिति', 'योग्यताका आधारमा दिइने छात्रवृत्तिको आवेदन शुक्रबार बन्द हुन्छ। फारम प्रशासन कार्यालयमा बुझाउनुहोस्।'],
  'Sports week schedule': ['खेलकुद हप्ताको तालिका', 'कक्षाबीचको खेलकुद हप्ता आउँदो महिनादेखि सुरु हुन्छ। कबड्डी, फुटबल र भलिबल। आफ्नो कक्षा प्रतिनिधिसँग सोध्नुहोस्।'],
  'BCA 4th semester project submission': ['बीसीए चौथो सेमेस्टरको प्रोजेक्ट बुझाउने सूचना', 'बीसीए चौथो सेमेस्टरका विद्यार्थीले यो हप्ताको अन्त्यसम्ममा प्रोजेक्ट प्रस्ताव विभागीय प्रमुखलाई बुझाउनुपर्छ।'],
  'BBA 2nd semester internal assessment': ['बीबीए दोस्रो सेमेस्टरको आन्तरिक मूल्याङ्कन', 'बीबीए दोस्रो सेमेस्टरको आन्तरिक मूल्याङ्कन सोमबारदेखि सुरु हुन्छ। पाठ्यक्रम कार्यालय बाहिरको सूचना पाटीमा छ।'],
  'Guest lecture: careers in software': ['अतिथि व्याख्यान: सफ्टवेयरमा करिअर', 'सफ्टवेयर विकासमा करिअरबारे अतिथि व्याख्यान मुख्य हलमा हुनेछ। सबै विद्यार्थीका लागि खुला छ।'],
  'Fee payment reminder': ['शुल्क भुक्तानीको सम्झना', 'हालको अवधिको शुल्क नतिरेका विद्यार्थीले जरिवानाबाट बच्न म्याद अगावै लेखा शाखामा तिर्नुपर्छ।'],
  'Result of last semester published': ['अघिल्लो सेमेस्टरको नतिजा प्रकाशित', 'अघिल्लो सेमेस्टर परीक्षाको नतिजा परीक्षा शाखामा उपलब्ध छ। परिचयपत्र ल्याउनुहोस्।'],
  'Blood donation camp': ['रक्तदान शिविर', 'कलेजले नेपाल रेडक्रसको सहकार्यमा रक्तदान शिविर आयोजना गर्दैछ। स्वयंसेवकहरूलाई स्वागत छ।'],
  'Old notice: summer break (expired)': ['पुरानो सूचना: गर्मी बिदा (म्याद सकिएको)', 'यो सूचनाको म्याद सकिएको छ र विद्यार्थीहरूबाट लुकाइएको छ। प्रशासकहरूले अझै "म्याद सकिएको" चिह्नसहित देख्छन्।'],
};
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

// Add the Nepali text to the sample notices that do not have it yet (new or existing database).
const addNepali = db.prepare('UPDATE notices SET title_ne = ?, body_ne = ? WHERE title = ? AND title_ne IS NULL');
let filled = 0;
for (const [english, [titleNe, bodyNe]] of Object.entries(NEPALI)) filled += Number(addNepali.run(titleNe, bodyNe, english).changes);
if (filled) console.log(`Added Nepali text to ${filled} sample notices.`);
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
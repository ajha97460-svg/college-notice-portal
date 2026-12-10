// English / Nepali for the student home page (public/new.html).
//
// How it works:
//   - Every piece of wording lives in the two lists below, under the same key.
//   - t('key') gives the text in the chosen language. t('key', { n: 3 }) fills in {n}.
//   - Fixed text in the page carries data-i18n="key"; applyStatic() fills it in.
//   - Dates are written in the chosen language (Gregorian calendar, Latin digits); Nepali month names are listed below.
//   - A notice shows its Nepali title and details when staff wrote them, otherwise its English text (see noticeTitle / noticeBody).
//   - The error messages that come from the server are translated through ERRORS at the bottom.
// To proofread or change the Nepali, edit the "ne" list only.

const SAVED = 'newLang';
export const LANGS = { en: 'English', ne: 'नेपाली' };

let lang = document.documentElement.lang === 'ne' ? 'ne' : 'en';
export const getLang = () => lang;

const D = {
  en: {
    'title': 'College Notice Board - every exam date, event and announcement in 3D',
    'title.suffix': ' - College Notice Board',
    'brand.aria': 'College Notice Board - top',
    'nav.notices': 'Notices', 'nav.how': 'How it works', 'nav.main': 'Main',
    'nav.studentLogin': 'Student login', 'nav.dashboard': 'Dashboard', 'nav.hi': 'Hi, {name}',
    'lang.aria': 'Change language to Nepali', 'mode.title': 'Day / Night',
    'mode.toDay': 'Switch to day mode', 'mode.toNight': 'Switch to night mode',
    'hero.eyebrow': 'Live college notice board',
    'hero.h1': 'Never miss a <span class="grad">college notice</span> again.',
    'hero.lead': 'Exams, events and announcements in one place. Search them, filter them and get notified, with no account needed.',
    'hero.welcome': 'Welcome back, {name}. Showing notices for {dept}, semester {sem}.',
    'search.ph': 'Search exams, results, holidays...', 'search.aria': 'Search notices', 'search.btn': 'Search',
    'chip.live.one': 'live notice', 'chip.live.other': 'live notices', 'chip.important': 'important', 'chip.unread': 'unread for you',
    'hero.browse': 'Browse notices', 'hero.notify': '\u{1F514} Get notified',
    'ticker.label': 'Important', 'ticker.aria': 'Important notices',
    'banner.dismiss': 'Dismiss',
    'banner.caughtUp': 'Hi {name}, you are all caught up.',
    'banner.unread.one': 'Hi {name}, you have {n} unread notice for {dept}, semester {sem}.',
    'banner.unread.other': 'Hi {name}, you have {n} unread notices for {dept}, semester {sem}.',
    'banner.since.one': '{n} new notice since your last visit.', 'banner.since.other': '{n} new notices since your last visit.',
    'browse.kicker': 'Browse', 'browse.h2': 'Find what you need, fast', 'browse.p': 'Pick a category to jump straight to its notices.',
    'cat.exam': 'Exams', 'cat.event': 'Events', 'cat.general': 'General',
    'cat.exam.sub': 'Schedules, results and rules', 'cat.event.sub': 'Fests, talks and activities', 'cat.general.sub': 'Everything else you should know',
    'cat.show': 'Show {cat} notices', 'cat.group': 'Category', 'cat.all': 'All', 'cat.allCat': 'All categories',
    'latest.kicker': 'Latest', 'latest.h2': 'Notices',
    'summary.one': '{n} notice', 'summary.other': '{n} notices',
    'filter.ph': 'Search notices...', 'filter.clear': 'Clear',
    'dept.all': 'All departments', 'sem.all': 'All semesters', 'month.all': 'All dates (archive)',
    'dept.aria': 'Department', 'sem.aria': 'Semester', 'month.aria': 'Archive month', 'semester.n': 'Semester {n}',
    'notify.summary': '\u{1F514} Get notified about new notices (no login needed)',
    'notify.intro': 'Choose what you want to hear about. You will get a notification on this device when a matching notice is published.',
    'notify.category': 'Category', 'notify.department': 'Department', 'notify.semester': 'Semester',
    'notify.on': 'Turn on notifications', 'notify.update': 'Update my choices', 'notify.off': 'Turn off', 'notify.rss': 'RSS feed',
    'notify.isOn': 'Notifications are ON for this device.', 'notify.working': 'Working...', 'notify.done': 'Done. You will be notified about matching notices.', 'notify.isOff': 'Notifications are off.',
    'push.insecure': 'Notifications cannot be turned on from this address, because it is not secure (they need https:// or localhost). Open the site on the computer at http://localhost:3000 to use them.',
    'push.unsupported': 'This browser does not support notifications.',
    'push.blocked': 'Notifications are blocked for this site. Allow them in the browser settings, then try again.',
    'push.swFail': 'The notification service did not start. Reload the page and try again.',
    'push.denied': 'Permission was not given, so notifications are off.',
    'push.noService': 'This browser could not register for notifications (it may have no push service). Try Chrome or Firefox with internet access.',
    'badge.important': 'Important', 'badge.expired': 'Expired', 'badge.unread': 'Unread', 'badge.new': 'New',
    'card.attachment': 'Attachment', 'card.read': 'Read notice',
    'list.empty': 'No notices found. Try clearing the filters.', 'list.retry': 'Retry',
    'pager.prev': 'Previous', 'pager.next': 'Next', 'pager.page': 'Page {p} of {n}',
    'how.kicker': 'How it works', 'how.h2': 'From the office to your pocket', 'how.p': 'Three simple steps keep everyone informed.',
    'step1.t': 'Staff publish', 'step1.p': 'Teachers and the office write a notice once, choose who it is for and mark it important if it is urgent.',
    'step2.t': 'Students get notified', 'step2.p': 'Notices appear here at once, and browser alerts, the RSS feed and WhatsApp sharing carry them further.',
    'step3.t': 'Find anything later', 'step3.p': 'Search by keyword, filter by category, department or semester, and browse the archive by month.',
    'foot.tag': 'One place for every exam date, event and announcement, so no student misses what matters.',
    'foot.explore': 'Explore', 'foot.all': 'All notices', 'foot.staff': 'For staff', 'foot.staffLogin': 'Staff login', 'foot.publish': 'Publish a notice',
    'foot.about': 'About', 'foot.classic': 'Classic view', 'foot.hackathon': 'Hackathon 2026',
    'foot.bottom': 'Built for students and staff. Works on phones, tablets and computers.',
    'd.for': 'For: {t}', 'd.valid': 'Valid until {d}', 'd.link': 'Open related link', 'd.attachment': 'Attachment', 'd.download': 'Download {name}',
    'd.copy': 'Copy link', 'd.print': 'Print', 'd.wa': 'Share on WhatsApp', 'd.copied': 'Link copied', 'd.copyFail': 'Copy failed - copy the address bar instead',
    'd.notFound': 'Notice not found', 'd.back': 'Back to notices', 'd.close': 'Close', 'wa.important': '*IMPORTANT* ',
    'a.hello': 'Hello, {name}', 'a.unread.one': 'You have {n} unread notice for {dept}, semester {sem}.', 'a.unread.other': 'You have {n} unread notices for {dept}, semester {sem}.',
    'a.caughtUp': 'You are all caught up.', 'a.save': 'Save', 'a.logout': 'Log out', 'a.saved': 'Saved', 'a.loggedOut': 'Logged out',
    'a.title': 'Student account', 'a.sub': 'Reading notices never needs a login. An account gives you notices for your own department and semester, and unread tracking.',
    'a.login': 'Log in', 'a.register': 'Register', 'a.studentId': 'Student ID', 'a.password': 'Password',
    'a.code': 'College registration code', 'a.codePh': 'Ask the college office', 'a.sid': 'Student ID / roll number', 'a.name': 'Full name',
    'a.choose': 'Choose...', 'a.pw6': 'Password (at least 6 characters)', 'a.create': 'Create account', 'a.welcome': 'Welcome, {name}',
    'err.network': 'Cannot reach the server. Check your connection and try again.', 'err.request': 'Request failed ({code})',
    'err.wrongStudent': 'Wrong student ID or password', 'err.locked': 'Too many failed attempts. Try again in 10 minutes.',
    'err.wrongCode': 'Wrong college registration code. Ask the college office.', 'err.exists': 'That student ID is already registered. Log in instead.',
    'err.sid': 'Student ID: 3-30 letters, numbers, - or _', 'err.name': 'Enter the full name (2-80 characters)', 'err.dept': 'Choose a department',
    'err.sem': 'Semester must be 1 to 8', 'err.pw6': 'Password must be at least 6 characters', 'err.pwLong': 'Password is too long',
    'err.notFound': 'Notice not found', 'err.loginReq': 'Student login required', 'err.yourDept': 'Choose your department',
    'err.badData': 'Invalid request data', 'err.server': 'Server error',
  },

  ne: {
    'title': 'कलेज सूचना पाटी - हरेक परीक्षा मिति, कार्यक्रम र घोषणा 3D मा',
    'title.suffix': ' - कलेज सूचना पाटी',
    'brand.aria': 'कलेज सूचना पाटी - माथि',
    'nav.notices': 'सूचनाहरू', 'nav.how': 'यो कसरी काम गर्छ', 'nav.main': 'मुख्य',
    'nav.studentLogin': 'विद्यार्थी लगइन', 'nav.dashboard': 'ड्यासबोर्ड', 'nav.hi': 'नमस्ते, {name}',
    'lang.aria': 'भाषा अङ्ग्रेजीमा बदल्नुहोस्', 'mode.title': 'दिन / रात',
    'mode.toDay': 'दिनको (उज्यालो) मोडमा जानुहोस्', 'mode.toNight': 'रातको (अँध्यारो) मोडमा जानुहोस्',
    'hero.eyebrow': 'कलेजको लाइभ सूचना पाटी',
    'hero.h1': 'कलेजको <span class="grad">कुनै पनि सूचना</span> फेरि कहिल्यै नछुटाउनुहोस्।',
    'hero.lead': 'परीक्षा, कार्यक्रम र घोषणाहरू एकै ठाउँमा। खोज्नुहोस्, छान्नुहोस् र खाता नबनाई सूचना पाउनुहोस्।',
    'hero.welcome': 'फेरि स्वागत छ, {name}। {dept}, सेमेस्टर {sem} का सूचनाहरू देखाइँदैछ।',
    'search.ph': 'परीक्षा, नतिजा, बिदा खोज्नुहोस्...', 'search.aria': 'सूचना खोज्नुहोस्', 'search.btn': 'खोज्नुहोस्',
    'chip.live.one': 'लाइभ सूचना', 'chip.live.other': 'लाइभ सूचना', 'chip.important': 'महत्त्वपूर्ण', 'chip.unread': 'तपाईंका लागि नपढिएका',
    'hero.browse': 'सूचनाहरू हेर्नुहोस्', 'hero.notify': '\u{1F514} सूचना पाउनुहोस्',
    'ticker.label': 'महत्त्वपूर्ण', 'ticker.aria': 'महत्त्वपूर्ण सूचनाहरू',
    'banner.dismiss': 'हटाउनुहोस्',
    'banner.caughtUp': 'नमस्ते {name}, तपाईंले सबै पढिसक्नुभएको छ।',
    'banner.unread.one': 'नमस्ते {name}, {dept}, सेमेस्टर {sem} का {n} नपढिएका सूचना छन्।',
    'banner.unread.other': 'नमस्ते {name}, {dept}, सेमेस्टर {sem} का {n} नपढिएका सूचना छन्।',
    'banner.since.one': 'तपाईंको पछिल्लो भ्रमणपछि {n} नयाँ सूचना आएको छ।', 'banner.since.other': 'तपाईंको पछिल्लो भ्रमणपछि {n} नयाँ सूचना आएका छन्।',
    'browse.kicker': 'हेर्नुहोस्', 'browse.h2': 'चाहिएको कुरा छिट्टै भेट्टाउनुहोस्', 'browse.p': 'कुनै वर्ग छान्नुहोस् र सीधै त्यसका सूचनाहरूमा जानुहोस्।',
    'cat.exam': 'परीक्षा', 'cat.event': 'कार्यक्रम', 'cat.general': 'सामान्य',
    'cat.exam.sub': 'तालिका, नतिजा र नियमहरू', 'cat.event.sub': 'महोत्सव, वार्ता र गतिविधिहरू', 'cat.general.sub': 'तपाईंले जान्नैपर्ने अरू सबै कुरा',
    'cat.show': '{cat} सूचनाहरू देखाउनुहोस्', 'cat.group': 'वर्ग', 'cat.all': 'सबै', 'cat.allCat': 'सबै वर्ग',
    'latest.kicker': 'पछिल्ला', 'latest.h2': 'सूचनाहरू',
    'summary.one': '{n} सूचना', 'summary.other': '{n} सूचना',
    'filter.ph': 'सूचना खोज्नुहोस्...', 'filter.clear': 'खाली गर्नुहोस्',
    'dept.all': 'सबै विभाग', 'sem.all': 'सबै सेमेस्टर', 'month.all': 'सबै मिति (अभिलेख)',
    'dept.aria': 'विभाग', 'sem.aria': 'सेमेस्टर', 'month.aria': 'अभिलेख महिना', 'semester.n': 'सेमेस्टर {n}',
    'notify.summary': '\u{1F514} नयाँ सूचनाबारे जानकारी पाउनुहोस् (लगइन चाहिँदैन)',
    'notify.intro': 'तपाईंलाई के कुराको जानकारी चाहिन्छ छान्नुहोस्। मेल खाने सूचना प्रकाशित हुँदा यो उपकरणमा सूचना आउनेछ।',
    'notify.category': 'वर्ग', 'notify.department': 'विभाग', 'notify.semester': 'सेमेस्टर',
    'notify.on': 'सूचना खोल्नुहोस्', 'notify.update': 'मेरो छनोट अपडेट गर्नुहोस्', 'notify.off': 'बन्द गर्नुहोस्', 'notify.rss': 'आरएसएस फिड',
    'notify.isOn': 'यो उपकरणमा सूचना चालु छ।', 'notify.working': 'काम हुँदैछ...', 'notify.done': 'भयो। मेल खाने सूचना आएमा तपाईंलाई जानकारी दिइनेछ।', 'notify.isOff': 'सूचना बन्द छ।',
    'push.insecure': 'यो ठेगाना सुरक्षित (https:// वा localhost) नभएकाले यहाँबाट सूचना खोल्न मिल्दैन। सूचना प्रयोग गर्न कम्प्युटरमा http://localhost:3000 मा साइट खोल्नुहोस्।',
    'push.unsupported': 'यो ब्राउजरले सूचना समर्थन गर्दैन।',
    'push.blocked': 'यस साइटका लागि सूचना रोकिएको छ। ब्राउजर सेटिङमा अनुमति दिएर फेरि प्रयास गर्नुहोस्।',
    'push.swFail': 'सूचना सेवा सुरु भएन। पेज रिलोड गरेर फेरि प्रयास गर्नुहोस्।',
    'push.denied': 'अनुमति दिइएन, त्यसैले सूचना बन्द छ।',
    'push.noService': 'यो ब्राउजरले सूचनाका लागि दर्ता गर्न सकेन (यसमा पुस सेवा नहुन सक्छ)। इन्टरनेटसहित Chrome वा Firefox प्रयोग गर्नुहोस्।',
    'badge.important': 'महत्त्वपूर्ण', 'badge.expired': 'म्याद सकिएको', 'badge.unread': 'नपढिएको', 'badge.new': 'नयाँ',
    'card.attachment': 'संलग्न फाइल', 'card.read': 'सूचना पढ्नुहोस्',
    'list.empty': 'कुनै सूचना भेटिएन। फिल्टर हटाएर हेर्नुहोस्।', 'list.retry': 'फेरि प्रयास गर्नुहोस्',
    'pager.prev': 'अघिल्लो', 'pager.next': 'अर्को', 'pager.page': 'पृष्ठ {p} / {n}',
    'how.kicker': 'यो कसरी काम गर्छ', 'how.h2': 'कार्यालयदेखि तपाईंको खल्तीसम्म', 'how.p': 'तीन सरल चरणले सबैलाई जानकारी राख्छन्।',
    'step1.t': 'कर्मचारीले प्रकाशित गर्छन्', 'step1.p': 'शिक्षक र कार्यालयले एकपटक सूचना लेख्छन्, कसका लागि हो छान्छन्, र जरुरी भए महत्त्वपूर्ण चिन्ह लगाउँछन्।',
    'step2.t': 'विद्यार्थीले जानकारी पाउँछन्', 'step2.p': 'सूचना यहाँ तुरुन्तै देखिन्छ, र ब्राउजर अलर्ट, आरएसएस फिड र व्हाट्सएप सेयरले यसलाई अझ टाढा पुर्‍याउँछ।',
    'step3.t': 'पछि जे पनि फेला पार्नुहोस्', 'step3.p': 'शब्दले खोज्नुहोस्, वर्ग, विभाग वा सेमेस्टरले छान्नुहोस्, र महिनाअनुसार अभिलेख हेर्नुहोस्।',
    'foot.tag': 'हरेक परीक्षा मिति, कार्यक्रम र घोषणा एकै ठाउँमा, ताकि कुनै विद्यार्थीले महत्त्वपूर्ण कुरा नछुटाओस्।',
    'foot.explore': 'अन्वेषण', 'foot.all': 'सबै सूचना', 'foot.staff': 'कर्मचारीका लागि', 'foot.staffLogin': 'कर्मचारी लगइन', 'foot.publish': 'सूचना प्रकाशित गर्नुहोस्',
    'foot.about': 'बारेमा', 'foot.classic': 'पुरानो स्वरूप', 'foot.hackathon': 'ह्याकाथन 2026',
    'foot.bottom': 'विद्यार्थी र कर्मचारीका लागि बनाइएको। फोन, ट्याब्लेट र कम्प्युटरमा चल्छ।',
    'd.for': 'लागि: {t}', 'd.valid': '{d} सम्म मान्य', 'd.link': 'सम्बन्धित लिङ्क खोल्नुहोस्', 'd.attachment': 'संलग्न फाइल', 'd.download': '{name} डाउनलोड गर्नुहोस्',
    'd.copy': 'लिङ्क कपी गर्नुहोस्', 'd.print': 'प्रिन्ट गर्नुहोस्', 'd.wa': 'व्हाट्सएपमा सेयर गर्नुहोस्', 'd.copied': 'लिङ्क कपी भयो', 'd.copyFail': 'कपी भएन - ठेगाना पट्टीबाट कपी गर्नुहोस्',
    'd.notFound': 'सूचना भेटिएन', 'd.back': 'सूचनाहरूमा फर्कनुहोस्', 'd.close': 'बन्द गर्नुहोस्', 'wa.important': '*महत्त्वपूर्ण* ',
    'a.hello': 'नमस्ते, {name}', 'a.unread.one': '{dept}, सेमेस्टर {sem} का {n} नपढिएका सूचना छन्।', 'a.unread.other': '{dept}, सेमेस्टर {sem} का {n} नपढिएका सूचना छन्।',
    'a.caughtUp': 'तपाईंले सबै पढिसक्नुभएको छ।', 'a.save': 'सेभ गर्नुहोस्', 'a.logout': 'लगआउट', 'a.saved': 'सेभ भयो', 'a.loggedOut': 'लगआउट भयो',
    'a.title': 'विद्यार्थी खाता', 'a.sub': 'सूचना पढ्न लगइन कहिल्यै चाहिँदैन। खाताले तपाईंको आफ्नै विभाग र सेमेस्टरका सूचना र नपढिएकाको जानकारी दिन्छ।',
    'a.login': 'लगइन', 'a.register': 'दर्ता गर्नुहोस्', 'a.studentId': 'विद्यार्थी आईडी', 'a.password': 'पासवर्ड',
    'a.code': 'कलेज दर्ता कोड', 'a.codePh': 'कलेज कार्यालयसँग सोध्नुहोस्', 'a.sid': 'विद्यार्थी आईडी / रोल नम्बर', 'a.name': 'पूरा नाम',
    'a.choose': 'छान्नुहोस्...', 'a.pw6': 'पासवर्ड (कम्तीमा ६ अक्षर)', 'a.create': 'खाता बनाउनुहोस्', 'a.welcome': 'स्वागत छ, {name}',
    'err.network': 'सर्भरसँग जोडिन सकिएन। इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्।', 'err.request': 'अनुरोध असफल भयो ({code})',
    'err.wrongStudent': 'विद्यार्थी आईडी वा पासवर्ड मिलेन', 'err.locked': 'धेरै पटक असफल भयो। १० मिनेटपछि फेरि प्रयास गर्नुहोस्।',
    'err.wrongCode': 'कलेज दर्ता कोड मिलेन। कलेज कार्यालयसँग सोध्नुहोस्।', 'err.exists': 'यो विद्यार्थी आईडी पहिले नै दर्ता भइसकेको छ। लगइन गर्नुहोस्।',
    'err.sid': 'विद्यार्थी आईडी: ३-३० अक्षर, अङ्क, - वा _', 'err.name': 'पूरा नाम लेख्नुहोस् (२-८० अक्षर)', 'err.dept': 'विभाग छान्नुहोस्',
    'err.sem': 'सेमेस्टर १ देखि ८ सम्म हुनुपर्छ', 'err.pw6': 'पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ', 'err.pwLong': 'पासवर्ड धेरै लामो भयो',
    'err.notFound': 'सूचना भेटिएन', 'err.loginReq': 'विद्यार्थी लगइन आवश्यक छ', 'err.yourDept': 'आफ्नो विभाग छान्नुहोस्',
    'err.badData': 'अमान्य जानकारी', 'err.server': 'सर्भरमा समस्या भयो',
  },
};

// The server answers in English. Known answers are translated here; anything else is shown as it came.
const ERRORS = {
  'Cannot reach the server. Check your connection and try again.': 'err.network',
  'Wrong student ID or password': 'err.wrongStudent',
  'Too many failed attempts. Try again in 10 minutes.': 'err.locked',
  'Wrong college registration code. Ask the college office.': 'err.wrongCode',
  'That student ID is already registered. Log in instead.': 'err.exists',
  'Student ID: 3-30 letters, numbers, - or _': 'err.sid',
  'Enter the full name (2-80 characters)': 'err.name',
  'Choose a department': 'err.dept',
  'Semester must be 1 to 8': 'err.sem',
  'Password must be at least 6 characters': 'err.pw6',
  'Password is too long (max 200)': 'err.pwLong',
  'Password is too long': 'err.pwLong',
  'Notice not found': 'err.notFound',
  'Student login required': 'err.loginReq',
  'Choose your department': 'err.yourDept',
  'Invalid request data': 'err.badData',
  'Server error': 'err.server',
  // from public/push.js
  'Notifications cannot be turned on from this address, because it is not secure (they need https:// or localhost). Open the site on the computer at http://localhost:3000 to use them.': 'push.insecure',
  'This browser does not support notifications.': 'push.unsupported',
  'Notifications are blocked for this site. Allow them in the browser settings, then try again.': 'push.blocked',
  'The notification service did not start. Reload the page and try again.': 'push.swFail',
  'Permission was not given, so notifications are off.': 'push.denied',
  'This browser could not register for notifications (it may have no push service). Try Chrome or Firefox with internet access.': 'push.noService',
};

export function t(key, vars) {
  let s = D[lang][key] ?? D.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
  return s;
}
// A word that changes with the number, for example "1 notice" and "2 notices".
export const tn = (base, n, vars = {}) => t(`${base}.${n === 1 ? 'one' : 'other'}`, { n, ...vars });

export function err(message) {
  const m = String(message || '');
  const key = ERRORS[m];
  if (key) return t(key);
  const r = m.match(/^Request failed \((\d+)\)$/);
  return r ? t('err.request', { code: r[1] }) : m;
}

// A notice keeps its English text and, optionally, a Nepali title and details that staff add in the form.
export const noticeTitle = n => (lang === 'ne' && n.title_ne ? n.title_ne : n.title);
export const noticeBody = n => (lang === 'ne' && n.body_ne ? n.body_ne : n.body);

// ---- dates ----
// English dates come from the browser. Nepali dates use the month names below (Gregorian calendar, Latin digits),
// because some browsers have no Nepali date data and would silently fall back to English.
const NE_MONTHS = ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'];
const short = { year: 'numeric', month: 'short', day: 'numeric' };
const ymd = (y, m, d) => (lang === 'ne' ? `${d} ${NE_MONTHS[m - 1]}, ${y}` : new Date(y, m - 1, d).toLocaleDateString(undefined, short));
export const fmtDate = sql => { const dt = new Date(sql.replace(' ', 'T') + 'Z'); return ymd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()); };
export const fmtDay = s => { const [y, m, d] = s.split('-').map(Number); return ymd(y, m, d); };
export const noticeDate = n => (n.notice_date ? fmtDay(n.notice_date) : fmtDate(n.created_at));
export const monthLabel = ym => {
  const [y, m] = ym.split('-').map(Number);
  return lang === 'ne' ? `${NE_MONTHS[m - 1]} ${y}` : new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
};
export const targetLabel = n => [n.department ? n.department : t('dept.all'), n.semester ? t('semester.n', { n: n.semester }) : t('sem.all')].join(' / ');

// ---- fixed text in the page ----
//   data-i18n="key"             -> the element's text
//   data-i18n-html="key"        -> the element's HTML (for text that holds a styled word)
//   data-i18n-attr="placeholder:key;aria-label:key2"  -> attributes
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-attr]').forEach(el => {
    for (const pair of el.dataset.i18nAttr.split(';')) { const [a, k] = pair.split(':'); if (a && k) el.setAttribute(a.trim(), t(k.trim())); }
  });
  document.documentElement.lang = lang;
}

// Chooses the language, remembers it, and tells the page to redraw.
export function setLang(next) {
  lang = next === 'ne' ? 'ne' : 'en';
  try { localStorage.setItem(SAVED, lang); } catch { /* private mode: it just will not be remembered */ }
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event('langchange'));
}

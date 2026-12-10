// Edit this list to match the college's real departments.
export const DEPARTMENTS = ['BCA', 'BBA', 'BIM', 'BIT', 'BSc CSIT'];
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const toDate = sqlDate => new Date(sqlDate.replace(' ', 'T') + 'Z');

export function fmtDate(sqlDate) {
  return toDate(sqlDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function fmtDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

// The date shown on a notice: the admin's notice date if set, otherwise the publish date.
export function noticeDate(n) {
  return n.notice_date ? fmtDay(n.notice_date) : fmtDate(n.created_at);
}

export const MAX_UPLOAD_MB = 5;
export const isImageFile = file => /\.(png|jpg|webp)$/.test(file || '');

// Uploads a PDF/PNG/JPG/WebP and returns { file, name } to attach to a notice.
export async function uploadFile(fileObj) {
  if (fileObj.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error(`File too large (max ${MAX_UPLOAD_MB} MB)`);
  const token = localStorage.getItem('adminToken');
  let res;
  try {
    res = await fetch('/api/upload?name=' + encodeURIComponent(fileObj.name), {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${token}` },
      body: fileObj,
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data;
}

export function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function targetLabel(n) {
  const parts = [];
  parts.push(n.department ? n.department : 'All departments');
  parts.push(n.semester ? `Semester ${n.semester}` : 'All semesters');
  return parts.join(' / ');
}

export function isExpired(n) {
  return !!n.expires_at && n.expires_at < new Date().toISOString().slice(0, 10);
}

// ---- "New" badge: a notice is new if it is recent and this browser has not opened it yet ----
const SEEN_KEY = 'seenNotices';
const seen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); } catch { return new Set(); } };
export function markSeen(id) {
  const s = seen(); s.add(Number(id));
  localStorage.setItem(SEEN_KEY, JSON.stringify([...s]));
}
export function isNew(n) {
  const ageDays = (Date.now() - toDate(n.created_at).getTime()) / 86400000;
  return ageDays <= 14 && !seen().has(n.id);
}

export async function api(path, options = {}) {
  const token = localStorage.getItem('adminToken');
  const studentToken = localStorage.getItem('studentToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(studentToken ? { 'X-Student-Token': studentToken } : {}),
  };
  let res;
  try {
    res = await fetch(path, { ...options, headers });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ---- student session (kept in this browser) ----
export const studentToken = () => localStorage.getItem('studentToken');
export function saveStudent(token, student) {
  localStorage.setItem('studentToken', token);
  localStorage.setItem('studentName', student.name);
}
export function clearStudent() {
  localStorage.removeItem('studentToken');
  localStorage.removeItem('studentName');
}

// ---- staff who are logged in never see the student login (header or footer) ----
const staffSession = () => !!localStorage.getItem('adminToken');
let lastActive;   // remembers how the page drew its header, so it can be redrawn
function syncStaffState() { document.body?.classList.toggle('staff-in', staffSession()); }

export function header(active) {
  lastActive = active;
  syncStaffState();
  const name = studentToken() ? localStorage.getItem('studentName') : '';
  // Visitors and students do not see a staff link. Staff who are logged in get a "Dashboard" button instead of "Student login".
  const staffIn = staffSession() || active === 'admin';
  const theme = localStorage.getItem('theme') || 'executive';
  const options = THEMES.map(([id, label]) => `<option value="${id}"${id === theme ? ' selected' : ''}>${label}</option>`).join('');
  return `<header id="siteHeader"><div class="bar">
    <a class="brand" href="/" aria-label="College Notice Board - home"><img class="brand-logo" src="/logo.png" alt="College Notice Board" width="93" height="64"></a>
    <nav>${active === 'admin'
        ? '<a class="nav-link" href="/admin.html">Dashboard</a>'          // staff pages: "View notices" button below already goes to the public list
        : '<a class="nav-link" href="/">Notices</a>'}
      <select id="themePicker" aria-label="Theme">${options}</select>
      ${active === 'admin'
        ? '<a class="nav-cta" href="/">View notices</a>'                       // staff pages: no student login here
        : staffIn
          ? '<a class="nav-cta" href="/admin.html">Dashboard</a>'               // public pages, staff logged in: no student login either
          : `<a class="nav-cta" href="/student.html">${name ? 'Hi, ' + esc(name.split(' ')[0]) : 'Student login'}</a>`}</nav>
  </div></header>`;
}

// A saved staff login can be old (sessions last 12 hours). Check it once, so an expired one
// cannot hide the student login from an ordinary visitor.
async function verifyStaffSession() {
  const token = localStorage.getItem('adminToken');
  if (!token) return;
  let ok = true;
  try { ok = (await fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } })).status !== 401; } catch { return; } // offline: keep as is
  if (ok) return;
  localStorage.removeItem('adminToken');
  syncStaffState();
  const h = document.getElementById('header');
  if (h && lastActive !== 'admin') h.innerHTML = header(lastActive);
}
if (typeof document !== 'undefined') { syncStaffState(); window.addEventListener('load', verifyStaffSession); }

// header turns into frosted glass once the page is scrolled
function markScrolled() { document.getElementById('siteHeader')?.classList.toggle('scrolled', window.scrollY > 24); }
window.addEventListener('scroll', markScrolled, { passive: true });
window.addEventListener('load', markScrolled);

// sections with class "reveal" fade and rise in when they scroll into view
export function watchReveals() {
  const els = document.querySelectorAll('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(e => io.observe(e));
}

// count a number up from 0 (skipped when the user prefers reduced motion)
export function countUp(el, to, ms = 900) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Number.isFinite(to)) { el.textContent = to; return; }
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, (now - start) / ms);
    el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---- themes (colours live in style.css; theme.js applies the saved one before the page is drawn) ----
const THEMES = [['executive', 'Executive navy'], ['emerald', 'Emerald'], ['classic', 'Classic blue'], ['maroon', 'Maroon & gold'], ['violet', 'Violet'], ['midnight', 'Midnight (dark)']];
document.addEventListener('change', e => {
  if (e.target && e.target.id === 'themePicker') {
    localStorage.setItem('theme', e.target.value);
    document.documentElement.setAttribute('data-theme', e.target.value);
    window.dispatchEvent(new Event('themechange'));
  }
});

// ---- 3D tilt: cards lean slightly toward the mouse (only with a mouse, and not when motion is reduced) ----
if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  document.addEventListener('pointermove', e => {
    const card = e.target.closest && e.target.closest('.card, .stat, .cat-tile, .step');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
    card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 11).toFixed(2) + 'deg');
    card.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - 0.5) * 11).toFixed(2) + 'deg');
  });
  document.addEventListener('pointerout', e => {
    const card = e.target.closest && e.target.closest('.card, .stat, .cat-tile, .step');
    if (card && !card.contains(e.relatedTarget)) { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); card.style.removeProperty('--mx'); card.style.removeProperty('--my'); }
  });
}

// ---- logo: the College Notice Board emblem (public/logo.png, transparent background). Used everywhere. ----
export function logoImg(height = 56) {
  const width = Math.round(height * 350 / 240); // the image is 350 x 240
  return `<img class="logo" src="/logo.png" alt="College Notice Board logo" width="${width}" height="${height}">`;
}

// ---- category icons (drawn here, no icon files): exam = document, event = calendar, general = megaphone ----
const ICON_PATHS = {
  exam: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><path d="M10 14l2 2 4-4"/>',
  event: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9 14h2M13 14h2M9 17h2"/>',
  general: '<path d="M4 10v4l11 4V6z"/><path d="M18 9a4 4 0 010 6"/><path d="M7 15l1.2 4.2"/>',
};
export function catIcon(cat) {
  return `<span class="card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[cat] || ICON_PATHS.general}</svg></span>`;
}

// ---- footer on every page ----
if (typeof document !== 'undefined' && !document.querySelector('footer.site')) {
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="site no-print">
      <div class="foot-grid">
        <div class="foot-brand">
          <div class="foot-logo">${logoImg(96)}</div>
          <p>One place for every exam date, event and announcement, so no student misses what matters.</p>
        </div>
        <div><h4>Explore</h4><a href="/">All notices</a><a class="foot-student" href="/student.html">Student login</a><a href="/feed.xml">RSS feed</a></div>
        <div><h4>For staff</h4><a href="/admin.html">Staff login</a><a href="/admin.html">Publish a notice</a></div>
        <div><h4>About</h4><span>College Notice &amp; Announcement Portal</span><span>IT Fest Hackathon 2026</span></div>
      </div>
      <div class="foot-bottom">Built with care for students and staff. Works on phones, tablets and computers.</div>
    </footer>`);
}
watchReveals();
window.addEventListener('load', () => { watchReveals(); setTimeout(watchReveals, 600); });

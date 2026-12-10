// 3D notice board for the home page banner (three.js).
// It shows the latest notices pinned on a cork board, reacts to the mouse, and opens a notice when clicked.
// startHero3D() returns false when the device cannot run WebGL, and the page keeps the flat logo instead.
import * as THREE from '/vendor/three/three.module.js';

const CATEGORY_COLORS = { exam: '#e5484d', event: '#2f81d8', general: '#8a63d2' };
const NOTE_SLOTS = [[-1.2, 0.78], [1.2, 0.72], [-1.0, -0.74], [1.25, -0.8]]; // where up to 4 notes are pinned
const NOTE_W = 1.75, NOTE_H = 1.23;

const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

// Draws a paper note (category band, title, start of the text) onto a canvas used as the note's front.
function noteTexture(n) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 360;
  const g = c.getContext('2d');
  const accent = CATEGORY_COLORS[n.category] || '#667085';
  g.fillStyle = n.is_important ? '#fff1b8' : '#fffdf5';
  g.fillRect(0, 0, 512, 360);
  g.fillStyle = accent;
  g.fillRect(0, 0, 512, 58);
  g.fillStyle = '#ffffff';
  g.font = 'bold 27px system-ui, Segoe UI, Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(String(n.category || '').toUpperCase() + (n.is_important ? '   \u2605 IMPORTANT' : ''), 22, 30);

  const wrap = (text, maxWidth, maxLines) => {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
      if (lines.length === maxLines) break;
    }
    if (lines.length < maxLines && line) lines.push(line);
    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S{0,3}$/, '') + '...';
    return lines;
  };

  g.textBaseline = 'alphabetic';
  g.fillStyle = '#1d2433';
  g.font = 'bold 36px system-ui, Segoe UI, Arial, sans-serif';
  wrap(n.title, 466, 3).forEach((l, i) => g.fillText(l, 22, 112 + i * 44));
  g.fillStyle = '#5b6578';
  g.font = '23px system-ui, Segoe UI, Arial, sans-serif';
  wrap(n.body, 466, 2).forEach((l, i) => g.fillText(l, 22, 270 + i * 30));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Speckled cork surface drawn with random dots (no image file needed).
function corkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c99a62';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const shade = Math.random();
    g.fillStyle = shade < 0.5 ? 'rgba(120, 76, 30, 0.35)' : 'rgba(240, 205, 150, 0.35)';
    g.beginPath();
    g.arc(Math.random() * 256, Math.random() * 256, Math.random() * 2.2 + 0.4, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function startHero3D(container, notices = []) {
  let renderer;
  try {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return false;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch { return false; }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const root = new THREE.Group();
  scene.add(root);

  // --- lights ---
  scene.add(new THREE.AmbientLight(0xffffff, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 2.0);
  sun.position.set(2.5, 3.5, 5);
  scene.add(sun);
  const fill = new THREE.PointLight(new THREE.Color(cssVar('--primary', '#0e7a5f')), 18, 20);
  fill.position.set(-4, -1, 3);
  scene.add(fill);

  // --- the board: wooden frame + cork ---
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 3.5, 0.22),
    new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.65, metalness: 0.05 }));
  root.add(frame);
  const cork = new THREE.Mesh(
    new THREE.BoxGeometry(4.7, 3.2, 0.12),
    new THREE.MeshStandardMaterial({ map: corkTexture(), roughness: 1 }));
  cork.position.z = 0.07;
  root.add(cork);

  // --- notes pinned to the board ---
  const notes = [];
  notices.slice(0, NOTE_SLOTS.length).forEach((n, i) => {
    const paper = new THREE.MeshStandardMaterial({ color: n.is_important ? '#fff1b8' : '#fffdf5', roughness: 0.9 });
    const front = new THREE.MeshStandardMaterial({ map: noteTexture(n), roughness: 0.9 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(NOTE_W, NOTE_H, 0.025), [paper, paper, paper, paper, front, paper]);
    const [x, y] = NOTE_SLOTS[i];
    const tilt = (Math.random() - 0.5) * 0.14;
    mesh.position.set(x, y, 0.145);
    mesh.rotation.z = tilt;
    mesh.userData = { id: n.id, baseZ: 0.145, baseRotZ: tilt, phase: i * 1.3, scale: 1 };
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 20, 20),
      new THREE.MeshStandardMaterial({ color: CATEGORY_COLORS[n.category] || '#e5484d', roughness: 0.25, metalness: 0.3 }));
    pin.position.set(NOTE_W / 2 - 0.17, NOTE_H / 2 - 0.12, 0.04); // top-right corner, clear of the category text
    mesh.add(pin);
    root.add(mesh);
    notes.push(mesh);
  });

  // --- floating shapes around the board for depth ---
  const decorMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(cssVar('--header-text', '#ffffff')), roughness: 0.35, transparent: true, opacity: 0.55, flatShading: true });
  const decor = [];
  [[-3.1, 1.6, 0.6, 0.2], [3.2, 1.2, 0.3, 0.16], [3.0, -1.7, 0.7, 0.22], [-2.9, -1.5, 0.4, 0.14], [0.4, 2.2, 0.8, 0.12], [-0.6, -2.2, 0.9, 0.17]]
    .forEach(([x, y, z, r], k) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), decorMaterial);
      m.position.set(x, y, z);
      m.userData = { baseY: y, phase: k * 1.1, spin: 0.004 + k * 0.0012 };
      scene.add(m);
      decor.push(m);
    });
  window.addEventListener('themechange', () => {
    decorMaterial.color = new THREE.Color(cssVar('--header-text', '#ffffff'));
    fill.color = new THREE.Color(cssVar('--primary', '#0e7a5f'));
    if (reduceMotion) renderOnce();
  });

  root.rotation.x = -0.05;

  // --- size ---
  function resize() {
    const w = Math.max(container.clientWidth, 1), h = Math.max(container.clientHeight, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // pull the camera back until the whole board fits, with room for the swing
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(3.25 / (t * camera.aspect), 2.35 / t) * 1.04;
    camera.position.set(0, 0.1, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    if (reduceMotion) renderOnce();
  }

  // --- mouse: parallax + hover + click ---
  const hero = container.closest('.hero2, .hero') || container;
  let tx = 0, ty = 0, cx = 0, cy = 0, hovered = null;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function setPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    setPointer(e);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(notes, false)[0];
    hovered = hit ? hit.object : null;
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'default';
  });
  hero.addEventListener('pointerleave', () => { tx = ty = 0; hovered = null; renderer.domElement.style.cursor = 'default'; });
  renderer.domElement.addEventListener('click', e => {
    setPointer(e);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(notes, false)[0];
    if (hit) location.href = `/notice.html?id=${hit.object.userData.id}`;
  });

  // --- animation (paused when hidden or off screen) ---
  const clock = new THREE.Clock();
  let running = false, visible = true, raf = 0;
  function renderOnce() { renderer.render(scene, camera); }
  function tick() {
    raf = 0;
    if (!running) return;
    const t = clock.getElapsedTime();
    cx += (tx - cx) * 0.06;
    cy += (ty - cy) * 0.06;
    root.rotation.y = cx * 0.5 + Math.sin(t * 0.5) * 0.13;
    root.rotation.x = -0.05 - cy * 0.22 + Math.sin(t * 0.4) * 0.03;
    notes.forEach(m => {
      const u = m.userData;
      m.position.z = u.baseZ + Math.sin(t * 1.2 + u.phase) * 0.012 + (m === hovered ? 0.12 : 0);
      m.rotation.z = u.baseRotZ + Math.sin(t * 0.8 + u.phase) * 0.012;
      u.scale += ((m === hovered ? 1.07 : 1) - u.scale) * 0.15;
      m.scale.setScalar(u.scale);
    });
    decor.forEach(d => {
      d.position.y = d.userData.baseY + Math.sin(t * 0.9 + d.userData.phase) * 0.14;
      d.rotation.x += d.userData.spin;
      d.rotation.y += d.userData.spin * 1.4;
    });
    renderOnce();
    raf = requestAnimationFrame(tick);
  }
  function update() {
    const shouldRun = visible && !document.hidden && !reduceMotion;
    if (shouldRun && !running) { running = true; clock.start(); if (!raf) raf = requestAnimationFrame(tick); }
    if (!shouldRun && running) { running = false; }
  }
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); }).observe(container);
  document.addEventListener('visibilitychange', update);
  new ResizeObserver(resize).observe(container);
  resize();
  update();
  if (reduceMotion) renderOnce();
  return true;
}

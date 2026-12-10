// 3D hero scene (three.js): your latest notices as glass cards orbiting a glowing crystal core,
// with orbit rings and drifting particles. The carousel turns by itself, follows the mouse, tilts as you scroll,
// slows down when you hover a card, and a click on a card opens that notice.
// startHero3D() returns false when the device cannot run WebGL, and the page keeps the flat logo instead.
import * as THREE from '/vendor/three/three.module.js';

const CATEGORY_COLORS = { exam: '#ef5a61', event: '#34a6e8', general: '#9d83f2' };
const CARD_W = 1.75, CARD_H = 1.19, CARD_D = 0.08;
const ORBIT_R = 2.5;     // radius of the carousel
const MAX_CARDS = 5;

const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const accentColor = () => new THREE.Color(cssVar('--primary', '#1d3f8f')).lerp(new THREE.Color('#9db8ff'), 0.45);

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// A notice drawn as a dark glass card: category chip, title, the start of the text and "Read notice".
function cardTexture(n) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 440;
  const g = c.getContext('2d');
  const accent = CATEGORY_COLORS[n.category] || '#8aa0c8';
  const bg = g.createLinearGradient(0, 0, 640, 440);
  bg.addColorStop(0, '#1b2d5c'); bg.addColorStop(1, '#0d1a3b');
  roundRect(g, 0, 0, 640, 440, 40); g.fillStyle = bg; g.fill();
  g.save(); roundRect(g, 0, 0, 640, 440, 40); g.clip();
  const glow = g.createRadialGradient(560, 30, 10, 560, 30, 330);
  glow.addColorStop(0, 'rgba(255,255,255,.20)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 640, 440);
  g.fillStyle = accent; g.fillRect(0, 0, 14, 440);
  g.restore();
  roundRect(g, 1.5, 1.5, 637, 437, 39); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.stroke();

  const font = (px, weight = '') => `${weight} ${px}px "Plus Jakarta Sans", system-ui, "Segoe UI", Arial, sans-serif`.trim();
  const label = String(n.category || '').toUpperCase();
  g.font = font(24, '700');
  const chipW = g.measureText(label).width + 40;
  roundRect(g, 44, 40, chipW, 44, 22); g.fillStyle = accent; g.fill();
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText(label, 64, 63);
  if (n.is_important) {
    g.fillStyle = '#ffd166'; g.font = font(24, '700');
    g.fillText('\u2605 IMPORTANT', 44 + chipW + 18, 63);
  }

  const wrap = (text, maxWidth, maxLines) => {
    const words = String(text).split(/\s+/);
    const lines = []; let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxWidth && line) { lines.push(line); line = w; if (lines.length === maxLines) break; } else line = test;
    }
    if (lines.length < maxLines && line) lines.push(line);
    const used = lines.join(' ').length;
    if (lines.length === maxLines && used < String(text).trim().length) lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S{0,2}$/, '') + '...';
    return lines;
  };
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffffff'; g.font = font(44, '800');
  wrap(n.title, 550, 3).forEach((l, i) => g.fillText(l, 44, 150 + i * 54));
  g.fillStyle = 'rgba(255,255,255,.68)'; g.font = font(26);
  wrap(n.body, 550, 2).forEach((l, i) => g.fillText(l, 44, 318 + i * 34));
  g.fillStyle = accent; g.font = font(26, '700');
  g.fillText('Read notice \u2192', 44, 412);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function slabGeometry(w, h, r, depth) {
  const x = -w / 2, y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 3, curveSegments: 8 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function haloTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,.6)'); r.addColorStop(0.4, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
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
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const root = new THREE.Group();
  scene.add(root);

  // lights
  scene.add(new THREE.AmbientLight(0xffffff, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2.5, 3.5, 5);
  scene.add(sun);
  const coreLight = new THREE.PointLight(accentColor(), 30, 14);
  coreLight.position.set(0, 0, 1.2);
  root.add(coreLight);

  // soft glow behind the core
  const ringColor = new THREE.Color(cssVar('--header-text', '#ffffff'));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -1.2;
  root.add(halo);

  // crystal core: glowing gem inside a turning wireframe, with two thin crossing rings
  const core = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({ color: accentColor(), roughness: 0.18, metalness: 0.55, emissive: accentColor(), emissiveIntensity: 0.6, flatShading: true }));
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1),
    new THREE.MeshBasicMaterial({ color: ringColor, wireframe: true, transparent: true, opacity: 0.38, depthWrite: false }));
  const coreRings = [0, 1].map(k => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.012, 10, 120), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.5, depthWrite: false }));
    m.rotation.set(k ? 1.1 : 0.3, k ? 0.2 : 1.2, 0);
    return m;
  });
  core.add(gem, wire, ...coreRings);
  root.add(core);

  // the path the cards travel on
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(ORBIT_R, 0.01, 8, 200), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.28, depthWrite: false }));
  orbit.rotation.x = Math.PI / 2;
  root.add(orbit);
  const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(ORBIT_R + 0.55, 0.008, 8, 200), new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.14, depthWrite: false }));
  orbit2.rotation.x = Math.PI / 2;
  root.add(orbit2);

  // glass notice cards on the carousel
  const cards = [];
  const list = notices.slice(0, MAX_CARDS);
  list.forEach((n, i) => {
    const accent = CATEGORY_COLORS[n.category] || '#8aa0c8';
    const group = new THREE.Group();
    const slab = new THREE.Mesh(slabGeometry(CARD_W, CARD_H, 0.13, CARD_D),
      new THREE.MeshStandardMaterial({ color: accent, roughness: 0.28, metalness: 0.55, emissive: accent, emissiveIntensity: 0.2, transparent: true }));
    group.add(slab);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), new THREE.MeshBasicMaterial({ map: cardTexture(n), transparent: true }));
    face.position.z = CARD_D / 2 + 0.02;
    group.add(face);
    group.userData = { id: n.id, angle0: (i / list.length) * Math.PI * 2, phase: i * 1.7, lift: 0, face, slab };
    root.add(group);
    cards.push(group);
  });

  // drifting particles for depth
  const COUNT = 280;
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 11;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 6.4;
    pos[i * 3 + 2] = Math.random() * 6 - 3.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({ color: ringColor, size: 0.04, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  window.addEventListener('themechange', () => {
    const c = new THREE.Color(cssVar('--header-text', '#ffffff'));
    [wire, orbit, orbit2, ...coreRings].forEach(m => m.material.color.copy(c)); pMat.color.copy(c);
    const a = accentColor();
    gem.material.color.copy(a); gem.material.emissive.copy(a); coreLight.color.copy(a);
    if (reduceMotion) renderOnce();
  });

  // size: pull the camera back until everything fits
  function resize() {
    const w = Math.max(container.clientWidth, 1), h = Math.max(container.clientHeight, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(3.55 / (t * camera.aspect), 2.5 / t) * 1.0;
    camera.position.set(0, 0.1, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    placeCards(0);
    if (reduceMotion) renderOnce();
  }

  // card placement: each card sits on the circle, always turns its face to the viewer,
  // is bigger and brighter at the front of the circle and smaller and dimmer at the back
  let spin = 0;
  function placeCards(t) {
    cards.forEach(c => {
      const u = c.userData;
      const a = u.angle0 + spin;
      const x = Math.cos(a) * ORBIT_R, z = Math.sin(a) * ORBIT_R;
      const front = (Math.sin(a) + 1) / 2;                       // 1 = nearest the viewer, 0 = far side
      c.position.set(x, Math.sin(t * 0.9 + u.phase) * 0.07, z);
      c.quaternion.copy(camera.quaternion);
      c.rotateY(-x * 0.06 - cx * 0.1);                          // a little turn so the cards feel solid, not flat
      c.scale.setScalar((0.74 + front * 0.34) * (1 + u.lift * 0.1));
      u.face.material.opacity = 0.42 + front * 0.58;
      u.slab.material.opacity = 0.55 + front * 0.45;
    });
  }

  // mouse, scroll and clicks
  const hero = container.closest('.hero2, .hero') || container;
  let tx = 0, ty = 0, cx = 0, cy = 0, hovered = null, scroll = 0, slow = 1;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const cardOf = obj => { while (obj && !cards.includes(obj)) obj = obj.parent; return obj || null; };
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(cards, true)[0];
    return hit ? cardOf(hit.object) : null;
  }
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    hovered = pick(e);
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'default';
  });
  hero.addEventListener('pointerleave', () => { tx = ty = 0; hovered = null; renderer.domElement.style.cursor = 'default'; });
  renderer.domElement.addEventListener('click', e => {
    const c = pick(e);
    if (c) location.href = `/notice.html?id=${c.userData.id}`;
  });
  const onScroll = () => { scroll = clamp(window.scrollY / Math.max(hero.offsetHeight * 0.85, 1), 0, 1); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // animation: paused when hidden or off screen
  let running = false, visible = true, raf = 0, last = 0, clockT = 0;
  function renderOnce() { renderer.render(scene, camera); }
  function tick(now) {
    raf = 0;
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.1); last = now; clockT += dt;
    const t = clockT;
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    slow += ((hovered ? 0.05 : 1) - slow) * 0.08;               // the carousel slows down while you look at a card
    spin += dt * 0.2 * slow;                                    // unhurried, so every notice can be read
    root.rotation.y = cx * 0.35 + scroll * 0.7;
    root.rotation.x = 0.26 - cy * 0.14 + scroll * 0.12;
    root.position.y = scroll * 0.6;
    core.rotation.y += dt * 0.5; core.rotation.x += dt * 0.2;
    wire.rotation.y -= dt * 0.35;
    const pulse = 1 + Math.sin(t * 1.6) * 0.05;
    gem.scale.setScalar(pulse);
    halo.material.opacity = 0.8 + Math.sin(t * 1.2) * 0.12;
    coreRings.forEach((r, k) => { r.rotation.z += dt * (k ? -0.5 : 0.4); });
    orbit.rotation.z += dt * 0.05;
    particles.rotation.y = t * 0.02 + cx * 0.15;
    cards.forEach(c => { c.userData.lift += ((c === hovered ? 1 : 0) - c.userData.lift) * 0.14; });
    placeCards(t);
    renderOnce();
    raf = requestAnimationFrame(tick);
  }
  function update() {
    const shouldRun = visible && !document.hidden && !reduceMotion;
    if (shouldRun && !running) { running = true; last = performance.now(); if (!raf) raf = requestAnimationFrame(tick); }
    if (!shouldRun && running) running = false;
  }
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); }).observe(container);
  document.addEventListener('visibilitychange', update);
  new ResizeObserver(resize).observe(container);
  root.rotation.x = 0.26;
  resize();
  update();
  if (reduceMotion) renderOnce();
  return true;
}

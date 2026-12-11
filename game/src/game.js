// ===================== UNIDENTIFIED FOOD-TRUCKING OBJECT — PROTOTYPE =====================
'use strict';

// ---------- Utils ----------
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
const hex = c => '#' + c.toString(16).padStart(6, '0');
const stars = q => { const n = clamp(Math.round(q * 5), 1, 5); return '★'.repeat(n) + '☆'.repeat(5 - n); };
const WORLD = 400; // half-size of each planet's playable square

// ---------- Save ----------
const SAVE_KEY = 'ufto-proto-save-v1';
function defaultSave() {
  return {
    v: 4, profile: null, money: 50, tiers: {}, tips: {}, kills: {}, owned: { hat_none: 1, ufo_silver: 1 },
    equip: { hat: 'hat_none', ufo: 'ufo_silver' }, inv: {}, tray: [], planet: 0, planets: {},
    known: {}, settings: { layout: 'xbox', sens: 1, invert: false }, won: false,
  };
}
function migrate(s) {
  if (s.v === 1) { // revision 1: one-off upgrades became tiered lines bought in town shops
    const u = s.upgrades || {};
    s.tiers = { grill: u.grill3 ? 2 : u.grill2 ? 1 : 0, gun: u.gun3 ? 2 : u.gun2 ? 1 : 0, armor: u.armor ? 1 : 0, boots: u.boots ? 2 : 0, thrust: u.thrust ? 2 : 0, sign: u.sign ? 1 : 0 };
    delete s.upgrades; s.v = 2;
  }
  if (s.v === 2) { // revision 2: no more pre-cooked tray — dishes are cooked live. Refund their ingredients.
    for (const d of s.tray || []) for (const [k, v] of Object.entries(DISHES[d.id].needs)) s.inv[k] = (s.inv[k] || 0) + v;
    s.tray = []; s.tips = s.tips || {}; s.kills = s.kills || {}; s.v = 3;
  }
  if (s.v === 3) { // revision 3: critic now unlocks after satisfied customers instead of days
    for (const p of Object.values(s.planets || {})) for (const t of Object.values(p.towns || {})) { t.need = t.need || CRITIC_NEED; t.sat = t.critic || t.complete ? t.need : Math.min(t.need - 1, (t.days || 0) * 4); }
    s.v = 4;
  }
  return s;
}
let S = (() => { try { const s = JSON.parse(Platform.storage.get(SAVE_KEY)); if (s && s.v >= 1 && s.v <= 4) return Object.assign(defaultSave(), migrate(s)); } catch (e) { } return defaultSave(); })();
function save() { try { Platform.storage.set(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function townState(pid, tid) {
  const p = S.planets[pid] || (S.planets[pid] = { towns: {} });
  return p.towns[tid] || (p.towns[tid] = { met: false, days: 0, sat: 0, need: CRITIC_NEED, critic: false, complete: false, quest: 0, qprog: 0 });
}
const planetComplete = i => PLANETS[i].towns.every(t => townState(PLANETS[i].id, t.id).complete);
const planetUnlocked = i => i === 0 || planetComplete(i - 1);
const allPlanetsDone = () => PLANETS.every((p, i) => planetComplete(i));
const maxHP = () => 100 + ARMOR_HP[tier('armor')];

// ---------- Audio (tiny synth blips) ----------
let AC = null;
function beep(f = 440, d = 0.08, type = 'square', v = 0.06, slide = 0) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f; if (slide) o.frequency.linearRampToValueAtTime(f + slide, AC.currentTime + d);
    g.gain.value = v; g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}
const sfx = {
  shoot: () => beep(900, 0.12, 'sawtooth', 0.04, -600), hit: () => beep(200, 0.08, 'square', 0.05),
  pick: () => beep(660, 0.06, 'sine', 0.08, 300), coin: () => { beep(988, 0.07, 'square', 0.04); setTimeout(() => beep(1319, 0.12, 'square', 0.04), 70); },
  hurt: () => beep(120, 0.2, 'sawtooth', 0.08, -60), ui: () => beep(520, 0.04, 'triangle', 0.05),
  good: () => beep(784, 0.1, 'triangle', 0.08, 200), bad: () => beep(160, 0.25, 'sawtooth', 0.06, -80),
};

// ---------- Renderer / scene ----------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 1400);
camera.rotation.order = 'YXZ';
scene.add(camera);
const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(100, 200, 80); scene.add(sun);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// First-person arm + ray gun attached to camera
const gunRig = new THREE.Group(); camera.add(gunRig); gunRig.scale.setScalar(0.45);
let gunBody;
function rebuildGun() {
  while (gunRig.children.length) gunRig.remove(gunRig.children[0]);
  const skin = S.profile ? S.profile.skin : 0x9ccc65;
  const arm = mesh(G.cyl(0.06, 0.07, 0.6), skin); arm.rotation.x = Math.PI / 2; arm.position.set(0.05, -0.05, 0.25); gunRig.add(arm);
  const col = GUN_COLORS[tier('gun')];
  gunBody = mesh(G.box(0.14, 0.16, 0.45), 0x37474f); gunRig.add(gunBody);
  const barrel = mesh(G.cyl(0.04, 0.06, 0.35, 8), col, { emissive: col }); barrel.rotation.x = Math.PI / 2; barrel.position.z = -0.35; gunRig.add(barrel);
  const ring = mesh(G.cyl(0.09, 0.09, 0.05, 10), col, { emissive: col }); ring.rotation.x = Math.PI / 2; ring.position.z = -0.25; gunRig.add(ring);
}

// ---------- Input (keyboard/mouse, gamepad, touch — auto-switching) ----------
const keys = {};
let lastDevice = 'kbm';
const look = { x: 0, y: 0 };
let mouseFire = false, locked = false, lockFailed = false;
const pressedQueue = new Set(); // one-shot actions for this frame
addEventListener('keydown', e => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') { if (e.code === 'Enter') document.activeElement.blur(); return; }
  if (!keys[e.code]) {
    const map = { KeyE: 'interact', KeyF: 'interact', Space: 'jump', KeyM: 'map', KeyQ: 'swap', Escape: 'back', Tab: 'back', Enter: 'confirm', KeyC: 'down', ArrowUp: 'navUp', ArrowDown: 'navDown', KeyW: 'navUpSoft', KeyS: 'navDownSoft' };
    if (map[e.code]) pressedQueue.add(map[e.code]);
    if (e.code === 'Escape') pressedQueue.add('pause');
  }
  keys[e.code] = true; lastDevice = 'kbm';
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseFire = false; });

let drag = null;
let lastTouchT = -1e9;
canvas.addEventListener('mousedown', e => {
  if (performance.now() - lastTouchT < 1000) return; // ignore synthetic mouse events after a tap
  lastDevice = 'kbm';
  if (UI.top()) return;
  if (!locked && !lockFailed) {
    try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { lockFailed = true; }); } catch (err) { lockFailed = true; }
    setTimeout(() => { if (!locked) lockFailed = true; }, 1000);
    return;
  }
  if (locked) { if (e.button === 0) { mouseFire = true; pressedQueue.add('fire'); } if (e.button === 2) mouseScope = true; return; }
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
});
let mouseScope = false, wheelT = 0;
addEventListener('wheel', e => { if (!GAME.started || UI.top()) return; const now = performance.now(); if (now - wheelT > 250 && Math.abs(e.deltaY) > 2) { wheelT = now; pressedQueue.add('swap'); } }, { passive: true });
addEventListener('mouseup', e => {
  if (e.button === 2) mouseScope = false;
  if (e.button !== 0) return;
  mouseFire = false;
  if (performance.now() - lastTouchT < 1000) { drag = null; return; }
  if (drag && drag.moved < 6 && !UI.top()) pressedQueue.add('fire');
  drag = null;
});
addEventListener('mousemove', e => {
  if (locked) { look.x += e.movementX; look.y += e.movementY; }
  else if (drag) { look.x += e.clientX - drag.x; look.y += e.clientY - drag.y; drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; }
});
document.addEventListener('pointerlockchange', () => {
  const was = locked; locked = document.pointerLockElement === canvas;
  if (was && !locked && !UI.top() && GAME.started && !GAME.dead) openPause();
});
document.addEventListener('pointerlockerror', () => { lockFailed = true; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// Gamepad
const PAD_PREV = [];
let padState = { lx: 0, ly: 0, rx: 0, ry: 0, btn: [] };
const dz = v => Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82;
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
  if (!gp) { padState = { lx: 0, ly: 0, rx: 0, ry: 0, btn: [] }; return; }
  const btn = gp.buttons.map(b => b.pressed || b.value > 0.5);
  padState = { lx: dz(gp.axes[0] || 0), ly: dz(gp.axes[1] || 0), rx: dz(gp.axes[2] || 0), ry: dz(gp.axes[3] || 0), btn };
  const any = btn.some(Boolean) || Math.abs(padState.lx) + Math.abs(padState.ly) + Math.abs(padState.rx) + Math.abs(padState.ry) > 0.2;
  if (any) lastDevice = 'pad';
  const sw = S.settings.layout === 'switch';
  const edge = i => btn[i] && !PAD_PREV[i];
  // Standard mapping: 0 bottom, 1 right, 2 left, 3 top, 4 LB, 5 RB, 6 LT, 7 RT, 9 start, 12-15 dpad
  if (edge(0)) { pressedQueue.add('jump'); if (!sw) pressedQueue.add('confirm'); else pressedQueue.add('back'); }
  if (edge(1)) { if (sw) pressedQueue.add('confirm'); else pressedQueue.add('back'); }
  if (edge(2)) pressedQueue.add('interact');
  if (edge(3)) pressedQueue.add('swap');
  if (edge(8)) pressedQueue.add('map');
  if (edge(7)) pressedQueue.add('fire');
  if (edge(9)) pressedQueue.add('pause');
  if (edge(12)) pressedQueue.add('navUp');
  if (edge(13)) pressedQueue.add('navDown');
  // stick nav with repeat for menus
  const now = performance.now();
  if (Math.abs(padState.ly) > 0.6) { if (!pollPad.navT || now - pollPad.navT > 220) { pressedQueue.add(padState.ly < 0 ? 'navUp' : 'navDown'); pollPad.navT = now; } } else pollPad.navT = 0;
  for (let i = 0; i < btn.length; i++) PAD_PREV[i] = btn[i];
}
addEventListener('gamepadconnected', () => { toast('🎮 Controller connected'); });

// Touch
const touch = { active: false, joy: null, look: null, mx: 0, my: 0, fire: false, up: false, down: false };
function setupTouch() {
  if (touch.active) return; touch.active = true; document.body.classList.add('touch');
  const joy = $('t-joy'), knob = $('t-knob');
  joy.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; touch.joy = { id: t.identifier }; }, { passive: false });
  const btn = (id, down, up) => { const el = $(id); el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); lastDevice = 'touch'; down(); }, { passive: false }); el.addEventListener('touchend', e => { e.preventDefault(); up && up(); }, { passive: false }); };
  btn('t-fire', () => { touch.fire = true; pressedQueue.add('fire'); }, () => touch.fire = false);
  btn('t-jump', () => { touch.up = true; pressedQueue.add('jump'); }, () => touch.up = false);
  btn('t-down', () => touch.down = true, () => touch.down = false);
  btn('t-use', () => { pressedQueue.add('interact'); touch.use = true; }, () => touch.use = false);
  btn('t-map', () => pressedQueue.add('map'));
  btn('t-swap', () => pressedQueue.add('swap'));
  btn('t-scope', () => { touch.scope = !touch.scope; $('t-scope').classList.toggle('on', touch.scope); });
  btn('t-menu', () => pressedQueue.add('pause'));
  canvas.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true });
  addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (touch.joy && t.identifier === touch.joy.id) {
        const r = joy.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = (t.clientX - cx) / (r.width / 2), dy = (t.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        touch.mx = dx; touch.my = dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`;
      } else if (touch.look && t.identifier === touch.look.id) { look.x += (t.clientX - touch.look.x) * 1.6; look.y += (t.clientY - touch.look.y) * 1.6; touch.look.x = t.clientX; touch.look.y = t.clientY; }
    }
  }, { passive: true });
  addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (touch.joy && t.identifier === touch.joy.id) { touch.joy = null; touch.mx = touch.my = 0; knob.style.transform = ''; }
      if (touch.look && t.identifier === touch.look.id) touch.look = null;
    }
  });
}
addEventListener('touchstart', () => { lastDevice = 'touch'; lastTouchT = performance.now(); setupTouch(); }, { passive: true });
addEventListener('touchend', () => { lastTouchT = performance.now(); }, { passive: true });

// Unified input for this frame
function readInput() {
  pollPad();
  const k = keys;
  let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
  let my = (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0);
  mx += padState.lx + touch.mx; my += padState.ly + touch.my;
  const sens = S.settings.sens, inv = S.settings.invert ? -1 : 1;
  const zoom = P.scoped ? 0.3 : 1;
  const lx = (look.x * 0.0022 * sens + padState.rx * 2.6 * sens * GAME.dt) * zoom;
  const ly = (look.y * 0.0022 * sens + padState.ry * 2.0 * sens * GAME.dt) * inv * zoom;
  look.x = look.y = 0;
  const pressed = new Set(pressedQueue); pressedQueue.clear();
  return {
    mx: clamp(mx, -1, 1), my: clamp(my, -1, 1), lx, ly, pressed,
    sprint: k.ShiftLeft || k.ShiftRight || padState.btn[10],
    scope: mouseScope || padState.btn[6],
    jump: k.Space || padState.btn[0] || touch.up,
    down: k.KeyC || k.ControlLeft || padState.btn[4] || touch.down,
    fire: mouseFire || padState.btn[7] || touch.fire,
    interactHeld: keys.KeyE || keys.KeyF || padState.btn[2] || touch.use,
  };
}

// Button glyphs per device/layout
const GLYPHS = {
  xbox: { jump: 'A', back: 'B', interact: 'X', map: 'View', swap: 'Y', scope: 'LT', fire: 'RT', down: 'LB', confirm: 'A', pause: '☰' },
  ps: { jump: '✕', back: '○', interact: '□', map: 'Create', swap: '△', scope: 'L2', fire: 'R2', down: 'L1', confirm: '✕', pause: 'OPTIONS' },
  switch: { jump: 'B', back: 'B', interact: 'Y', map: '−', swap: 'X', scope: 'ZL', fire: 'ZR', down: 'L', confirm: 'A', pause: '+' },
  kbm: { jump: 'Space', back: 'Esc', interact: 'E', map: 'M', swap: 'Q / Wheel', scope: 'Right-click', fire: 'Click', down: 'C', confirm: 'Space', pause: 'Esc' },
  touch: { jump: 'JUMP', back: '✕', interact: 'USE', map: 'MAP', swap: '⇄', scope: '🔭', fire: 'FIRE', down: '▼', confirm: 'tap', pause: '☰' },
};
const glyph = a => `<kbd>${(lastDevice === 'pad' ? GLYPHS[S.settings.layout] : GLYPHS[lastDevice])[a]}</kbd>`;

// ---------- UI helpers: toasts, floating text, modals with controller nav ----------
function toast(html, ms = 3200) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html; $('toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), ms); setTimeout(() => el.remove(), ms + 400);
}
const floaters = [];
function floatText(text, pos, color = '#ffeb3b') {
  const el = document.createElement('div'); el.className = 'floater'; el.textContent = text; el.style.color = color; $('floaters').appendChild(el);
  floaters.push({ el, pos: pos.clone(), t: 0 });
}
const UI = {
  stack: [],
  top() { return this.stack[this.stack.length - 1]; },
  open(html, opts = {}) {
    const el = document.createElement('div'); el.className = 'modal ' + (opts.cls || '');
    el.innerHTML = `<div class="panel">${html}</div>`; $('modals').appendChild(el);
    const m = { el, onBack: opts.onBack, focus: 0, onKey: opts.onKey };
    this.stack.push(m); if (locked) document.exitPointerLock();
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) sfx.ui(); });
    setTimeout(() => this.refocus(m), 0);
    return m;
  },
  view(render, opts) { const m = this.open(render(), opts); m.refresh = () => { const p = m.el.querySelector('.panel'); const st = p.scrollTop; p.innerHTML = render(); p.scrollTop = st; setTimeout(() => this.refocus(m), 0); }; return m; },
  close(m) { m = m || this.top(); if (!m) return; m.el.remove(); this.stack = this.stack.filter(x => x !== m); },
  closeAll() { while (this.stack.length) this.close(); },
  buttons(m) { return [...m.el.querySelectorAll('button:not([disabled]),input')].filter(b => b.offsetParent !== null); },
  refocus(m) { const bs = this.buttons(m); bs.forEach(b => b.classList.remove('focus')); if (!bs.length) return; m.focus = clamp(m.focus, 0, bs.length - 1); if (lastDevice === 'pad') { bs[m.focus].classList.add('focus'); bs[m.focus].scrollIntoView({ block: 'nearest' }); } },
  handle(inp) {
    const m = this.top(); if (!m) return;
    if (m.onKey && m.onKey(inp)) return;
    const bs = this.buttons(m);
    if (inp.pressed.has('navUp')) { m.focus = (m.focus - 1 + bs.length) % bs.length; lastDevice === 'kbm' && (lastDevice = 'pad'); this.refocus(m); sfx.ui(); }
    if (inp.pressed.has('navDown')) { m.focus = (m.focus + 1) % bs.length; lastDevice === 'kbm' && (lastDevice = 'pad'); this.refocus(m); sfx.ui(); }
    if (inp.pressed.has('confirm') && lastDevice === 'pad' && bs[m.focus]) bs[m.focus].click();
    if (inp.pressed.has('back') || inp.pressed.has('pause')) { if (m.onBack !== false) { (m.onBack || (() => this.close(m)))(); } }
  },
};
function btn(label, fn, attrs = '') { const id = 'b' + Math.random().toString(36).slice(2, 9); setTimeout(() => { const e = document.getElementById(id); if (e) e.onclick = fn; }, 0); return `<button id="${id}" ${attrs}>${label}</button>`; }

// ---------- Text sprites (town signs, quest markers) ----------
function textSprite(text, color = '#fff', bg = 'rgba(0,0,0,.55)', scale = 1) {
  const cv = document.createElement('canvas'); const cx = cv.getContext('2d'); cx.font = 'bold 48px sans-serif';
  const w = Math.ceil(cx.measureText(text).width) + 40; cv.width = w; cv.height = 72;
  cx.font = 'bold 48px sans-serif'; cx.fillStyle = bg; cx.beginPath(); cx.roundRect ? cx.roundRect(0, 0, w, 72, 18) : cx.rect(0, 0, w, 72); cx.fill();
  cx.fillStyle = color; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, w / 2, 38);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
  sp.scale.set(w / 72 * scale, scale, 1); sp.renderOrder = 10; return sp;
}

// ---------- Game state ----------
const GAME = { started: false, t: 0, dt: 0, dead: false, paused: false };
const P = { pos: new THREE.Vector3(), vy: 0, yaw: 0, pitch: 0, onGround: true, hp: 100, mode: 'foot', hurtT: 10, fireT: 0, bob: 0 };
const U = { obj: null, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, camYaw: 0, camPitch: 0.35, landing: false, open: false, pilot: null };
let W = null; // current world
let service = null;

// ---------- World building ----------
function makeHeightFn(p, seed, flats) {
  const r = mulberry32(seed); const o = [r() * 100, r() * 100, r() * 100, r() * 100];
  const f = p.freq, A = p.hill;
  const base = (x, z) => (Math.sin(x * f + o[0]) * Math.cos(z * f * 1.3 + o[1]) + 0.5 * Math.sin(x * f * 2.7 + o[2] + z * f * 1.9) + 0.22 * Math.cos(z * f * 5.1 + o[3] - x * f * 3.3)) * A;
  const H = (x, z) => {
    let h = base(x, z);
    for (const t of flats) { const d = Math.hypot(x - t.x, z - t.z); if (d < t.r * 1.9) h = lerp(h, t.h, smooth(t.r * 1.9, t.r, d)); }
    const e = Math.max(Math.abs(x), Math.abs(z)); if (e > WORLD - 50) h += (e - (WORLD - 50)) * 1.2;
    return h;
  };
  for (const t of flats) t.h = Math.max(base(t.x, t.z), -A * 0.3);
  return H;
}

function disposeWorld() {
  if (!W) return;
  scene.remove(W.group);
  W.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); });
  W = null;
}

function buildWorld(index) {
  disposeWorld();
  const p = index === 'home' ? HOME : PLANETS[index];
  const seed = 1337 + (index === 'home' ? 99 : index) * 7919;
  const rnd = mulberry32(seed);
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(p.sky); scene.fog = new THREE.Fog(p.fog, 60, 520);
  hemi.color.set(0xffffff); hemi.groundColor.set(p.ground[0]);

  const flats = p.towns.map(t => ({ x: t.pos[0], z: t.pos[1], r: 50 }));
  const dspots = pickDungeonSpots(p, rnd); for (const d of dspots) flats.push({ x: d.x, z: d.z, r: 12 });
  if (p.home) flats.push({ x: 0, z: -40, r: 60 }, { x: 0, z: 30, r: 30 });
  const Ha = makeHeightFn(p, seed, flats);
  // Sample the terrain on the same grid the mesh uses and interpolate exactly like the triangles do,
  // so feet/camera can never end up under the visible ground (camera-clipping fix).
  const SEG = 140, SIZE = WORLD * 2 + 200, STEP_ = SIZE / SEG, HALF = SIZE / 2;
  const grid = new Float32Array((SEG + 1) * (SEG + 1));
  for (let iz = 0; iz <= SEG; iz++) for (let ix = 0; ix <= SEG; ix++) grid[iz * (SEG + 1) + ix] = Ha(-HALF + ix * STEP_, -HALF + iz * STEP_);
  const H = (x, z) => {
    const fx = clamp((x + HALF) / STEP_, 0, SEG - 1e-4), fz = clamp((z + HALF) / STEP_, 0, SEG - 1e-4);
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, R = SEG + 1;
    const ha = grid[iz * R + ix], hb = grid[(iz + 1) * R + ix], hc = grid[(iz + 1) * R + ix + 1], hd = grid[iz * R + ix + 1];
    return u + v <= 1 ? ha + (hd - ha) * u + (hb - ha) * v : hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
  };
  W = { p, index, group, H, rnd, homes: [], burrows: [], services: [], muncher: null, muncherT: MUNCHER.rollEvery, animals: [], plants: [], npcs: [], houses: [], drops: [], customers: [], towns: [], beams: [], waterY: -p.hill * 0.85 };

  // terrain
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color(), pal = p.ground.map(x => new THREE.Color(x));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = H(x, z); pos.setY(i, h);
    let t = clamp((h + p.hill) / (p.hill * 2.2), 0, 0.999) * (pal.length - 1); const k = Math.floor(t);
    c.copy(pal[k]).lerp(pal[k + 1], t - k); const n = (Math.sin(x * 0.7) * Math.cos(z * 0.6)) * 0.04; c.offsetHSL(0, 0, n);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  group.add(terrain);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2 + 200, WORLD * 2 + 200), new THREE.MeshLambertMaterial({ color: p.water, transparent: true, opacity: 0.7 }));
  water.rotation.x = -Math.PI / 2; water.position.y = W.waterY; group.add(water);

  // decorative rocks / crystals
  for (let i = 0; i < 120; i++) {
    const x = (rnd() - 0.5) * WORLD * 1.9, z = (rnd() - 0.5) * WORLD * 1.9;
    if (nearTown(x, z, 55)) continue;
    const r = mesh(rnd() < 0.5 ? G.box(1, 1, 1) : G.cone(0.7, 2, 5), pal[0].clone().offsetHSL(0, 0, -0.1).getHex());
    const s = 0.8 + rnd() * 2.5; r.scale.setScalar(s); r.rotation.set(rnd(), rnd() * 6, rnd()); r.position.set(x, H(x, z) + s * 0.3, z); group.add(r);
  }
  // planets in the sky
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(G.sph(30 + i * 15, 16), new THREE.MeshBasicMaterial({ color: [0xffffff, 0xffe082, 0xf48fb1][i], fog: false }));
    m.position.set(Math.cos(i * 2.1 + seed) * 900, 260 + i * 90, Math.sin(i * 2.1 + seed) * 900); group.add(m);
  }

  // towns
  for (const t of p.towns) {
    const tx = t.pos[0], tz = t.pos[1], ty = H(tx, tz);
    const town = { def: t, x: tx, z: tz, y: ty, state: townState(p.id, t.id) };
    W.towns.push(town);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.3, r = 22 + rnd() * 12;
      const hx = tx + Math.cos(a) * r, hz = tz + Math.sin(a) * r;
      if (Math.abs(a - Math.PI / 2) < 0.4) continue; // leave a road toward the landing pad
      if (SERVICE_ANGLES.some(sa => Math.abs(a - sa) < 0.55)) continue; // room for the shop + medic
      const h = buildHouse(p.race, rnd); h.position.set(hx, H(hx, hz), hz); h.rotation.y = -a - Math.PI / 2; group.add(h);
      W.houses.push(h.userData.box ? { x: hx, z: hz, box: h.userData.box, rot: h.rotation.y } : { x: hx, z: hz, r: h.userData.radius });
      registerHome(h, town, i, p.race, rnd);
    }
    addTownServices(town, rnd);
    const plaza = mesh(G.cyl(9, 9, 0.3, 20), 0xffffff, { transparent: true, opacity: 0.35 }); plaza.position.set(tx, ty + 0.1, tz); group.add(plaza);
    const pad = mesh(G.cyl(7, 7, 0.25, 20), 0xffeb3b, { transparent: true, opacity: 0.4 }); pad.position.set(tx, ty + 0.1, tz + 40); group.add(pad);
    const sign = textSprite(t.name, '#fff', 'rgba(0,0,0,.5)', 5); sign.position.set(tx, ty + 26, tz); group.add(sign); town.sign = sign;
    // greeter
    const greeter = spawnNPC(p.race, tx, tz + 6, { kind: 'greeter', name: t.greeter, town, face: Math.PI });
    town.greeter = greeter;
    const qa = rnd() * Math.PI * 2;
    town.questNpc = spawnNPC(p.race, tx + Math.cos(qa) * 14, tz + Math.sin(qa) * 14, { kind: 'quest', name: t.quest.giver, town });
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, r = 8 + rnd() * 20; spawnNPC(p.race, tx + Math.cos(a) * r, tz + Math.sin(a) * r, { kind: 'local', name: pick(LOCAL_NAMES[p.race], rnd), town, wander: true }); }
  }

  // plants & animals
  for (const pid of p.plants) for (let i = 0; i < 40; i++) {
    const x = (rnd() - 0.5) * WORLD * 1.8, z = (rnd() - 0.5) * WORLD * 1.8;
    if (nearTown(x, z, 45) || H(x, z) < W.waterY - 1) continue;
    const def = PLANTS[pid]; const o = buildPlant(def); o.position.set(x, H(x, z), z); o.rotation.y = rnd() * 6; group.add(o);
    W.plants.push({ def, obj: o, pos: o.position, regrow: 0 });
  }
  W.burrows = []; W.homes = W.homes || [];
  for (const aid of p.animals) { const def = ANIMALS[aid]; const n = def.hostile ? 14 : def.behavior === 'burrower' ? 10 : def.behavior === 'flyer' ? 16 : 22; for (let i = 0; i < n; i++) spawnAnimal(def); }

  // home planet: squid chef + judgemental chefs
  if (p.home) {
    const sq = buildSquid(); sq.position.set(0, H(0, -40), -40); group.add(sq); W.squid = sq;
    W.npcs.push({ kind: 'squid', name: 'The Great Squid Chef', obj: sq, pos: new THREE.Vector3(0, H(0, -40), -30), r: 14 });
    for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.1 - i * 0.12 * Math.PI; spawnNPC('shefusian', Math.cos(a) * 22, -40 + Math.sin(a) * 22 + 15, { kind: 'local', name: pick(['Chef Glorp', 'Sous Zib', 'Maître Vlax', 'Head Chef Nub', 'Chef Quorm']), face: Math.PI, home: true }); }
  }

  // UFO
  U.obj = buildUFO(COSMETICS.find(c => c.id === S.equip.ufo).color); group.add(U.obj);
  K.held = null; for (const k in K.slots) K.slots[k] = K.slots[k].map(() => null);
  setupSeats(); // cockpit starts empty — you appear in a seat when you climb in
  applyUfoUpgrades();
  const start = p.home ? { x: 0, z: 30 } : { x: p.towns[0].pos[0], z: p.towns[0].pos[1] + 40 };
  placeUFO(start.x, start.z, Math.PI);
  P.mode = 'foot'; U.open = false; service = null;
  respawnAtUFO();
  placeOverworldExtras(rnd, dspots);
  buildMapImage();
}
function nearTown(x, z, r) { return W && W.p.towns.some(t => Math.hypot(x - t.pos[0], z - t.pos[1]) < r); }

function spawnNPC(race, x, z, o) {
  const tints = RACE_TINTS[race];
  const model = buildRace(race, race === 'shefusian' ? { skin: pick(tints), eyes: pick(EYE_STYLES), antennae: Math.floor(Math.random() * 3) } : { color: pick(tints) });
  if (o.kind === 'greeter') putHat(model, race === 'robonian' ? 'hat_antenna' : 'hat_chef');
  if (o.home) putHat(model, 'hat_chef');
  model.position.set(x, W.H(x, z), z); model.rotation.y = o.face ?? Math.random() * 6; W.group.add(model);
  const npc = Object.assign({ obj: model, pos: model.position, home: new THREE.Vector3(x, 0, z), target: null, t: Math.random() * 5, moving: false }, o);
  if (o.kind === 'greeter' || o.kind === 'quest') { const m = textSprite('!', '#ffeb3b', 'rgba(0,0,0,.4)', 1.4); m.position.y = 3.6; model.add(m); npc.marker = m; }
  npc.onHit = () => npcOuch(npc); model.traverse(c => c.userData.ent = npc);
  W.npcs.push(npc); return npc;
}

function spawnAnimal(def, nearPlayer = false) {
  let x, z, tries = 0;
  do { x = (Math.random() - 0.5) * WORLD * 1.8; z = (Math.random() - 0.5) * WORLD * 1.8; tries++; }
  while (tries < 30 && (nearTown(x, z, def.hostile ? 80 : 50) || W.H(x, z) < W.waterY - 2 || (nearPlayer && Math.hypot(x - P.pos.x, z - P.pos.z) < 60)));
  const obj = buildAnimal(def); obj.position.set(x, W.H(x, z), z); W.group.add(obj);
  const a = { key: Object.keys(ANIMALS).find(k => ANIMALS[k] === def), def, obj, pos: obj.position, yaw: Math.random() * 6, hp: def.hp, state: 'wander', target: null, t: 0, atkT: 0, fleeT: 0, flash: 0, home: new THREE.Vector3(x, 0, z) };
  a.onHit = (dmg, pt) => {
    a.hp -= dmg; a.flash = 0.15; sfx.hit(); floatText('-' + dmg, pt, '#ff8a80');
    if (!a.def.hostile) { a.state = 'flee'; a.fleeT = 5; } else a.state = 'chase';
    if (a.hp <= 0) killAnimal(a);
  };
  obj.traverse(o => o.userData.ent = a);
  initBehavior(a);
  W.animals.push(a); return a;
}

function ufoGround(x, z) { // highest ground under the saucer's footprint, so the hull never sinks into hills
  let g = W.H(x, z);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (const r of [4.5, 7.6]) g = Math.max(g, W.H(x + Math.cos(a) * r, z + Math.sin(a) * r)); }
  return g;
}
function placeUFO(x, z, yaw) {
  const fit = ufoFit(x, z, yaw);
  U.pos.set(x, fit.y, z); U.yaw = yaw; U.vel.set(0, 0, 0); U.landing = false; U.rampOpen = false; U.obj.userData.ramp.rotation.x = -Math.PI / 2;
  U.obj.position.copy(U.pos); U.obj.rotation.order = 'YXZ'; U.obj.rotation.set(fit.tiltX, yaw, fit.tiltZ); U.obj.userData.legs.visible = true;
}
function ufoWindowPoint(dist = 8) { return new THREE.Vector3(U.pos.x + Math.sin(U.yaw) * dist, 0, U.pos.z + Math.cos(U.yaw) * dist); }
function respawnAtUFO() {
  const w = ufoWindowPoint(11); P.pos.set(w.x, W.H(w.x, w.z), w.z); P.vy = 0; P.yaw = U.yaw; P.pitch = -0.1; P.hp = maxHP(); P.mode = 'foot'; P.heat = 0; P.overheat = false;
}

// ---------- Player update (first person on foot) ----------
const tmpV = new THREE.Vector3();
function updateFoot(inp, dt) {
  P.yaw -= inp.lx; P.pitch = clamp(P.pitch - inp.ly, -1.5, 1.5);
  const bt = tier('boots');
  let speed = inp.sprint ? 11 + bt * 2 : 7 + bt * 1.2;
  const y = P.pos.y; if (P.swimming) speed *= 0.55;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let vx = (fx * -inp.my + rx * inp.mx) * speed, vz = (fz * -inp.my + rz * inp.mx) * speed;
  P.pos.x += vx * dt; P.pos.z += vz * dt;
  let g;
  if (D) { dungeonCollide(P.pos, 0.55); g = 0; }
  else {
    P.pos.x = clamp(P.pos.x, -WORLD + 5, WORLD - 5); P.pos.z = clamp(P.pos.z, -WORLD + 5, WORLD - 5);
    // collisions: houses + parked UFO + dungeon entrances
    for (const h of W.houses) h.box ? pushOutBox(h.x, h.z, h.box.hw, h.box.hd, h.rot, 0.5) : pushOut(h.x, h.z, h.r + 0.3);
    if (W.squid) pushOut(0, -40, 12);
    for (const d of W.dungeons) pushOutBox(d.x, d.z, 5.5, 4.2, d.theta, 0.5);
    for (const b of W.blockers || []) if (!b.cleared) pushOut(b.pos.x, b.pos.z, b.r);
    const uf = ufoFootprint(P.pos);
    P.inUFO = !!(uf && uf.inside);
    g = uf ? uf.ground : W.H(P.pos.x, P.pos.z);
  }
  // swimming: deep water lets you float; jump swims up, the down button dives
  const surf = W.waterY;
  P.swimming = !D && !P.inUFO && g < surf - 1.2 && P.pos.y < surf - 0.3;
  if (P.swimming) {
    tip('swim', `You're swimming! ${glyph('jump')} swims up, ${glyph('down')} dives down.`);
    const want = (inp.jump ? 5 : 0) - (inp.down ? 5 : 0) + (inp.jump || inp.down ? 0 : 0.4);
    P.vy = lerp(P.vy, want, 1 - Math.exp(-dt * 4)); P.pos.y += P.vy * dt;
    const top = surf - 1.35; if (P.pos.y > top) { P.pos.y = top; if (P.vy > 0 && !inp.jump) P.vy = 0; }
    if (P.pos.y < g) { P.pos.y = g; P.vy = Math.max(0, P.vy); }
    P.onGround = false;
    // climbing out: jump at the surface next to a shallow edge
    if (inp.pressed.has('jump') && P.pos.y >= top - 0.05) P.vy = 7;
  } else {
    if (inp.pressed.has('jump') && P.onGround) { P.vy = 9 + bt * 1.8; P.onGround = false; }
    P.vy -= 26 * dt; P.pos.y += P.vy * dt;
    if (P.pos.y <= g) { P.pos.y = g; P.vy = 0; P.onGround = true; }
  }

  const moving = Math.abs(vx) + Math.abs(vz) > 0.5 && P.onGround;
  if (moving) P.bob += dt * speed * 1.4;
  camera.position.set(P.pos.x, P.pos.y + 1.7 + (moving ? Math.sin(P.bob) * 0.06 : 0), P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
  if (P.hurtT < 0.25) { camera.position.x += (Math.random() - 0.5) * 0.15; camera.position.y += (Math.random() - 0.5) * 0.15; }
  gunRig.position.x = 0.28; gunRig.position.y = -0.25 + (moving ? Math.abs(Math.sin(P.bob)) * 0.03 : 0);
  gunRig.position.z = -0.7 + Math.max(0, 0.08 - P.fireT * 0.4) + (P.swapT || 0) * 0.6;
  updateWeapons(inp, dt); // revision 3: two-slot loadout (weapons.js)
  // no regen — heal at a town medic
  P.hurtT += dt;
  if (P.hp < maxHP() * 0.35) tip('medic', 'Health is low and it doesn\'t come back on its own — visit the <b>medic ✚</b> in any town to heal for free.');
}
function pushOutBox(cx, cz, hw, hd, rot, r) { // oriented box vs player circle
  const c = Math.cos(rot), s = Math.sin(rot), dx = P.pos.x - cx, dz = P.pos.z - cz;
  let lx = dx * c - dz * s, lz = dx * s + dz * c;
  const qx = clamp(lx, -hw, hw), qz = clamp(lz, -hd, hd); let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez);
  if (d >= r) return;
  if (d > 1e-4) { lx = qx + ex / d * r; lz = qz + ez / d * r; }
  else { const px = hw - Math.abs(lx), pz = hd - Math.abs(lz); if (px < pz) lx = Math.sign(lx || 1) * (hw + r); else lz = Math.sign(lz || 1) * (hd + r); }
  P.pos.x = cx + lx * c + lz * s; P.pos.z = cz - lx * s + lz * c;
}
function pushOut(x, z, r) { const dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz); if (d < r && d > 0.001) { P.pos.x = x + dx / d * r; P.pos.z = z + dz / d * r; } }

const ray = new THREE.Raycaster();
function shoot() {
  sfx.shoot();
  const range = GUN_RANGE[tier('gun')];
  ray.setFromCamera({ x: 0, y: 0 }, camera); ray.far = range;
  const hits = ray.intersectObjects(shootables(), true);
  const from = new THREE.Vector3(); gunRig.localToWorld(from.set(0, 0, -0.55));
  let to = ray.ray.at(range, new THREE.Vector3());
  if (hits.length) {
    to = hits[0].point; const ent = hits[0].object.userData.ent;
    if (ent && ent.onHit) ent.onHit(GUN_DMG[tier('gun')], to);
  }
  const col = GUN_COLORS[tier('gun')];
  const g = new THREE.BufferGeometry().setFromPoints([from, to]);
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col })); W.group.add(l); W.beams.push({ l, t: 0.09 });
}
function killAnimal(a) {
  a.dead = true; deathBurst(a.obj, W.group); W.group.remove(a.obj); recordKill(a.key);
  if (a.hole) { a.hole.animal = null; a.hole.bait = false; a.hole.obj.userData.bait.visible = false; }
  const d = buildDrop(a.def.drop); d.position.set(a.pos.x, W.H(a.pos.x, a.pos.z) + 0.6, a.pos.z); W.group.add(d);
  W.drops.push({ obj: d, item: a.def.drop });
  for (const t of W.towns) { const q = t.def.quest; if (t.state.quest === 1 && q.type === 'hunt' && ANIMALS[q.target] === a.def) { t.state.qprog++; toast(`🎯 ${q.giver}'s quest: ${t.state.qprog}/${q.count} ${a.def.name}s`); } }
  setTimeout(() => { if (W && W.animals.includes(a) && !D) { W.animals.splice(W.animals.indexOf(a), 1); spawnAnimal(a.def, true); } }, 25000);
}
function buildDrop(item) {
  const g = new THREE.Group();
  const m = mesh(G.box(0.6, 0.4, 0.6), ITEMS[item].color, { emissive: 0x222222 }); g.add(m);
  const bone = mesh(G.cyl(0.07, 0.07, 1), 0xffffff); bone.rotation.z = Math.PI / 2; g.add(bone);
  return g;
}
function addItem(id, n = 1) { S.inv[id] = (S.inv[id] || 0) + n; }

function hurtPlayer(dmg, src) {
  if (GAME.dead || P.mode !== 'foot' || !(dmg > 0)) return;
  P.hp -= dmg; P.hurtT = 0; sfx.hurt();
  $('vignette').classList.remove('hit'); void $('vignette').offsetWidth; $('vignette').classList.add('hit');
  if (P.hp <= 0) die(src);
}
function die(src) {
  GAME.dead = true;
  const lost = Math.floor(S.money * 0.1); S.money -= lost; S.inv = {};
  const inDungeon = !!D;
  if (locked) document.exitPointerLock();
  $('death').innerHTML = `<h1>${inDungeon ? 'DUNGEON DEFEAT' : 'YOU GOT CHOMPED'}</h1><p>${src === 'spike trap' ? 'A spike trap' : src === 'your own bomb' ? 'Your own bomb' : 'A ' + src} got the better of you.${inDungeon ? ' The dungeon resets.' : ''}</p><p>You dropped all your ingredients and $${lost} fell out of your pockets.</p><p class="dim">Respawning at your UFO…</p>`;
  $('death').classList.add('show');
  setTimeout(() => { $('death').classList.remove('show'); GAME.dead = false; if (D) exitDungeon(true); respawnAtUFO(); save(); }, 3200);
}

// ---------- UFO piloting (third person) ----------
function updateUFO(inp, dt) {
  U.camYaw -= inp.lx; U.camPitch = clamp(U.camPitch + inp.ly, -0.2, 1.3);
  const g = ufoGround(U.pos.x, U.pos.z);
  if (U.landing) {
    const fit = U.fit || (U.fit = ufoFit(U.pos.x, U.pos.z, U.yaw)); // settle tilted onto the slope
    const k = 1 - Math.exp(-dt * 4);
    U.pos.y = lerp(U.pos.y, fit.y, k); U.vel.set(0, 0, 0);
    U.obj.rotation.x = lerp(U.obj.rotation.x, fit.tiltX, k); U.obj.rotation.z = lerp(U.obj.rotation.z, fit.tiltZ, k);
    U.obj.userData.beam.visible = true;
    if (U.pos.y - fit.y < 0.08) { U.landing = false; U.fit = null; U.obj.userData.legs.visible = true; U.obj.userData.beam.visible = false; U.pos.y = fit.y; U.obj.rotation.x = fit.tiltX; U.obj.rotation.z = fit.tiltZ; exitUFO(); }
  } else {
    const sp = 40 * (1 + tier('thrust') * 0.25) * (inp.sprint ? 1.6 : 1);
    const fx = -Math.sin(U.camYaw), fz = -Math.cos(U.camYaw), rx = Math.cos(U.camYaw), rz = -Math.sin(U.camYaw);
    const tx = (fx * -inp.my + rx * inp.mx) * sp, tz = (fz * -inp.my + rz * inp.mx) * sp;
    const ty = ((inp.jump ? 1 : 0) - (inp.down ? 1 : 0)) * 18;
    U.vel.x = lerp(U.vel.x, tx, 1 - Math.exp(-dt * 2.5)); U.vel.z = lerp(U.vel.z, tz, 1 - Math.exp(-dt * 2.5)); U.vel.y = lerp(U.vel.y, ty, 1 - Math.exp(-dt * 4));
    U.pos.addScaledVector(U.vel, dt);
    U.pos.x = clamp(U.pos.x, -WORLD + 10, WORLD - 10); U.pos.z = clamp(U.pos.z, -WORLD + 10, WORLD - 10);
    U.pos.y = clamp(U.pos.y, g + 4, 160);
    const hs = Math.hypot(U.vel.x, U.vel.z);
    if (hs > 3) { const want = Math.atan2(U.vel.x, U.vel.z); let d = want - U.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); U.yaw += d * (1 - Math.exp(-dt * 3)); }
    U.obj.rotation.z = lerp(U.obj.rotation.z, clamp(-inp.mx * 0.25, -0.3, 0.3), dt * 3);
    U.obj.rotation.x = lerp(U.obj.rotation.x, clamp(-inp.my * 0.15, -0.2, 0.2), dt * 3);
    if (inp.pressed.has('interact')) {
      if (U.pos.y - g < 40) { U.landing = true; U.fit = null; U.obj.rotation.order = 'YXZ'; }
      else toast('Too high to land — descend first (' + glyph('down') + ')');
    }
  }
  U.obj.position.copy(U.pos); U.obj.rotation.y = U.yaw;
  if (!U.landing) U.obj.position.y += Math.sin(GAME.t * 2) * 0.25;
  const cp = U.camPitch, d = 27;
  camera.position.set(U.pos.x + Math.sin(U.camYaw) * Math.cos(cp) * d, U.pos.y + Math.sin(cp) * d + 3, U.pos.z + Math.cos(U.camYaw) * Math.cos(cp) * d);
  const cg = W.H(camera.position.x, camera.position.z) + 2; if (camera.position.y < cg) camera.position.y = cg;
  camera.lookAt(U.pos.x, U.pos.y + 2, U.pos.z);
}
function enterUFO() {
  if (U.open) { toast('Close the shop before flying off!'); return; }
  UI.closeAll();
  const seat = boardUFO(Object.assign({}, S.profile, { hat: S.equip.hat, local: true }));
  if (seat < 0) return toast('The UFO is full (4 seats)!');
  if (seat !== 0) { toast(`You're riding in seat ${seat + 1} — the pilot is in control.`); }
  P.mode = 'pilot'; gunRig.visible = false; U.obj.userData.legs.visible = false;
  U.camYaw = U.yaw + Math.PI; U.camPitch = 0.35; U.pos.y += 3;
  tip('fly', `Flying! Move to steer · ${glyph('jump')} up · ${glyph('down')} down · ${glyph('interact')} land`);
  requestLock();
}
function exitUFO() { // you climb down the ladder into the kitchen
  const ls = localSeat(); if (ls >= 0) leaveSeat(ls); P.mode = 'foot';
  placePlayerInUFO(0, -1.4);
  tip('landed', `Landed! You're in your kitchen. Use the door control by the ramp (or ${glyph('interact')} near it) to lower the ramp and head out.`);
}
function requestLock() { if (!lockFailed && lastDevice === 'kbm') { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => lockFailed = true); } catch (e) { } } }

// ---------- AI ----------
function updateAnimals(dt) {
  for (const a of W.animals) {
    if (a.dead) continue;
    const d = Math.hypot(P.pos.x - a.pos.x, P.pos.z - a.pos.z);
    if (d > 260) continue; // sleep far away
    a.t -= dt; a.atkT -= dt; a.fleeT -= dt;
    if (a.def.behavior && updateBehavior(a, dt, d)) continue; // revision 4: lurkers, burrowers, flyers, mimics
    let speed = 0, tx = 0, tz = 0;
    const playerInTown = nearTown(P.pos.x, P.pos.z, 45);
    if (a.def.hostile && P.mode === 'foot' && !GAME.dead && !playerInTown && (d < 30 || a.state === 'chase') && d < 60) {
      a.state = 'chase'; tx = P.pos.x; tz = P.pos.z; speed = a.def.speed;
      if (d < 1.6 + a.def.size && a.atkT <= 0) { a.atkT = 1.1; hurtPlayer(a.def.dmg, a.def.name); }
      if (d < 1.2 + a.def.size) speed = 0;
    } else if (a.state === 'flee' && a.fleeT > 0) {
      tx = a.pos.x + (a.pos.x - P.pos.x); tz = a.pos.z + (a.pos.z - P.pos.z); speed = a.def.speed * 1.2;
    } else {
      if (a.state !== 'wander') { a.state = 'wander'; a.target = null; }
      if (!a.target || a.t <= 0) { a.target = new THREE.Vector3(a.home.x + (Math.random() - 0.5) * 50, 0, a.home.z + (Math.random() - 0.5) * 50); a.t = 3 + Math.random() * 5; }
      tx = a.target.x; tz = a.target.z; speed = Math.hypot(tx - a.pos.x, tz - a.pos.z) > 2 ? a.def.speed * 0.35 : 0;
    }
    if (speed > 0) {
      const want = Math.atan2(tx - a.pos.x, tz - a.pos.z); let dd = want - a.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); a.yaw += dd * Math.min(1, dt * 6);
      const nx = a.pos.x + Math.sin(a.yaw) * speed * dt, nz = a.pos.z + Math.cos(a.yaw) * speed * dt;
      if (!nearTown(nx, nz, 42) || !a.def.hostile) { a.pos.x = clamp(nx, -WORLD + 10, WORLD - 10); a.pos.z = clamp(nz, -WORLD + 10, WORLD - 10); }
    }
    a.pos.y = W.H(a.pos.x, a.pos.z) + (a.def.hop && speed > 0 ? Math.abs(Math.sin(GAME.t * 8 + a.home.x)) * 0.8 : 0);
    a.obj.rotation.y = a.yaw;
    animateModel(a.obj, GAME.t + a.home.x, speed > 0);
    a.flash -= dt; a.obj.userData.body.material = a.flash > 0 ? mat(0xffffff, { emissive: 0xffffff }) : mat(a.def.color);
  }
}
function updateNPCs(dt) {
  for (const n of W.npcs) {
    if (n.kind === 'squid') continue;
    const dp = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z);
    if (dp > 200 && n.kind !== 'customer') continue;
    let moving = false;
    if (n.wander && dp > 3.5) {
      n.t -= dt;
      if (!n.target || n.t <= 0) { const a = Math.random() * 6.28, r = 6 + Math.random() * 20; n.target = new THREE.Vector3(n.town.x + Math.cos(a) * r, 0, n.town.z + Math.sin(a) * r); n.t = 4 + Math.random() * 6; }
      moving = walkTo(n, n.target, 2.2, dt);
    } else if (n.walkTarget) {
      moving = walkTo(n, n.walkTarget, n.speed || 4, dt);
      if (!moving && n.onArrive) { const f = n.onArrive; n.onArrive = null; f(n); }
    }
    if (!moving && dp < 6 && n.kind !== 'customer') n.obj.rotation.y = Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z);
    if (n.hop > 0) n.hop = Math.max(0, n.hop - dt * 1.6);
    n.pos.y = W.H(n.pos.x, n.pos.z) + (n.obj.userData.bobY || 0) + (n.hop > 0 ? Math.sin(n.hop / 0.35 * Math.PI) * 0.6 : 0);
    animateModel(n.obj, GAME.t + n.home.x, moving);
    if (n.marker) {
      const ts = n.town.state;
      const show = n.kind === 'greeter' ? !ts.met || (ts.critic && !ts.complete) : (ts.met && ts.quest !== 2);
      n.marker.visible = show; n.marker.position.y = 3.6 + Math.sin(GAME.t * 3) * 0.15;
    }
  }
}
function walkTo(n, t, speed, dt) {
  const dx = t.x - n.pos.x, dz = t.z - n.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.6) return false;
  const want = Math.atan2(dx, dz); let dd = want - n.obj.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); n.obj.rotation.y += dd * Math.min(1, dt * 6);
  const s = Math.min(d, speed * dt); n.pos.x += dx / d * s; n.pos.z += dz / d * s; return true;
}

// ---------- Interaction ----------
let currentInteract = null;
function findInteract() {
  if (P.mode !== 'foot' || GAME.dead) return null;
  if (D) return D.kind === 'interior' ? findInteriorInteract() : findDungeonInteract();
  if (P.inUFO) return findKitchenInteract();
  let best = null, bd = 1e9;
  const fwd = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  const consider = (pos, range, obj, bias = 0) => {
    const dx = pos.x - P.pos.x, dz = pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > range) return; const dot = d < 1.5 ? 1 : (dx * fwd.x + dz * fwd.z) / d; if (dot < 0.45) return;
    const score = d - dot * 2 - bias; if (score < bd) { bd = score; best = obj; }
  };
  for (const n of W.npcs) if (n.kind !== 'customer' && n.kind !== 'medic') consider(n.pos, n.r || 4, { type: 'npc', n }, n.kind === 'local' ? -1.5 : 0);
  for (const pl of W.plants) if (pl.obj.userData.fruits.some(f => f.visible)) consider(pl.pos, 4.2, { type: 'plant', pl });
  if (!U.landing && !U.rampOpen) consider(U.pos, 10.5, { type: 'ufo' });
  for (const s of W.services) consider(s.door, 4.5, { type: 'service', s }, 1.5);
  for (const c of W.chests) if (!c.opened) consider(c.pos, c.blocker ? 4.5 : 3.2, { type: 'chest', c });
  for (const d of W.dungeons) consider(d.door, 5, { type: 'dungeon-door', d });
  for (const h of W.burrows || []) consider(h.pos, 3.4, { type: 'burrow', h });
  for (const h of W.homes || []) consider(h.door, 2.6, { type: 'home', h }, -0.5);
  return best;
}
function promptFor(it) {
  if (!it) return '';
  if (it.type === 'npc') return `${glyph('interact')} ${it.n.kind === 'squid' ? 'Approach' : 'Talk to'} <b>${it.n.name}</b>`;
  if (it.type === 'plant') return `${glyph('interact')} Pick ${ITEMS[it.pl.def.fruit].name}`;
  if (it.type === 'service') return `${glyph('interact')} ${it.s.kind === 'shop' ? 'Shop at the <b>General Store</b>' : `Talk to <b>${it.s.npc ? it.s.npc.name : 'the medic'}</b> ✚`}`;
  if (it.type === 'chest') return it.c.blocker ? blockedMsg(it.c.blocker) : `${glyph('interact')} Open chest`;
  if (it.type === 'dungeon-door') return it.d.done ? '🏳️ Conquered dungeon' : it.d.blocker ? blockedMsg(it.d.blocker) : `${glyph('interact')} Enter the dungeon`;
  if (it.type === 'dungeon') return D && D.kind === 'interior' ? interiorPrompt(it.it) : `${glyph('interact')} ${it.it.label}`;
  if (it.type === 'burrow') return burrowPrompt(it.h);
  if (it.type === 'home') return `${glyph('interact')} Enter house`;
  if (it.type === 'ufo') return `${glyph('interact')} Lower the ramp${U.open ? ' <span class="open">OPEN</span>' : ''}`;
  if (it.type === 'station' || it.type === 'ladder' || it.type === 'door') return kitchenPrompt(it);
}
function doInteract(it) {
  if (it.type === 'service') return useService(it.s);
  if (it.type === 'chest') return it.c.blocker ? toast(blockedMsg(it.c.blocker), 2200) : openChest(it.c);
  if (it.type === 'dungeon-door') return it.d.blocker ? toast(blockedMsg(it.d.blocker), 2200) : enterDungeon(it.d);
  if (it.type === 'dungeon') return D && D.kind === 'interior' ? interiorInteract(it.it) : dungeonInteract(it.it);
  if (it.type === 'burrow') return placeBait(it.h);
  if (it.type === 'home') return enterHome(it.h);
  if (it.type === 'station' || it.type === 'ladder' || it.type === 'door') return doKitchen(it);
  if (it.type === 'ufo') { setRamp(true); tip('ramp', 'Ramp down! Walk up into your kitchen — the <b>ship computer</b> inside opens the shop, and the <b>ladder</b> takes you to the cockpit.'); return; }
  if (it.type === 'plant') {
    const f = it.pl.obj.userData.fruits.find(f => f.visible); f.visible = false; it.pl.regrow = 45;
    const id = it.pl.def.fruit; addItem(id); sfx.pick(); floatText('+1 ' + ITEMS[id].name, it.pl.pos.clone().add(new THREE.Vector3(0, 3, 0)), '#b9f6ca');
    for (const t of W.towns) { const q = t.def.quest; if (t.state.quest === 1 && q.type === 'gather' && q.target === id && (S.inv[id] || 0) === q.count) toast(`✅ You have enough for ${q.giver}'s request — go turn it in!`); }
  } else if (it.type === 'npc') talkTo(it.n);
}

// ---------- Dialogs ----------
const SMALLTALK = {
  splashiest: ["Blub! Nice saucer.", "Have you tried our pies? Wet. Perfect.", "I'm 90% water and 10% opinions.", "Snapjaws ate my umbrella last week."],
  flingling: ["Mind the corners.", "Everything tastes better pointy.", "A Spikeback charged me once. I charged back. We're friends now.", "You're very... round."],
  robonian: ["BEEP. HELLO.", "My favourite flavour is 'lightning'.", "Do organics really have to 'chew'? Gross.", "Scrapjaws are just robots who skipped school."],
  camflon: ["Have you considered being more square?", "Stack responsibly.", "I once rolled. Never again.", "Cubelings make excellent paperweights."],
  shefusian: ["Hmph. The disgrace returns.", "I hope you finally learned to boil water.", "The Squid is VERY hungry.", "Your soufflé still haunts my dreams. Badly."],
};
function talkTo(n) {
  if (n.kind === 'medic') { const s = W.services.find(x => x.npc === n); if (s) return useService(s); }
  if (n.kind === 'squid') return squidDialog();
  if (n.kind === 'local') return UI.open(`<h2>${n.name}</h2><p class="speech">“${pick(SMALLTALK[n.home ? 'shefusian' : W.p.race])}”</p>${btn('Bye', () => UI.close())}`);
  const t = n.town, ts = t.state, def = t.def;
  if (n.kind === 'greeter') {
    const dish = DISHES[def.dish];
    if (!ts.met) {
      ts.met = true; S.known[def.dish] = true; save();
      toast(`📖 New recipe: <b>${dish.name}</b>`);
    }
    const need = Object.entries(dish.needs).map(([k, v]) => `<li><span class="sw" style="background:${hex(ITEMS[k].color)}"></span>${v}× ${ITEMS[k].name} — ${dish.prep[k].map(s => STEP[s].icon + ' ' + STEP[s].verb).join(' → ')}</li>`).join('');
    let status;
    if (ts.complete) status = `<p class="good">⭐ You've mastered ${def.name}'s cuisine! The critic loved you.</p>`;
    else if (ts.critic) status = `<p class="warn">📰 A food critic is coming the next time you open your shop here! They'll order <b>${dish.name}</b> — serve it ★★★★ or better before their timer runs out.</p>`;
    else status = `<p>Satisfied customers here: <b>${ts.sat || 0}/${ts.need || CRITIC_NEED}</b> — keep us happy and word will reach the critic!</p>`;
    UI.open(`<h2>${n.name} <small>${W.p.raceName} · ${def.name}</small></h2>
      <p class="speech">“${def.pitch}”</p>
      <div class="recipe"><h3>Recipe: ${dish.name}</h3><ul>${need}</ul><p class="dim">Hunt the meat, pick the fruit, then open for business near town (ship computer in your UFO) and cook orders live in your kitchen.</p></div>
      ${status}${btn('Got it!', () => UI.close())}`);
    return;
  }
  if (n.kind === 'quest') {
    const q = def.quest;
    const progress = q.type === 'gather' ? Math.min(S.inv[q.target] || 0, q.count) : ts.qprog;
    const tname = q.type === 'gather' ? ITEMS[q.target].name : ANIMALS[q.target].name;
    const rw = [q.reward.money ? `$${q.reward.money}` : '', q.reward.cosmetic ? `🎩 ${COSMETICS.find(c => c.id === q.reward.cosmetic).name}` : '', q.reward.item ? `${q.reward.item[1]}× ${ITEMS[q.reward.item[0]].name}` : ''].filter(Boolean).join(' + ');
    if (ts.quest === 0) {
      UI.open(`<h2>${q.giver} <small>Side quest</small></h2><p class="speech">“${q.text}”</p><p class="dim">Reward: ${rw}</p>
        ${btn('Accept', () => { ts.quest = 1; ts.qprog = 0; save(); UI.close(); toast(`📜 Quest accepted: ${q.type === 'hunt' ? 'Defeat' : 'Collect'} ${q.count} ${tname}`); })}${btn('Maybe later', () => UI.close())}`);
    } else if (ts.quest === 1) {
      const done = progress >= q.count;
      UI.open(`<h2>${q.giver}</h2><p class="speech">“${done ? 'You did it! Hand it over!' : 'How is it going? I still need ' + (q.count - progress) + ' more ' + tname + '.'}”</p><p>Progress: <b>${progress}/${q.count}</b></p>
        ${done ? btn('Turn in (' + rw + ')', () => {
          if (q.type === 'gather') S.inv[q.target] -= q.count;
          ts.quest = 2; S.money += q.reward.money || 0;
          if (q.reward.cosmetic) S.owned[q.reward.cosmetic] = 1;
          if (q.reward.item) addItem(q.reward.item[0], q.reward.item[1]);
          sfx.coin(); save(); UI.close(); toast(`🎉 Quest complete! Got ${rw}`);
        }) : ''}${btn('OK', () => UI.close())}`);
    } else UI.open(`<h2>${q.giver}</h2><p class="speech">“Thanks again, chef! You're a legend around here.”</p>${btn('Bye', () => UI.close())}`);
  }
}

// ---------- Wardrobe ----------
let preview = null;
function makePreview(container, build) {
  if (!preview) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 0.6); dl.position.set(3, 5, 4); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100); cam.position.set(0, 1.8, 7.5); cam.lookAt(0, 1.4, 0);
    preview = { r, sc, cam, model: null, raf: 0, rotY: 0 };
    attachPreviewControls(r.domElement);
  }
  container.appendChild(preview.r.domElement); preview.r.setSize(container.clientWidth || 240, container.clientHeight || 260); preview.cam.aspect = (container.clientWidth || 240) / (container.clientHeight || 260); preview.cam.updateProjectionMatrix();
  const rebuild = () => { if (preview.model) preview.sc.remove(preview.model); preview.model = build(); preview.sc.add(preview.model); };
  rebuild(); cancelAnimationFrame(preview.raf); preview.rotY = 0;
  let lt = performance.now();
  const loop = t => { if (!document.body.contains(preview.r.domElement)) return; const dt = Math.min(0.05, (t - lt) / 1000); lt = t; preview.rotY += padState.rx * dt * 3.5; preview.model.rotation.y = preview.rotY; animateModel(preview.model, t / 1000, false); preview.r.render(preview.sc, preview.cam); preview.raf = requestAnimationFrame(loop); };
  preview.raf = requestAnimationFrame(loop);
  return rebuild;
}
function playerModel() { const m = buildShefusian(S.profile); putHat(m, S.equip.hat); return decoratePlayer(m); }
function openWardrobe() {
  UI.close();
  const m = UI.open(`<h2>👕 Wardrobe</h2><div class="split"><div><div class="preview" id="wprev"></div><p class="dim hint">Drag to rotate</p></div><div id="wopts"></div></div>`, { onBack: () => { UI.close(); openUFOMenu(); } });
  let rebuild = () => { };
  const fill = () => {
    const hats = COSMETICS.filter(c => c.slot === 'hat' && S.owned[c.id]);
    const ufos = COSMETICS.filter(c => c.slot === 'ufo' && S.owned[c.id]);
    m.el.querySelector('#wopts').innerHTML = `
    <h3>Hats</h3><div class="chips">${hats.map(h => btn(h.name + (S.equip.hat === h.id ? ' ✓' : ''), () => { S.equip.hat = h.id; save(); rebuild(); fill(); })).join('')}</div>
    <h3>UFO paint</h3><div class="chips">${ufos.map(h => btn(`<span class="sw" style="background:${hex(h.color)}"></span>${h.name}${S.equip.ufo === h.id ? ' ✓' : ''}`, () => { S.equip.ufo = h.id; save(); setUfoPaint(h.color); fill(); })).join('')}</div>
    <p class="dim">Rare hats come from side quests and treasure chests. Town General Stores sell more.</p>
    ${btn('✏️ Edit my alien', () => { UI.close(); openCreator(true); })}${btn('Back', () => { UI.close(); openUFOMenu(); })}`;
    setTimeout(() => UI.refocus(m), 0);
  };
  fill();
  setTimeout(() => { rebuild = makePreview(m.el.querySelector('#wprev'), playerModel); }, 0);
}

// ---------- Galaxy map / planet travel ----------
function openGalaxy() {
  UI.close();
  const rows = PLANETS.map((p, i) => {
    const done = planetComplete(i), unl = planetUnlocked(i), here = W.index === i;
    const tdone = p.towns.filter(t => townState(p.id, t.id).complete).length;
    return `<div class="row planet"><span class="orb" style="background:${hex(p.ground[1])}"></span><div><b>${p.name}</b> <small class="dim">home of the ${p.raceName}</small><br><small>${done ? '<span class="good">Mastered</span>' : `${tdone}/${p.towns.length} towns`}</small></div>${here ? '<span class="dim">You are here</span>' : btn(unl ? 'Travel' : '🔒 Locked', () => travel(i), unl ? '' : 'disabled')}</div>`;
  }).join('');
  const homeUnl = allPlanetsDone();
  UI.open(`<h2>🌌 Galaxy Map</h2><p class="dim">Master every town on a planet to unlock the next one.</p>${rows}
    <div class="row planet"><span class="orb" style="background:${hex(HOME.ground[1])}"></span><div><b>${HOME.name}</b> <small class="dim">your home world</small><br><small>${homeUnl ? 'The Great Squid Chef awaits…' : 'Banished until you master all 4 planets'}</small></div>${W.index === 'home' ? '<span class="dim">You are here</span>' : btn(homeUnl ? 'Go home' : '🔒 Locked', () => travel('home'), homeUnl ? '' : 'disabled')}</div>
    ${btn('Back', () => { UI.close(); openUFOMenu(); })}`, { onBack: () => { UI.close(); openUFOMenu(); } });
}
function travel(i) {
  UI.closeAll(); closeShop(false); if (service) service = null;
  $('fade').classList.add('on');
  setTimeout(() => {
    S.planet = i; buildWorld(i); save();
    $('fade').classList.remove('on');
    const p = i === 'home' ? HOME : PLANETS[i];
    tip('planet_' + p.id, i === 'home' ? '🏠 Welcome home… the Great Squid Chef is waiting in the pit.' : `🌍 Welcome to <b>${p.name}</b>, home of the ${p.raceName}! Visit the towns (press ${glyph('map')} for the map).`);
  }, 700);
}

// ---------- Map overlay ----------
let mapImg = null;
function buildMapImage() {
  const N = 200, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'); const img = cx.createImageData(N, N);
  const pal = W.p.ground.map(c => new THREE.Color(c)), wc = new THREE.Color(W.p.water), c = new THREE.Color();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - 0.5) * WORLD * 2, z = (j / N - 0.5) * WORLD * 2, h = W.H(x, z);
    if (h < W.waterY) c.copy(wc); else { const t = clamp((h + W.p.hill) / (W.p.hill * 2.2), 0, 0.999) * (pal.length - 1); const k = Math.floor(t); c.copy(pal[k]).lerp(pal[k + 1], t - k); }
    const o = (j * N + i) * 4; img.data[o] = c.r * 255; img.data[o + 1] = c.g * 255; img.data[o + 2] = c.b * 255; img.data[o + 3] = 255;
  }
  cx.putImageData(img, 0, 0); mapImg = cv;
}
function openMap() {
  const m = UI.open(`<h2>🗺️ ${W.p.name}</h2><canvas id="mapc" width="520" height="520"></canvas><p class="dim">⭐ mastered · 📰 critic due · ❗ new · 🏰 dungeon · 🏳️ conquered · 💰 Money Muncher · 🛸 UFO · ▲ you</p>${btn('Close', () => UI.close())}`, { cls: 'map', onKey: inp => { if (inp.pressed.has('map')) { UI.close(); return true; } } });
  const cv = m.el.querySelector('#mapc'), cx = cv.getContext('2d'), S_ = cv.width;
  const tm = (x, z) => [(x / (WORLD * 2) + 0.5) * S_, (z / (WORLD * 2) + 0.5) * S_];
  cx.imageSmoothingEnabled = true; cx.drawImage(mapImg, 0, 0, S_, S_);
  cx.font = 'bold 15px sans-serif'; cx.textAlign = 'center';
  for (const t of W.towns) {
    const [x, y] = tm(t.x, t.z); const s = t.state;
    cx.fillStyle = 'rgba(0,0,0,.55)'; cx.beginPath(); cx.arc(x, y, 14, 0, 7); cx.fill();
    cx.fillText(s.complete ? '⭐' : s.critic ? '📰' : !s.met ? '❗' : '🏠', x, y + 5);
    cx.fillStyle = '#fff'; cx.fillText(t.def.name, x, y - 20);
    cx.font = '12px sans-serif'; cx.fillText(DISHES[t.def.dish].name, x, y + 30); cx.font = 'bold 15px sans-serif';
  }
  if (W.squid) { const [x, y] = tm(0, -40); cx.fillText('🦑', x, y + 5); }
  for (const d of W.dungeons) { const [x, y] = tm(d.x, d.z); cx.font = '18px sans-serif'; cx.fillText(d.done ? '🏳️' : '🏰', x, y + 6); }
  if (W.muncher) { const [x, y] = tm(W.muncher.pos.x, W.muncher.pos.z); cx.font = '22px sans-serif'; cx.fillText('💰', x, y + 7); }
  cx.font = 'bold 15px sans-serif';
  const [ux, uy] = tm(U.pos.x, U.pos.z); cx.font = '20px sans-serif'; cx.fillText('🛸', ux, uy + 7);
  const pp = P.mode === 'foot' ? P.pos : U.pos; const yaw = P.mode === 'foot' ? P.yaw : U.camYaw; const [px, py] = tm(pp.x, pp.z);
  cx.save(); cx.translate(px, py); cx.rotate(-yaw); cx.fillStyle = '#ff1744'; cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, -10); cx.lineTo(7, 8); cx.lineTo(-7, 8); cx.closePath(); cx.fill(); cx.stroke(); cx.restore();
}

// ---------- Pause / settings ----------
function openPause() {
  if (UI.top()) return;
  let m;
  const set = fn => () => { fn(); save(); m.refresh(); };
  m = UI.view(() => {
    const L = S.settings.layout;
    return `<h2>⏸ Paused</h2><div class="col">
    ${btn('▶ Resume', () => { UI.close(); requestLock(); })}
    ${btn('🛸 Reset UFO to the nearest town pad', resetUFO)}
    <h3>Settings</h3>
    <div class="row"><span>Controller layout</span><div class="chips">${['xbox', 'ps', 'switch'].map(l => btn({ xbox: 'Xbox', ps: 'PlayStation', switch: 'Switch' }[l] + (L === l ? ' ✓' : ''), set(() => S.settings.layout = l))).join('')}</div></div>
    <div class="row"><span>Look sensitivity: <b>${S.settings.sens.toFixed(1)}</b></span><div class="chips">${btn('−', set(() => S.settings.sens = Math.max(0.2, S.settings.sens - 0.2)))}${btn('+', set(() => S.settings.sens = Math.min(3, S.settings.sens + 0.2)))}</div></div>
    <div class="row"><span>Invert look Y</span>${btn(S.settings.invert ? 'On' : 'Off', set(() => S.settings.invert = !S.settings.invert))}</div>
    ${btn('🎮 Controls', showControls)}
    <h3>Prototype tools</h3>
    <div class="chips">${btn('+$500', set(() => { S.money += 500; toast('+$500'); }))}${btn('Fill fridge', () => { for (const k in ITEMS) addItem(k, 3); for (const t of [...PLANETS.flatMap(p => p.towns)]) S.known[t.dish] = true; save(); toast('All ingredients ×3 + all recipes'); })}${btn('Full heal', () => { P.hp = maxHP(); toast('Healed'); })}${btn('Master this planet', () => { if (W.index !== 'home') { W.p.towns.forEach(t => { const s = townState(W.p.id, t.id); s.complete = true; s.met = true; S.known[t.dish] = true; }); save(); toast('Planet mastered'); } })}${btn('Unlock home', () => { PLANETS.forEach(p => p.towns.forEach(t => { const s = townState(p.id, t.id); s.complete = true; s.met = true; S.known[t.dish] = true; })); save(); toast('All planets mastered — Galaxy Map → Go home'); })}${btn('Spawn Money Muncher', () => { if (W.p.home || D) return toast('Not here'); if (W.muncher) { W.group.remove(W.muncher.obj); W.muncher = null; } const mm = spawnMuncher(); const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); mm.pos.set(P.pos.x + f.x * 25, 0, P.pos.z + f.z * 25); UI.close(); requestLock(); })}${btn('Go to nearest dungeon', () => { if (D || !W.dungeons.length) return; const d = W.dungeons.slice().sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; const o = d.door.clone().add(new THREE.Vector3(Math.sin(d.theta) * 3, 0, Math.cos(d.theta) * 3)); P.pos.set(o.x, W.H(o.x, o.z), o.z); P.yaw = d.theta + Math.PI; P.pitch = 0; P.mode = 'foot'; UI.close(); requestLock(); })}${btn(S.testCrew ? 'Remove test crew' : 'Add test crew (4-seat demo)', set(() => { S.testCrew = !S.testCrew; for (let i = 0; i < 4; i++) if (U.seats[i] && !U.seats[i].local) leaveSeat(i); if (S.testCrew) for (let i = 1; i < 4; i++) if (!U.seats[i]) seatPlayer(i, { name: 'Crew', skin: pick(SKIN_COLORS), eyes: pick(EYE_STYLES), antennae: Math.floor(Math.random() * 3), hat: pick(['hat_none', 'hat_chef', 'hat_propeller']) }); }))}</div>
    ${btn('🗑️ New game (erase save)', () => { UI.open(`<h2>Erase save?</h2><p>This deletes your alien and all progress.</p>${btn('Yes, erase', () => { try { Platform.storage.remove(SAVE_KEY); } catch (e) { } S = defaultSave(); UI.closeAll(); if (D) exitDungeon(true); GAME.started = false; disposeWorld(); openCreator(false); })}${btn('Cancel', () => UI.close())}`); })}
  </div>`;
  }, { onBack: () => { UI.close(); requestLock(); } });
}
function showControls() {
  UI.open(`<h2>🎮 Controls</h2><table class="ctl">
    <tr><th></th><th>Keyboard + mouse</th><th>Controller (${S.settings.layout})</th></tr>
    <tr><td>Move</td><td>WASD</td><td>Left stick</td></tr><tr><td>Look</td><td>Mouse</td><td>Right stick</td></tr>
    <tr><td>Jump / UFO up</td><td>Space</td><td>${GLYPHS[S.settings.layout].jump}</td></tr><tr><td>UFO down</td><td>C / Ctrl</td><td>${GLYPHS[S.settings.layout].down}</td></tr>
    <tr><td>Sprint / boost</td><td>Shift</td><td>L3</td></tr><tr><td>Shoot ray gun</td><td>Left click</td><td>${GLYPHS[S.settings.layout].fire}</td></tr>
    <tr><td>Interact / land</td><td>E</td><td>${GLYPHS[S.settings.layout].interact}</td></tr><tr><td>Map</td><td>M</td><td>${GLYPHS[S.settings.layout].map}</td></tr>
    <tr><td>Swap weapon</td><td>Q / mouse wheel</td><td>${GLYPHS[S.settings.layout].swap}</td></tr><tr><td>Scope (Ray Sniper)</td><td>Right-click (hold)</td><td>${GLYPHS[S.settings.layout].scope} (hold)</td></tr>
    <tr><td>Cook (skill check)</td><td>Space / click</td><td>${GLYPHS[S.settings.layout].confirm}</td></tr><tr><td>Pause / back</td><td>Esc</td><td>${GLYPHS[S.settings.layout].pause} / ${GLYPHS[S.settings.layout].back}</td></tr>
  </table><p class="dim">Prompts switch automatically to whatever you touched last.</p>${btn('Back', () => UI.close())}`);
}

// ---------- Character creator + intro ----------
function openCreator(editing) {
  const prof = S.profile ? Object.assign({}, S.profile) : { name: '', skin: SKIN_COLORS[0], eyes: 'oval', antennae: 0 };
  const names = ['Zorp', 'Blibbo', 'Gleep', 'Quilnax', 'Snorf', 'Vroop', 'Plunko', 'Mrrgl', 'Zazzle', 'Fwip'];
  const m = UI.open(`<h1 class="title">UNIDENTIFIED<br>FOOD-TRUCKING OBJECT</h1>
    <div class="split"><div><div class="preview" id="cprev"></div><p class="dim hint">Drag to rotate</p></div><div>
    <h3>${editing ? 'Edit your alien' : 'Create your Shefusian'}</h3>
    <label>Name <input id="cname" maxlength="16" placeholder="Your name" value="${prof.name}"></label>${btn('🎲 Random name', () => { m.el.querySelector('#cname').value = pick(names); })}
    <h3>Skin</h3><div class="chips" id="cskin">${SKIN_COLORS.map(c => btn(`<span class="sw big" style="background:${hex(c)}"></span>`, () => { prof.skin = c; rb(); }, 'class="swb"')).join('')}</div>
    <h3>Eyes</h3><div class="chips">${EYE_STYLES.map(e => btn(e, () => { prof.eyes = e; rb(); })).join('')}</div>
    <h3>Antennae</h3><div class="chips">${[0, 1, 2].map(n => btn(String(n), () => { prof.antennae = n; rb(); })).join('')}</div>
    ${btn(editing ? 'Save' : 'Start ▶', () => {
      prof.name = (m.el.querySelector('#cname').value || '').trim() || pick(names);
      S.profile = prof; save(); UI.close();
      if (editing) { rebuildGun(); openWardrobe(); }
      else showIntro();
    }, 'class="primary"')}
    </div></div>`, { cls: 'creator', onBack: editing ? () => { UI.close(); openWardrobe(); } : false });
  let rb = () => { };
  setTimeout(() => { rb = makePreview(m.el.querySelector('#cprev'), () => { const mm = buildShefusian(prof); putHat(mm, S.equip.hat); return mm; }); }, 0);
}
function showIntro() {
  UI.open(`<h2>The Banishment of ${S.profile.name}</h2>
    <p>On <b>Shefus Prime</b>, every single citizen is a master chef. Every single one… except you.</p>
    <p>After the Great Soufflé Incident, the council had seen enough. You've been <b>banished</b> — strapped into a beat-up UFO with a kitchen bolted inside.</p>
    <p>To prove yourself, you must master the cuisine of <b>four alien worlds</b>, win over every town's food critic, and return home to feed the <b>Great Squid Chef</b>.</p>
    <p class="dim">Tips: talk to the greeter with the yellow <b>!</b> in each town to learn their dish. Buy gear at the <b>$ SHOP</b>, heal at the <b>✚ medic</b>, and keep an eye out for treasure chests and dungeons out in the wilds.</p>
    ${btn('Blast off! 🛸', () => { UI.close(); startGame(); }, 'class="primary"')}`, { onBack: false });
}
function startGame() {
  rebuildGun(); buildWorld(S.planet === 'home' ? 'home' : (S.planet || 0)); GAME.started = true;
  tip('welcome', `Welcome to <b>${W.p.name}</b>! ${lastDevice === 'touch' ? 'Drag to look, joystick to move.' : lastDevice === 'pad' ? 'Controller ready.' : 'Click to capture the mouse.'} Head into town to meet the locals.`);
  requestLock();
}

// ---------- HUD ----------
function updateHUD() {
  const hp = Math.max(0, P.hp), mh = maxHP();
  $('hpfill').style.width = (hp / mh * 100) + '%'; $('hptext').textContent = `${Math.ceil(hp)} / ${mh}`;
  $('money').textContent = '$' + S.money;
  const loc = W.p.home ? HOME.name : W.p.name;
  if (D) {
    const r = D.room; $('loc').textContent = D.kind === 'interior' ? `🏠 ${D.title}` : `🏰 Dungeon · ${r ? `Room ${r.i + 1}/${D.rooms.length}` : 'Hallway'}`;
  }
  let near = ''; let bd = 1e9; const pp = P.mode === 'foot' ? P.pos : U.pos;
  for (const t of W.towns) { const d = Math.hypot(pp.x - t.x, pp.z - t.z); if (d < bd) { bd = d; near = t; } }
  if (D) { }
  else if (near && bd < 60) $('loc').textContent = `${loc} · ${near.def.name}`;
  else if (near) {
    const target = W.towns.find(t => !t.state.complete) || near;
    const dx = target.x - pp.x, dz = target.z - pp.z, yaw = P.mode === 'foot' ? P.yaw : U.camYaw;
    let rel = Math.atan2(-dx, -dz) - yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗']; const idx = ((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8;
    $('loc').textContent = `${loc} · ${arrows[idx]} ${target.def.name} ${Math.round(Math.hypot(dx, dz))}m`;
  } else $('loc').textContent = loc;
  const inv = Object.entries(S.inv).filter(([k, v]) => v > 0).map(([k, v]) => `<div><span class="sw" style="background:${hex(ITEMS[k].color)}"></span>${ITEMS[k].name} <b>×${v}</b></div>`).join('');
  $('inv').innerHTML = inv || '<div class="dim">No ingredients</div>';
  const qs = W.towns.filter(t => t.state.quest === 1).map(t => { const q = t.def.quest; const pr = q.type === 'gather' ? Math.min(S.inv[q.target] || 0, q.count) : t.state.qprog; return `<div>📜 ${q.giver}: ${q.type === 'gather' ? ITEMS[q.target].name : ANIMALS[q.target].name} ${pr}/${q.count}</div>`; }).join('');
  $('quests').innerHTML = qs + (service && service.mode === 'shop' ? `<div class="open">🏪 OPEN · served ${service.served} · +$${service.earned}</div>` : service ? `<div class="open">🦑 FEAST ${service.idx + 1}/${service.list.length}</div>` : '');
  updateKitchenHUD();
  updateWeaponHUD();
  document.body.classList.toggle('swimming', !!P.swimming);
  document.body.classList.toggle('inufo', !!P.inUFO);
  $('prompt').innerHTML = UI.top() ? '' : promptFor(currentInteract);
  $('crosshair').style.display = P.mode === 'foot' && !UI.top() && !P.scoped && !P.inUFO ? 'block' : 'none';
  document.body.classList.toggle('piloting', P.mode === 'pilot');
  $('clickhint').style.display = GAME.started && !locked && !lockFailed && lastDevice === 'kbm' && !UI.top() && !GAME.dead ? 'block' : 'none';
}

// ---------- Main loop ----------
let lastT = performance.now(), saveT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; GAME.dt = dt;
  const inp = readInput();
  if (!GAME.started || !W) { if (UI.top()) UI.handle(inp); renderer.render(scene, camera); return; }
  GAME.t += dt;
  if (UI.top()) UI.handle(inp);
  else if (!GAME.dead) {
    if (inp.pressed.has('pause')) { if (!locked) openPause(); }
    else if (inp.pressed.has('map')) { if (D) toast(D.kind === 'interior' ? '🗺️ You\'re indoors — head outside to use the map.' : '🗺️ No map signal down here — find the exit!', 1800); else openMap(); }
    if (P.mode === 'foot') {
      updateFoot(inp, dt);
      currentInteract = findInteract();
      if (inp.pressed.has('interact') && currentInteract) doInteract(currentInteract);
      if (P.inUFO) { kitchenHold(inp, dt); tip('kitchen', 'Your kitchen! <b>Fridge</b> → prep each ingredient (💧 sink, 🔪 board, 🔥 stove, 🍳 fryer) → combine on the <b>plating</b> counter → <b>serve</b> at the window. Open the shop from the <b>ship computer</b>.', 10000); }
    } else { currentInteract = null; updateUFO(inp, dt); }
  }
  const paused = !!UI.top() && !service; // world keeps running while serving customers
  if (!paused && D) { updateDungeon(dt); if (D && D.kind === 'interior') updateInterior(dt); }
  updateBursts(dt);
  if (!D) { updateKitchenVisuals(dt); animateRamp(dt); }
  if (!paused) updateBombs(dt);
  if (D && D.beamsD) for (let i = D.beamsD.length - 1; i >= 0; i--) { const b = D.beamsD[i]; b.t -= dt; if (b.t <= 0) { D.group.remove(b.l); D.beamsD.splice(i, 1); } }
  // underwater tint
  if (!D && W && scene.fog) { const under = camera.position.y < W.waterY; if (under !== GAME.under) { GAME.under = under; scene.fog.color.set(under ? W.p.water : W.p.fog); scene.fog.near = under ? 1 : 60; scene.fog.far = under ? 45 : 520; scene.background = new THREE.Color(under ? W.p.water : W.p.sky); } }
  if (!paused && !D) {
    updateAnimals(dt); updateNPCs(dt); updateService(dt); updateMuncherSpawner(dt);
    // drops: auto-pickup
    for (let i = W.drops.length - 1; i >= 0; i--) {
      const d = W.drops[i]; d.obj.rotation.y += dt * 2; d.obj.position.y += Math.sin(GAME.t * 3) * 0.005;
      if (P.mode === 'foot' && Math.hypot(P.pos.x - d.obj.position.x, P.pos.z - d.obj.position.z) < 2.5) {
        if (d.money) { S.money += d.money; sfx.coin(); floatText('+$' + d.money, d.obj.position.clone().add(new THREE.Vector3(0, 2, 0)), '#ffeb3b'); save(); }
        else { addItem(d.item); sfx.pick(); floatText('+1 ' + ITEMS[d.item].name, d.obj.position.clone().add(new THREE.Vector3(0, 1.5, 0)), '#ffccbc'); }
        W.group.remove(d.obj); W.drops.splice(i, 1);
      }
    }
    for (const pl of W.plants) if (pl.regrow > 0) { pl.regrow -= dt; if (pl.regrow <= 0) pl.obj.userData.fruits.forEach(f => f.visible = true); }
  }
  for (let i = W.beams.length - 1; i >= 0; i--) { const b = W.beams[i]; b.t -= dt; if (b.t <= 0) { W.group.remove(b.l); b.l.geometry.dispose(); W.beams.splice(i, 1); } }
  // UFO idle fx
  U.obj.userData.lights.forEach((l, i) => l.material.color.setHSL(((GAME.t * 0.3 + i / 12) % 1), 1, 0.6));
  if (P.mode === 'foot') { U.obj.position.copy(U.pos); }
  if (U.seats) for (const st of U.seats) if (st) animateModel(st.model, GAME.t, false);
  if (W.squid) { for (const t of W.squid.userData.tentacles) t.j.rotation.x = Math.sin(GAME.t * 1.5 + t.a * 2 + t.k * 0.6) * 0.35; W.squid.userData.body.scale.y = 1.4 + Math.sin(GAME.t * 2) * 0.05; }
  for (const t of W.towns) t.sign.visible = !P.inUFO && Math.hypot(camera.position.x - t.x, camera.position.z - t.z) > 30;
  // floaters
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t += dt; f.pos.y += dt * 1.2;
    const v = f.pos.clone().project(camera);
    if (v.z > 1 || f.t > 1.6) { f.el.style.display = 'none'; } else { f.el.style.display = ''; f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`; f.el.style.opacity = 1 - f.t / 1.6; }
    if (f.t > 1.6) { f.el.remove(); floaters.splice(i, 1); }
  }
  updateHUD();
  saveT += dt; if (saveT > 15) { saveT = 0; save(); }
  renderer.render(scene, camera);
}


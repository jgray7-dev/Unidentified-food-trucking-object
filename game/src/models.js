// ===================== MODEL BUILDERS =====================
// All models are built from primitives (blocky + flat shaded) so there are no asset files.

const MATS = {};
function mat(color, opts) {
  const key = color + JSON.stringify(opts || {});
  if (!MATS[key]) MATS[key] = new THREE.MeshLambertMaterial(Object.assign({ color, flatShading: true }, opts || {}));
  return MATS[key];
}
function mesh(geo, color, opts) { const m = new THREE.Mesh(geo, mat(color, opts)); m.castShadow = false; return m; }
const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  sph: (r, s = 10) => new THREE.SphereGeometry(r, s, Math.max(6, s * 0.7 | 0)),
  cyl: (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s),
  cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s),
};
const BLACK = 0x111111;

// ---------- Hats ----------
function buildHat(id) {
  const g = new THREE.Group();
  switch (id) {
    case 'hat_chef': {
      const band = mesh(G.cyl(0.38, 0.38, 0.25, 12), 0xffffff); band.position.y = 0.12; g.add(band);
      const puff = mesh(G.sph(0.5, 10), 0xffffff); puff.position.y = 0.55; puff.scale.set(1, 0.8, 1); g.add(puff);
      break;
    }
    case 'hat_propeller': {
      const cap = mesh(G.sph(0.42, 10), 0xe53935); cap.scale.y = 0.55; g.add(cap);
      const stem = mesh(G.cyl(0.03, 0.03, 0.25), 0x333333); stem.position.y = 0.3; g.add(stem);
      const prop = new THREE.Group(); prop.position.y = 0.43;
      const b1 = mesh(G.box(0.9, 0.03, 0.12), 0xffeb3b); prop.add(b1);
      const b2 = mesh(G.box(0.12, 0.03, 0.9), 0x2196f3); prop.add(b2);
      g.add(prop); g.userData.spin = prop;
      break;
    }
    case 'hat_cowboy': {
      const brim = mesh(G.cyl(0.75, 0.75, 0.06, 14), 0x8d6e63); g.add(brim);
      const top = mesh(G.cyl(0.32, 0.4, 0.45, 10), 0x8d6e63); top.position.y = 0.25; g.add(top);
      const band = mesh(G.cyl(0.41, 0.41, 0.08, 10), 0x3e2723); band.position.y = 0.06; g.add(band);
      break;
    }
    case 'hat_captain': {
      const top = mesh(G.cyl(0.48, 0.38, 0.25, 12), 0xffffff); top.position.y = 0.12; g.add(top);
      const bill = mesh(G.box(0.5, 0.05, 0.3), 0x1a237e); bill.position.set(0, 0.02, 0.4); g.add(bill);
      const badge = mesh(G.box(0.15, 0.12, 0.05), 0xffc107); badge.position.set(0, 0.14, 0.42); g.add(badge);
      break;
    }
    case 'hat_cone': {
      const c = mesh(G.cone(0.38, 0.9, 8), 0xff6d00); c.position.y = 0.45; g.add(c);
      const s = mesh(G.cyl(0.25, 0.3, 0.12, 8), 0xffffff); s.position.y = 0.4; g.add(s);
      const base = mesh(G.box(0.85, 0.06, 0.85), 0xff6d00); g.add(base);
      break;
    }
    case 'hat_antenna': {
      const cap = mesh(G.sph(0.42, 10), 0x546e7a); cap.scale.y = 0.55; g.add(cap);
      const a = mesh(G.cyl(0.03, 0.03, 0.6), 0x90a4ae); a.position.y = 0.45; g.add(a);
      const ball = mesh(G.sph(0.09, 8), 0xff1744, { emissive: 0xff1744 }); ball.position.y = 0.78; g.add(ball);
      break;
    }
    case 'hat_crown': {
      const base = mesh(G.box(0.7, 0.25, 0.7), 0xffc107); base.position.y = 0.12; g.add(base);
      for (let i = 0; i < 4; i++) { const p = mesh(G.box(0.15, 0.25, 0.15), 0xffc107); p.position.set(i % 2 ? 0.27 : -0.27, 0.37, i < 2 ? 0.27 : -0.27); g.add(p); }
      const gem = mesh(G.box(0.15, 0.15, 0.05), 0xe91e63); gem.position.set(0, 0.12, 0.36); g.add(gem);
      break;
    }
    case 'top_hat': { // critics wear these
      const brim = mesh(G.cyl(0.55, 0.55, 0.05, 12), 0x111111); g.add(brim);
      const top = mesh(G.cyl(0.35, 0.35, 0.6, 12), 0x111111); top.position.y = 0.3; g.add(top);
      const band = mesh(G.cyl(0.36, 0.36, 0.1, 12), 0xb71c1c); band.position.y = 0.08; g.add(band);
      break;
    }
  }
  return g;
}

// ---------- Races (matching the concept sketches) ----------
// Every race model: group with userData.head (for hats), userData.limbs (for walk anim), height ~2.
function buildShefusian(opts = {}) {
  const skin = opts.skin ?? 0x9ccc65;
  const g = new THREE.Group(); g.userData.limbs = [];
  const head = new THREE.Group(); head.position.y = 2.05; g.add(head);
  const skull = mesh(G.sph(0.55, 12), skin); skull.scale.set(1, 1.25, 0.95); head.add(skull);
  const chin = mesh(G.cone(0.35, 0.5, 10), skin); chin.rotation.x = Math.PI; chin.position.y = -0.62; head.add(chin);
  const eyes = opts.eyes || 'oval';
  const eyeMat = BLACK;
  if (eyes === 'cyclops') { const e = mesh(G.sph(0.24, 10), eyeMat); e.scale.set(1, 1.3, 0.4); e.position.set(0, 0.05, 0.47); head.add(e); }
  else for (const s of [-1, 1]) {
    const e = mesh(G.sph(0.17, 10), eyeMat);
    if (eyes === 'oval') { e.scale.set(0.8, 1.6, 0.4); e.rotation.z = s * 0.25; }
    if (eyes === 'round') e.scale.set(1, 1, 0.4);
    if (eyes === 'sleepy') e.scale.set(1.2, 0.5, 0.4);
    e.position.set(s * 0.22, 0.05, 0.45); head.add(e);
    if (eyes === 'round') { const sh = mesh(G.sph(0.05, 6), 0xffffff); sh.position.set(s * 0.22 + 0.05, 0.12, 0.52); head.add(sh); }
  }
  const ant = opts.antennae ?? 0;
  for (let i = 0; i < ant; i++) {
    const s = ant === 1 ? 0 : (i ? 1 : -1);
    const st = mesh(G.cyl(0.03, 0.03, 0.5), skin); st.position.set(s * 0.22, 0.85, 0); st.rotation.z = -s * 0.3; head.add(st);
    const b = mesh(G.sph(0.08, 8), skin); b.position.set(s * 0.3, 1.08, 0); head.add(b);
  }
  head.userData.hatY = 0.68;
  const neck = mesh(G.cyl(0.08, 0.1, 0.4), skin); neck.position.y = 1.35; g.add(neck);
  const body = mesh(G.cyl(0.18, 0.26, 0.8, 8), skin); body.position.y = 0.95; g.add(body);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.25, 1.3, 0);
    const a = mesh(G.cyl(0.06, 0.06, 0.8), skin); a.position.y = -0.4; arm.add(a);
    arm.rotation.z = s * 0.25; g.add(arm); g.userData.limbs.push({ o: arm, phase: s > 0 ? 0 : Math.PI, axis: 'x', amp: 0.5 });
    const leg = new THREE.Group(); leg.position.set(s * 0.12, 0.6, 0);
    const l = mesh(G.cyl(0.07, 0.06, 0.6), skin); l.position.y = -0.3; leg.add(l);
    g.add(leg); g.userData.limbs.push({ o: leg, phase: s > 0 ? Math.PI : 0, axis: 'x', amp: 0.6 });
  }
  g.userData.head = head;
  return g;
}

function buildSplashiest(color = 0x2979ff) {
  const g = new THREE.Group(); g.userData.limbs = [];
  const head = new THREE.Group(); head.position.y = 2.0; g.add(head);
  const drop = mesh(G.sph(0.55, 12), color); head.add(drop);
  const tip = mesh(G.cone(0.32, 0.6, 10), color); tip.position.set(0.15, 0.6, 0); tip.rotation.z = -0.6; head.add(tip);
  for (const s of [-1, 1]) { const e = mesh(G.sph(0.09, 8), BLACK); e.scale.set(0.8, 1.5, 0.5); e.position.set(s * 0.18, 0, 0.5); head.add(e); }
  head.userData.hatY = 0.45;
  const body = mesh(G.sph(0.6, 10), color); body.scale.set(1.15, 0.75, 0.7); body.position.y = 1.0; g.add(body);
  for (const s of [-1, 1]) {
    const arm = mesh(G.sph(0.22, 8), color); arm.scale.set(0.8, 1.3, 0.8); arm.position.set(s * 0.8, 0.85, 0); g.add(arm);
    const foot = new THREE.Group(); foot.position.set(s * 0.3, 0.12, 0.05);
    const f = mesh(G.box(0.4, 0.18, 0.5), color); foot.add(f); g.add(foot);
    g.userData.limbs.push({ o: foot, phase: s > 0 ? 0 : Math.PI, axis: 'bob', amp: 0.15 });
  }
  g.userData.head = head; g.userData.float = true;
  return g;
}

function buildFlingling(color = 0xff8a80) {
  const g = new THREE.Group(); g.userData.limbs = [];
  const head = new THREE.Group(); head.position.y = 2.3; g.add(head);
  const tri = mesh(G.cone(0.5, 0.9, 3), color); tri.rotation.y = Math.PI / 6 + Math.PI; head.add(tri);
  const eye = mesh(G.sph(0.14, 8), 0xffffff); eye.scale.set(1.5, 0.8, 0.4); eye.position.set(0, -0.1, 0.27); head.add(eye);
  const pupil = mesh(G.sph(0.05, 6), BLACK); pupil.position.set(0, -0.12, 0.33); head.add(pupil);
  head.userData.hatY = 0.35;
  const neck = mesh(G.cyl(0.05, 0.05, 0.25), color); neck.position.y = 1.78; g.add(neck);
  const torso = mesh(G.cone(0.55, 1.1, 3), color); torso.rotation.x = Math.PI; torso.rotation.y = Math.PI / 6; torso.position.y = 1.15; g.add(torso);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.45, 1.6, 0);
    const a = mesh(G.cyl(0.04, 0.04, 1.0), color); a.position.y = -0.5; arm.add(a); arm.rotation.z = s * 0.15;
    g.add(arm); g.userData.limbs.push({ o: arm, phase: s > 0 ? 0 : Math.PI, axis: 'x', amp: 0.5 });
    const leg = new THREE.Group(); leg.position.set(s * 0.15, 0.7, 0);
    const l = mesh(G.cyl(0.05, 0.04, 0.7), color); l.position.y = -0.35; leg.add(l);
    g.add(leg); g.userData.limbs.push({ o: leg, phase: s > 0 ? Math.PI : 0, axis: 'x', amp: 0.6 });
  }
  g.userData.head = head;
  return g;
}

function buildRobonian(color = 0x9e9e9e) {
  const g = new THREE.Group(); g.userData.limbs = [];
  const head = new THREE.Group(); head.position.y = 2.2; g.add(head);
  const dome = mesh(G.cyl(0.4, 0.4, 0.5, 12), color); head.add(dome);
  const top = mesh(G.sph(0.4, 12), color); top.scale.y = 0.6; top.position.y = 0.25; head.add(top);
  const mouth = mesh(G.box(0.5, 0.18, 0.05), 0xeeeeee); mouth.position.set(0, -0.08, 0.4); head.add(mouth);
  for (const s of [-1, 1]) { const e = mesh(G.box(0.12, 0.04, 0.05), BLACK); e.position.set(s * 0.15, 0.12, 0.4); head.add(e); }
  const ant = mesh(G.cyl(0.02, 0.02, 0.35), 0x757575); ant.position.y = 0.6; head.add(ant);
  const antb = mesh(G.box(0.15, 0.08, 0.08), 0x757575); antb.position.y = 0.8; head.add(antb);
  head.userData.hatY = 0.45;
  const body = mesh(G.box(1.0, 1.0, 0.6), color); body.position.y = 1.4; g.add(body);
  const core = mesh(G.cyl(0.25, 0.25, 0.05, 10), 0xbdbdbd); core.rotation.x = Math.PI / 2; core.position.set(0, 1.4, 0.31); g.add(core);
  const bolt = mesh(G.box(0.08, 0.32, 0.03), 0xffeb3b, { emissive: 0x665500 }); bolt.rotation.z = 0.5; bolt.position.set(0, 1.4, 0.34); g.add(bolt);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.6, 1.75, 0);
    const a = mesh(G.box(0.14, 0.75, 0.14), color); a.position.y = -0.37; arm.add(a);
    const claw = mesh(G.box(0.22, 0.12, 0.18), 0x757575); claw.position.y = -0.8; arm.add(claw);
    g.add(arm); g.userData.limbs.push({ o: arm, phase: s > 0 ? 0 : Math.PI, axis: 'x', amp: 0.4 });
    const leg = new THREE.Group(); leg.position.set(s * 0.25, 0.9, 0);
    const l = mesh(G.box(0.18, 0.85, 0.18), color); l.position.y = -0.43; leg.add(l);
    const ft = mesh(G.box(0.3, 0.1, 0.4), 0x757575); ft.position.set(0, -0.85, 0.07); leg.add(ft);
    g.add(leg); g.userData.limbs.push({ o: leg, phase: s > 0 ? Math.PI : 0, axis: 'x', amp: 0.45 });
  }
  g.userData.head = head;
  return g;
}

function buildCamflon(color = 0xce93d8) {
  const g = new THREE.Group(); g.userData.limbs = [];
  const head = new THREE.Group(); head.position.y = 2.25; g.add(head);
  const cube = mesh(G.box(1.1, 1.0, 0.9), color); head.add(cube);
  for (const s of [-1, 1]) {
    const e = mesh(G.box(0.26, 0.26, 0.05), 0xffffff); e.position.set(s * 0.25, 0.15, 0.46); head.add(e);
    const p = mesh(G.box(0.2, 0.2, 0.05), BLACK); p.position.set(s * 0.25, 0.15, 0.48); head.add(p);
  }
  head.userData.hatY = 0.5;
  const s1 = mesh(G.box(0.95, 0.35, 0.7), color); s1.position.y = 1.4; g.add(s1);
  const s2 = mesh(G.box(0.7, 0.3, 0.55), color); s2.position.y = 1.0; g.add(s2);
  const tip = mesh(G.cone(0.35, 0.5, 4), color); tip.rotation.x = Math.PI; tip.rotation.y = Math.PI / 4; tip.position.y = 0.6; g.add(tip);
  g.userData.limbs.push({ o: s1, phase: 0, axis: 'sway', amp: 0.08 }, { o: s2, phase: 1, axis: 'sway', amp: 0.12 });
  g.userData.head = head; g.userData.float = true;
  return g;
}

function buildRace(race, opts = {}) {
  switch (race) {
    case 'splashiest': return buildSplashiest(opts.color);
    case 'flingling': return buildFlingling(opts.color);
    case 'robonian': return buildRobonian(opts.color);
    case 'camflon': return buildCamflon(opts.color);
    default: return buildShefusian(opts);
  }
}
const RACE_TINTS = {
  splashiest: [0x2979ff, 0x448aff, 0x00b0ff, 0x536dfe],
  flingling: [0xff8a80, 0xf06292, 0xff7043, 0xffab91],
  robonian: [0x9e9e9e, 0xbdbdbd, 0x90a4ae, 0x8d8d8d],
  camflon: [0xce93d8, 0xba68c8, 0xb39ddb, 0xe1bee7],
  shefusian: [0x9ccc65, 0x66bb6a, 0x8bc34a, 0xaed581],
};

function putHat(model, hatId) {
  const head = model.userData.head;
  if (head.userData.hat) { head.remove(head.userData.hat); head.userData.hat = null; }
  if (!hatId || hatId === 'hat_none') return;
  const h = buildHat(hatId); h.position.y = head.userData.hatY; head.add(h); head.userData.hat = h;
}

// Simple walk/idle animation driver
function animateModel(model, t, moving) {
  const f = moving ? 9 : 2;
  for (const l of model.userData.limbs || []) {
    const v = Math.sin(t * f + l.phase) * (moving ? l.amp : l.amp * 0.15);
    if (l.axis === 'x') l.o.rotation.x = v;
    else if (l.axis === 'bob') { l.o.position.y = 0.12 + Math.max(0, v); }
    else if (l.axis === 'sway') l.o.position.x = v;
  }
  if (model.userData.float) model.userData.bobY = Math.sin(t * 2.5) * 0.12 + 0.15;
  const hat = model.userData.head && model.userData.head.userData.hat;
  if (hat && hat.userData.spin) hat.userData.spin.rotation.y += 0.3;
}

// ---------- Animals ----------
function buildAnimal(def) {
  const g = new THREE.Group(); g.userData.limbs = [];
  const s = def.size;
  let body;
  if (def.shape === 'sphere') { body = mesh(G.sph(0.6 * s, 10), def.color); body.scale.set(1, 0.8, 1.3); }
  else if (def.shape === 'cone') { body = mesh(G.cone(0.6 * s, 1.3 * s, 6), def.color); }
  else body = mesh(G.box(1.1 * s, 0.9 * s, 1.5 * s), def.color);
  body.position.y = 0.9 * s; g.add(body);
  // eyes
  for (const sd of [-1, 1]) {
    const e = mesh(G.box(0.18 * s, 0.18 * s, 0.05), def.hostile ? 0xff1744 : 0xffffff, def.hostile ? { emissive: 0x880000 } : undefined);
    e.position.set(sd * 0.25 * s, 1.1 * s, (def.shape === 'cone' ? 0.35 : 0.72) * s + 0.02); g.add(e); e.userData.eye = true;
    if (!def.hostile) { const p = mesh(G.box(0.08 * s, 0.08 * s, 0.05), BLACK); p.position.copy(e.position); p.position.z += 0.02; g.add(p); p.userData.eye = true; }
  }
  if (def.teeth) for (let i = -2; i <= 2; i++) {
    const t = mesh(G.cone(0.07 * s, 0.2 * s, 4), 0xffffff); t.rotation.x = Math.PI; t.position.set(i * 0.15 * s, 0.75 * s, 0.76 * s); g.add(t);
  }
  if (def.spikes) for (let i = 0; i < 4; i++) {
    const sp = mesh(G.cone(0.15 * s, 0.5 * s, 4), 0xffe0b2); sp.position.set(0, 1.45 * s, (-0.5 + i * 0.33) * s); g.add(sp);
  }
  if (def.tail) { const t = mesh(G.cone(0.35 * s, 0.6 * s, 4), def.color); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.9 * s, -1.0 * s); t.scale.x = 0.3; g.add(t); }
  if (def.wings) for (const sd of [-1, 1]) { const w = new THREE.Group(); w.position.set(sd * 0.5 * s, 1.2 * s, 0); const wm = mesh(G.box(1.1 * s, 0.04, 0.7 * s), 0xb3e5fc, { transparent: true, opacity: 0.7 }); wm.position.x = sd * 0.55 * s; w.add(wm); g.add(w); g.userData[sd < 0 ? 'wl' : 'wr'] = w; }
  if (def.antenna) { const a = mesh(G.cyl(0.03, 0.03, 0.6 * s), 0x999999); a.position.set(0.3 * s, 1.6 * s, 0); g.add(a); }
  if (!def.hop) for (let i = 0; i < 4; i++) {
    const leg = new THREE.Group(); leg.position.set((i % 2 ? 0.35 : -0.35) * s, 0.5 * s, (i < 2 ? 0.45 : -0.45) * s);
    const l = mesh(G.box(0.2 * s, 0.5 * s, 0.2 * s), def.color); l.position.y = -0.25 * s; leg.add(l);
    g.add(leg); g.userData.limbs.push({ o: leg, phase: (i === 0 || i === 3) ? 0 : Math.PI, axis: 'x', amp: 0.6 });
  } else body.position.y = 0.7 * s;
  g.userData.body = body;
  return g;
}

// ---------- Plants ----------
function buildPlant(def) {
  const g = new THREE.Group();
  const fruitColor = ITEMS[def.fruit].color;
  const fruitSpots = [];
  switch (def.canopy) {
    case 'coral': {
      for (let i = 0; i < 5; i++) {
        const b = mesh(G.cyl(0.12, 0.2, 2 + Math.random() * 1.5, 6), def.trunk);
        b.position.set((Math.random() - 0.5) * 1.2, 1.2, (Math.random() - 0.5) * 1.2); b.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); g.add(b);
        fruitSpots.push(new THREE.Vector3(b.position.x * 1.4, 2.3 + Math.random(), b.position.z * 1.4));
      }
      break;
    }
    case 'tall': {
      const t = mesh(G.cyl(0.15, 0.25, 5, 6), def.trunk); t.position.y = 2.5; g.add(t);
      for (let i = 0; i < 4; i++) { const l = mesh(G.box(0.1, 1.5, 0.5), def.leaf); l.position.set(0, 1.5 + i, 0); l.rotation.set(0.6, i * 1.6, 0); g.add(l); }
      for (let i = 0; i < 4; i++) fruitSpots.push(new THREE.Vector3(Math.cos(i * 1.6) * 0.4, 2 + i * 0.8, Math.sin(i * 1.6) * 0.4));
      break;
    }
    case 'cactus': {
      const t = mesh(G.cyl(0.45, 0.5, 3.2, 8), def.trunk); t.position.y = 1.6; g.add(t);
      for (const s of [-1, 1]) {
        const a = mesh(G.cyl(0.28, 0.28, 1.2, 8), def.trunk); a.position.set(s * 0.8, 1.8 + s * 0.3, 0); g.add(a);
        const c = mesh(G.cyl(0.28, 0.28, 0.6, 8), def.trunk); c.rotation.z = Math.PI / 2; c.position.set(s * 0.55, 1.3 + s * 0.3, 0); g.add(c);
        fruitSpots.push(new THREE.Vector3(s * 0.8, 2.6 + s * 0.3, 0));
      }
      fruitSpots.push(new THREE.Vector3(0, 3.3, 0));
      break;
    }
    case 'bush': {
      for (let i = 0; i < 4; i++) { const b = mesh(G.sph(0.9, 7), def.leaf); b.position.set((Math.random() - 0.5) * 1.5, 0.7, (Math.random() - 0.5) * 1.5); g.add(b); }
      for (let i = 0; i < 4; i++) { const a = i * 1.57; fruitSpots.push(new THREE.Vector3(Math.cos(a) * 1.1, 0.5, Math.sin(a) * 1.1)); }
      break;
    }
    case 'pylon': {
      const t = mesh(G.box(0.4, 4, 0.4), def.trunk); t.position.y = 2; g.add(t);
      const cross = mesh(G.box(2.4, 0.2, 0.2), def.trunk); cross.position.y = 3.4; g.add(cross);
      const cross2 = mesh(G.box(0.2, 0.2, 2.4), def.trunk); cross2.position.y = 2.6; g.add(cross2);
      fruitSpots.push(new THREE.Vector3(1.1, 3.1, 0), new THREE.Vector3(-1.1, 3.1, 0), new THREE.Vector3(0, 2.3, 1.1), new THREE.Vector3(0, 2.3, -1.1));
      break;
    }
    case 'cube': {
      const t = mesh(G.box(0.4, 2.5, 0.4), def.trunk); t.position.y = 1.25; g.add(t);
      const c = mesh(G.box(2.4, 2.4, 2.4), def.leaf); c.position.y = 3.4; c.rotation.y = Math.random(); g.add(c);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + c.rotation.y; fruitSpots.push(new THREE.Vector3(Math.cos(a) * 1.35, 2.6, Math.sin(a) * 1.35)); }
      break;
    }
    case 'pyramid': {
      const c = mesh(G.cone(1.4, 2.6, 4), def.leaf); c.position.y = 1.3; g.add(c);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; fruitSpots.push(new THREE.Vector3(Math.cos(a) * 0.9, 0.7, Math.sin(a) * 0.9)); }
      break;
    }
  }
  const fruits = fruitSpots.map(p => {
    const f = ITEMS[def.fruit].name.includes('Square') || ITEMS[def.fruit].name.includes('Cube') ? mesh(G.box(0.35, 0.35, 0.35), fruitColor) :
      def.fruit === 'copper_cone' ? mesh(G.cone(0.2, 0.45, 6), fruitColor) :
      def.fruit === 'prism_pear' ? mesh(G.cone(0.25, 0.5, 3), fruitColor, { emissive: 0x113333 }) :
      mesh(G.sph(def.fruit === 'dune_melon' ? 0.35 : 0.22, 8), fruitColor, def.fruit === 'volt_grape' ? { emissive: 0x555500 } : undefined);
    f.position.copy(p); g.add(f); return f;
  });
  g.userData.fruits = fruits;
  return g;
}

// (UFO model now lives in models3.js — revision 2 walk-in kitchen)

// ---------- Town buildings, per race style ----------
function buildHouse(race, rnd) {
  const g = new THREE.Group();
  const tints = { splashiest: [0xe1f5fe, 0x4fc3f7], flingling: [0xffe0b2, 0xff7043], robonian: [0x90a4ae, 0x455a64], camflon: [0xede7f6, 0x7e57c2], shefusian: [0xe8f5e9, 0x388e3c] }[race];
  const w = 5 + rnd() * 3, h = 3.5 + rnd() * 2, d = 5 + rnd() * 3;
  if (race === 'splashiest') {
    const b = mesh(G.sph(w * 0.55, 10), tints[0]); b.scale.y = 0.75; b.position.y = h * 0.4; g.add(b);
    const t = mesh(G.cone(w * 0.25, h * 0.6, 8), tints[1]); t.position.y = h * 0.95; g.add(t);
  } else if (race === 'flingling') {
    const b = mesh(G.cone(w * 0.65, h * 1.8, 3), tints[0]); b.position.y = h * 0.9; g.add(b);
    const s = mesh(G.cone(w * 0.2, h * 0.5, 3), tints[1]); s.position.y = h * 1.9; g.add(s);
  } else if (race === 'robonian') {
    const b = mesh(G.box(w, h, d), tints[0]); b.position.y = h / 2; g.add(b);
    const c = mesh(G.cyl(0.6, 0.6, 2.5, 8), tints[1]); c.position.set(w * 0.3, h + 1.2, 0); g.add(c);
    const glow = mesh(G.box(w * 0.6, 0.3, 0.1), 0xffeb3b, { emissive: 0x887700 }); glow.position.set(0, h * 0.7, d / 2 + 0.05); g.add(glow);
  } else if (race === 'camflon') {
    let y = 0; for (let i = 0; i < 3; i++) { const s = (1 - i * 0.25); const b = mesh(G.box(w * s, h * 0.5, d * s), i % 2 ? tints[1] : tints[0]); b.position.y = y + h * 0.25; y += h * 0.5; g.add(b); }
  } else {
    const b = mesh(G.cyl(w * 0.45, w * 0.5, h, 10), tints[0]); b.position.y = h / 2; g.add(b);
    const r = mesh(G.sph(w * 0.5, 10), tints[1]); r.scale.y = 0.5; r.position.y = h; g.add(r);
  }
  const door = mesh(G.box(1.2, 2, 0.2), 0x3e2723); door.position.set(0, 1, (race === 'splashiest' ? w * 0.5 : race === 'flingling' ? w * 0.28 : d / 2) + 0.05); g.add(door);
  // collision shape: boxes for boxy races, circles for round/pointy ones
  if (race === 'robonian' || race === 'camflon') g.userData.box = { hw: w / 2, hd: d / 2 };
  g.userData.radius = race === 'splashiest' ? w * 0.55 : race === 'flingling' ? w * 0.62 : race === 'shefusian' ? w * 0.5 : Math.max(w, d) * 0.55;
  return g;
}

// ---------- Squid chef (endgame) ----------
function buildSquid() {
  const g = new THREE.Group();
  const pit = mesh(G.cyl(14, 10, 3, 24), 0x3e2723); pit.position.y = -1.4; g.add(pit);
  const sand = mesh(G.cyl(10.5, 10.5, 0.2, 24), 0xa1887f); sand.position.y = 0.05; g.add(sand);
  const ring = new THREE.Group();
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const t = mesh(G.cone(0.4, 1.4, 4), 0xfff8e1); t.position.set(Math.cos(a) * 4.2, 0.6, Math.sin(a) * 4.2); t.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); ring.add(t); }
  g.add(ring);
  const mouth = mesh(G.cyl(4, 3, 0.3, 18), 0x4a0e0e); mouth.position.y = 0.2; g.add(mouth);
  const body = mesh(G.sph(3.2, 14), 0xab47bc); body.position.y = 4.5; body.scale.set(1, 1.4, 1); g.add(body);
  for (const s of [-1, 1]) { const e = mesh(G.sph(0.7, 10), 0xffffff); e.position.set(s * 1.3, 5.2, 2.7); g.add(e); const p = mesh(G.sph(0.35, 8), BLACK); p.position.set(s * 1.3, 5.2, 3.3); g.add(p); }
  const hat = buildHat('hat_chef'); hat.scale.setScalar(5); hat.position.y = 8.6; g.add(hat);
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2; const t = new THREE.Group(); t.position.set(Math.cos(a) * 2.6, 2.2, Math.sin(a) * 2.6);
    let parent = t;
    for (let k = 0; k < 5; k++) { const seg = mesh(G.cyl(0.45 - k * 0.07, 0.5 - k * 0.07, 1.4, 6), k % 2 ? 0xce93d8 : 0xab47bc); seg.position.y = 1.2; const j = new THREE.Group(); j.add(seg); j.position.y = k ? 1.3 : 0; parent.add(j); parent = j; tentacles.push({ j, a, k }); }
    t.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(t);
  }
  g.userData.tentacles = tentacles; g.userData.body = body;
  return g;
}

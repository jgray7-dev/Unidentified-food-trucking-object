// ===================== MODELS — REVISION 1 (from Joseph's sketches) =====================

// Flat shape helper (wings, flags)
function shapeMesh(points, color, opts) {
  const s = new THREE.Shape(); s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  return new THREE.Mesh(new THREE.ShapeGeometry(s), mat(color, Object.assign({ side: THREE.DoubleSide }, opts || {})));
}
function canvasPlane(w, h, draw, pw = 256, ph = 128) {
  const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; draw(cv.getContext('2d'), pw, ph);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
}

// ---------- Dungeon entrance: little castle facade poking out of the ground ----------
function buildDungeonEntrance(done) {
  const g = new THREE.Group(); const stone = 0xa7a7ad, dark = 0x1d1b24;
  const base = mesh(G.box(11, 1, 8.4), 0x8a8a92); base.position.y = 0.2; g.add(base);
  const wall = mesh(G.box(9, 6, 6), stone); wall.position.y = 3.5; g.add(wall);
  for (const x of [-3.6, 0, 3.6]) { const m = mesh(G.box(1.8, 1.6, 6), stone); m.position.set(x, 7.3, 0); g.add(m); }
  // arched door
  const door = mesh(G.box(2.6, 2.6, 0.2), dark); door.position.set(0, 2.3, 3.06); g.add(door);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(1.3, 16, 0, Math.PI), mat(dark, { side: THREE.DoubleSide })); arch.position.set(0, 3.6, 3.16); g.add(arch);
  // barred window
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.85, 12, 0, Math.PI), mat(dark, { side: THREE.DoubleSide })); win.position.set(0, 5.0, 3.02); g.add(win);
  const sill = mesh(G.box(1.8, 0.15, 0.3), 0x8a8a92); sill.position.set(0, 4.95, 3.1); g.add(sill);
  for (const x of [-0.45, 0, 0.45]) { const b = mesh(G.box(0.1, 0.8, 0.1), 0xcfd8dc); b.position.set(x, 5.35, 3.18); g.add(b); }
  // torches
  const flames = [], smoke = [];
  for (const x of [-2.9, 2.9]) {
    const st = mesh(G.box(0.18, 1.4, 0.18), 0x6d4c41); st.position.set(x, 3.2, 3.15); g.add(st);
    const f = mesh(G.cone(0.28, 0.6, 6), 0xff7a1a, { emissive: 0xff5500 }); f.position.set(x, 4.2, 3.15); g.add(f); flames.push(f);
    const s1 = mesh(G.sph(0.18, 6), 0x9e9e9e); s1.position.set(x + 0.1, 4.3, 3.15); g.add(s1);
    const s2 = mesh(G.sph(0.13, 6), 0xbdbdbd); s2.position.set(x - 0.1, 4.7, 3.15); g.add(s2); smoke.push(s1, s2);
  }
  // victory flag
  const flag = new THREE.Group();
  const pole = mesh(G.cyl(0.07, 0.07, 3.4), 0x8d8d8d); pole.position.y = 1.7; flag.add(pole);
  const cloth = shapeMesh([[0, 0], [1.6, -0.55], [0, -1.1]], 0xffffff); cloth.position.set(0.05, 3.3, 0); flag.add(cloth);
  flag.position.set(0, 8.1, 0); g.add(flag);
  g.userData = { flames, smoke, flag, cloth };
  setDungeonDone(g, done);
  return g;
}
function setDungeonDone(g, done) {
  g.userData.flames.forEach(f => f.visible = !done);
  g.userData.smoke.forEach(s => s.visible = done);
  g.userData.flag.visible = done;
}

// ---------- Chests ----------
function buildChest(big) {
  const g = new THREE.Group(); const wood = big ? 0x5d4037 : 0x8d6e63, gold = 0xffc107;
  const base = mesh(G.box(1.3, 0.9, 1.25), wood); base.position.y = 0.45; g.add(base);
  for (const x of [-0.45, 0.45]) { const b = mesh(G.box(0.12, 0.92, 1.27), gold); b.position.set(x, 0.45, 0); g.add(b); }
  const lid = new THREE.Group(); lid.position.set(0, 0.9, -0.625);
  const top = mesh(G.box(1.3, 0.4, 1.25), wood); top.position.set(0, 0.2, 0.625); lid.add(top);
  const lock = mesh(G.box(0.25, 0.3, 0.08), gold); lock.position.set(0, 0.02, 1.27); lid.add(lock);
  g.add(lid); g.userData.lid = lid;
  if (big) g.scale.setScalar(1.6);
  return g;
}
function buildCoin(big) {
  const g = new THREE.Group();
  if (big) { // money bag dropped by the Money Muncher
    const bag = mesh(G.sph(0.7, 8), 0xc8a165); bag.position.y = 0.6; g.add(bag);
    const tie = mesh(G.cone(0.3, 0.5, 6), 0xc8a165); tie.position.y = 1.35; g.add(tie);
    const d = canvasPlane(0.9, 0.9, (c, w, h) => { c.fillStyle = '#2e7d32'; c.font = 'bold 110px sans-serif'; c.textAlign = 'center'; c.fillText('$', w / 2, h * 0.85); }, 128, 128);
    d.position.set(0, 0.65, 0.71); g.add(d);
    return g;
  }
  const c = mesh(G.cyl(0.35, 0.35, 0.08, 12), 0xffc107, { emissive: 0x6b4f00 }); c.rotation.x = Math.PI / 2; c.position.y = 0.5; g.add(c);
  return g;
}

// ---------- Dungeon enemies (same on every planet) ----------
function buildFlii() {
  const g = new THREE.Group(); const body = 0x3b3f4a;
  const b = mesh(G.box(1.2, 1.1, 0.7), body); g.add(b); g.userData.body = b;
  const eye = mesh(G.box(0.8, 0.55, 0.05), 0xfafafa); eye.position.set(0, 0.05, 0.36); g.add(eye);
  const pupil = mesh(G.box(0.08, 0.45, 0.06), 0x111111); pupil.position.set(0, 0.05, 0.38); g.add(pupil); g.userData.pupil = pupil;
  for (const s of [-1, 1]) {
    const h = mesh(G.cone(0.16, 0.7, 5), 0xdcd6c8); h.position.set(s * 0.42, 0.85, 0); h.rotation.z = -s * 0.45; g.add(h);
    const wing = new THREE.Group(); wing.position.set(s * 0.6, 0.2, 0);
    const w = shapeMesh([[0, 0.3], [1.6, 0.55], [1.5, -0.2], [1.15, 0.05], [0.95, -0.35], [0.6, -0.05], [0.35, -0.4], [0, -0.1]], 0x22252c);
    if (s < 0) w.scale.x = -1; wing.add(w); g.add(wing); g.userData[s < 0 ? 'wl' : 'wr'] = wing;
  }
  return g;
}
function buildScowl() {
  const g = new THREE.Group(); const stone = 0x8e8a86;
  const head = new THREE.Group(); head.position.set(0, 1.6, 0.7); g.add(head);
  const hb = mesh(G.box(2.3, 1.9, 1.8), stone); head.add(hb); g.userData.body = hb;
  for (const s of [-1, 1]) {
    const brow = mesh(G.box(0.7, 0.12, 0.05), 0x111111); brow.position.set(s * 0.5, 0.35, 0.91); brow.rotation.z = s * 0.25; head.add(brow);
    const eye = mesh(G.box(0.25, 0.1, 0.05), 0x111111); eye.position.set(s * 0.5, 0.18, 0.91); head.add(eye);
  }
  [[-0.45, -0.55, 0.5], [0, -0.38, 0], [0.45, -0.55, -0.5]].forEach(([x, y, r]) => { const m = mesh(G.box(0.5, 0.1, 0.05), 0x111111); m.position.set(x, y, 0.91); m.rotation.z = r; head.add(m); });
  const flame = new THREE.Group(); flame.position.y = 0.95; head.add(flame);
  [[-0.3, 0.6, 0.35], [0, 0.9, 0], [0.3, 0.6, -0.35]].forEach(([x, h, r]) => { const f = mesh(G.cone(0.14, h, 5), 0xff8f00, { emissive: 0xff4500 }); f.position.set(x, h / 2, 0); f.rotation.z = r; flame.add(f); });
  g.userData.flame = flame; g.userData.head = head;
  const torso = mesh(G.box(1.5, 1.2, 2.2), stone); torso.position.set(0, 1.3, -1.3); g.add(torso);
  const tail = mesh(G.box(0.35, 0.35, 0.7), stone); tail.position.set(0, 1.7, -2.6); g.add(tail);
  g.userData.limbs = [];
  [[-0.5, -0.6], [0.5, -0.6], [-0.5, -2.0], [0.5, -2.0]].forEach(([x, z], i) => {
    const leg = new THREE.Group(); leg.position.set(x, 0.8, z);
    const l = mesh(G.box(0.4, 0.8, 0.4), 0x7a7672); l.position.y = -0.4; leg.add(l); g.add(leg);
    g.userData.limbs.push({ o: leg, phase: (i === 0 || i === 3) ? 0 : Math.PI, axis: 'x', amp: 0.4 });
  });
  return g;
}
function buildBewmer() {
  const g = new THREE.Group(); const iron = 0x3d3f45;
  const b = mesh(G.sph(0.75, 12), iron); b.position.y = 1.1; g.add(b); g.userData.body = b;
  const barrel = mesh(G.cyl(0.32, 0.36, 0.9, 10), iron); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 1.0, 0.85); g.add(barrel);
  const hole = mesh(G.cyl(0.22, 0.22, 0.05, 10), 0x0a0a0a); hole.rotation.x = Math.PI / 2; hole.position.set(0, 1.0, 1.31); g.add(hole);
  for (const s of [-1, 1]) {
    const e = mesh(G.box(0.16, 0.2, 0.05), 0xffffff); e.position.set(s * 0.28, 1.45, 0.62); g.add(e);
    const br = mesh(G.box(0.3, 0.07, 0.05), 0x111111); br.position.set(s * 0.28, 1.6, 0.6); br.rotation.z = s * 0.4; g.add(br);
    const foot = mesh(G.box(0.45, 0.22, 0.6), iron); foot.position.set(s * 0.35, 0.12, 0.1); g.add(foot); g.userData[s < 0 ? 'fl' : 'fr'] = foot;
  }
  const fuse1 = mesh(G.cyl(0.04, 0.04, 0.4), 0x5d4037); fuse1.position.set(-0.1, 1.95, 0); fuse1.rotation.z = 0.4; g.add(fuse1);
  const fuse2 = mesh(G.cyl(0.04, 0.04, 0.3), 0x5d4037); fuse2.position.set(-0.28, 2.2, 0); fuse2.rotation.z = -0.6; g.add(fuse2);
  const spark = new THREE.Mesh(G.sph(0.12, 6), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); spark.position.set(-0.36, 2.35, 0); g.add(spark); g.userData.spark = spark;
  return g;
}

// ---------- Money Muncher: big blocky wolf hauling a massive sack of cash ----------
function buildMuncher() {
  const g = new THREE.Group(); const fur = 0x9a9aa2, dark = 0x6e6e78;
  g.userData.limbs = [];
  const torso = mesh(G.box(1.8, 1.8, 1.2), dark); torso.position.y = 2.2; g.add(torso); g.userData.body = torso;
  // shaggy fur tufts
  for (let i = 0; i < 6; i++) { const t = mesh(G.cone(0.2, 0.6, 4), dark); t.position.set(-0.75 + i * 0.3, 1.2, 0.3); t.rotation.x = Math.PI; g.add(t); }
  const head = new THREE.Group(); head.position.set(0, 3.7, 0.3); g.add(head);
  const hb = mesh(G.box(1.6, 1.2, 1.3), fur); head.add(hb);
  const snout = mesh(G.box(0.9, 0.6, 0.9), fur); snout.position.set(0, -0.25, 1.0); head.add(snout);
  const nose = mesh(G.box(0.3, 0.2, 0.1), 0x111111); nose.position.set(0, -0.05, 1.46); head.add(nose);
  const grin = mesh(G.box(0.7, 0.08, 0.05), 0x111111); grin.position.set(0, -0.42, 1.46); grin.rotation.z = -0.12; head.add(grin);
  const fang = mesh(G.cone(0.08, 0.25, 4), 0xffffff); fang.rotation.x = Math.PI; fang.position.set(0.25, -0.55, 1.42); head.add(fang);
  for (const s of [-1, 1]) {
    const ear = mesh(G.cone(0.3, 0.8, 4), fur); ear.position.set(s * 0.5, 0.95, -0.1); head.add(ear);
    const eye = mesh(G.box(0.3, 0.07, 0.05), 0x111111); eye.position.set(s * 0.38, 0.22, 0.66); eye.rotation.z = s * -0.3; head.add(eye); // happy closed eyes
  }
  g.userData.head = head; head.userData.hatY = 0.6;
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 1.05, 2.9, 0);
    const a = mesh(G.box(0.45, 1.5, 0.45), dark); a.position.y = -0.7; arm.add(a);
    for (let k = -1; k <= 1; k++) { const c = mesh(G.cone(0.08, 0.35, 4), 0xeeeeee); c.position.set(k * 0.13, -1.55, 0.1); c.rotation.x = Math.PI; arm.add(c); }
    g.add(arm); g.userData.limbs.push({ o: arm, phase: s > 0 ? 0 : Math.PI, axis: 'x', amp: 0.8 });
    const leg = new THREE.Group(); leg.position.set(s * 0.5, 1.4, 0);
    const l = mesh(G.box(0.55, 1.1, 0.55), dark); l.position.y = -0.6; leg.add(l);
    const ft = mesh(G.box(0.8, 0.3, 1.1), fur); ft.position.set(s * 0.1, -1.2, 0.2); leg.add(ft);
    g.add(leg); g.userData.limbs.push({ o: leg, phase: s > 0 ? Math.PI : 0, axis: 'x', amp: 0.7 });
  }
  // THE BAG
  const bag = new THREE.Group(); bag.position.set(0.3, 3.4, -1.5); g.add(bag);
  const sack = mesh(G.sph(1.55, 10), 0xc8a165); sack.scale.set(1, 1.1, 0.95); bag.add(sack);
  const knot = mesh(G.cone(0.5, 0.8, 6), 0xb08850); knot.position.set(0, 1.75, 0); bag.add(knot);
  const strap = mesh(G.box(0.2, 0.2, 1.4), 0x6d4c41); strap.position.set(0, 1.6, 0.9); strap.rotation.x = 0.6; bag.add(strap);
  const sign = canvasPlane(1.4, 1.4, (c, w, h) => { c.fillStyle = '#2e7d32'; c.font = 'bold 120px sans-serif'; c.textAlign = 'center'; c.fillText('$', w / 2, h * 0.82); }, 128, 128);
  sign.rotation.y = Math.PI; sign.position.set(0, 0.1, -1.49); bag.add(sign);
  g.userData.bag = bag;
  return g;
}

// ---------- Town services (identical on every planet) ----------
function serviceShell(wallColor, roofColor) {
  const g = new THREE.Group();
  const w = mesh(G.box(7, 4.5, 6), wallColor); w.position.y = 2.25; g.add(w);
  const roof = mesh(G.cone(5.6, 2.4, 4), roofColor); roof.rotation.y = Math.PI / 4; roof.position.y = 5.7; g.add(roof);
  const door = mesh(G.box(1.5, 2.4, 0.2), 0x4e342e); door.position.set(0, 1.2, 3.05); g.add(door);
  g.userData.radius = 4.6;
  return g;
}
function buildShopBuilding() {
  const g = serviceShell(0xfff3e0, 0x6d4c41);
  for (let i = 0; i < 8; i++) { const s = mesh(G.box(0.7, 0.1, 1.8), i % 2 ? 0xffffff : 0x1e88e5); s.position.set(-2.45 + i * 0.7, 3.3, 3.7); s.rotation.x = 0.38; g.add(s); }
  const sign = canvasPlane(4.2, 1.2, (c, w, h) => { c.fillStyle = '#1e88e5'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc107'; c.font = 'bold 82px sans-serif'; c.textAlign = 'center'; c.fillText('$ SHOP', w / 2, h * 0.75); }, 320, 96);
  sign.position.set(0, 4.15, 3.02); g.add(sign);
  const win = mesh(G.box(1.4, 1, 0.1), 0x81d4fa); win.position.set(2.2, 1.8, 3.02); g.add(win);
  const win2 = mesh(G.box(1.4, 1, 0.1), 0x81d4fa); win2.position.set(-2.2, 1.8, 3.02); g.add(win2);
  return g;
}
function buildClinic() {
  const g = serviceShell(0xfafafa, 0xcfd8dc);
  const plus = (s) => { const p = new THREE.Group(); const a = mesh(G.box(1.8 * s, 0.6 * s, 0.15), 0xe53935, { emissive: 0x440000 }); const b = mesh(G.box(0.6 * s, 1.8 * s, 0.15), 0xe53935, { emissive: 0x440000 }); p.add(a, b); return p; };
  const front = plus(1); front.position.set(0, 3.4, 3.05); g.add(front);
  for (const s of [-1, 1]) { const side = plus(0.8); side.rotation.y = s * Math.PI / 2; side.position.set(s * 3.55, 3, 0); g.add(side); }
  const top = plus(1.1); top.rotation.x = -Math.PI / 2; top.position.set(0, 7.0, 0); top.visible = false; g.add(top);
  return g;
}

// ---------- Extra hats (chest-only loot) ----------
const _buildHatBase = buildHat;
buildHat = function (id) {
  const g = new THREE.Group();
  if (id === 'hat_pirate') {
    const b = mesh(G.cyl(0.55, 0.6, 0.35, 3), 0x212121); b.rotation.y = Math.PI; b.position.y = 0.17; g.add(b);
    const skull = mesh(G.box(0.18, 0.18, 0.05), 0xffffff); skull.position.set(0, 0.2, 0.32); g.add(skull);
    return g;
  }
  if (id === 'hat_halo') {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 20), mat(0xffeb3b, { emissive: 0xaa8800 })); t.rotation.x = Math.PI / 2; t.position.y = 0.45; g.add(t); return g;
  }
  if (id === 'hat_viking') {
    const cap = mesh(G.sph(0.45, 10), 0x90a4ae); cap.scale.y = 0.6; g.add(cap);
    for (const s of [-1, 1]) { const h = mesh(G.cone(0.12, 0.6, 6), 0xfff8e1); h.position.set(s * 0.5, 0.25, 0); h.rotation.z = -s * 1.0; g.add(h); }
    return g;
  }
  return _buildHatBase(id);
};

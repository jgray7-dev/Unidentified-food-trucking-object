// ===================== REVISION 4 MODELS: upgrade looks, shop & house interiors, burrows =====================
const TIER_COLORS = [0x90a4ae, 0xcfd8dc, 0x42a5f5, 0xffb300, 0xab47bc];

// ---------- Weapons visibly change with each upgrade tier ----------
const _buildWeaponBase = buildWeaponModel;
buildWeaponModel = function (id, skinId = 'classic', lv = 0) {
  const g = _buildWeaponBase(id, skinId, lv);
  if (id === 'bomb' || lv <= 0) return g;
  const glow = GUN_COLORS[Math.min(lv, GUN_COLORS.length - 1)];
  const sk = WEAPON_SKINS.find(s => s.id === skinId) || WEAPON_SKINS[0];
  const box = (w, h, d, c, x, y, z, opts) => { const m = mesh(G.box(w, h, d), c, opts); m.position.set(x, y, z); g.add(m); return m; };
  const coil = (r, x, y, z) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 6, 14), mat(glow, { emissive: glow })); t.position.set(x, y, z); g.add(t); };
  const A = { // where attachments go on each weapon
    raygun:  { w: 0.2, top: 0.16, z: 0, barrel: -0.47, br: 0.06 },
    blunder: { w: 0.3, top: 0.22, z: 0, barrel: -0.5, br: 0.1 },
    sniper:  { w: 0.12, top: 0.1, z: -0.05, barrel: -0.6, br: 0.05 },
  }[id];
  if (id === 'machete') {
    if (lv >= 1) for (let k = 0; k < 5; k++) box(0.02, 0.05, 0.05, 0xb0bec5, 0, 0.14, -0.2 - k * 0.12).rotation.x = 0.8; // serrated spine
    if (lv >= 2) box(0.03, 0.025, 0.78, glow, 0, -0.025, -0.46, { emissive: glow });                                     // glowing edge
    if (lv >= 3) { box(0.1, 0.1, 0.06, glow, 0, 0, 0.29, { emissive: glow }); coil(0.06, 0, 0, 0.12); }                   // energy pommel
    return g;
  }
  if (lv >= 1) for (const sx of [-1, 1]) box(0.015, 0.03, 0.22, sk.accent, sx * (A.w / 2 + 0.008), A.top - 0.05, A.z + 0.05); // trim stripes
  if (lv >= 2) { box(0.05, 0.03, 0.3, 0x263238, 0, A.top + 0.01, A.z); box(0.05, 0.06, 0.05, glow, 0, A.top + 0.05, A.z - 0.1, { emissive: glow }); } // top rail + sight
  if (lv >= 3) { coil(A.br, 0, 0.04, A.barrel + 0.05); coil(A.br, 0, 0.04, A.barrel - 0.05); }                                // energy coils
  if (lv >= 4) { box(0.02, 0.2, 0.02, sk.accent, 0.06, A.top + 0.1, A.z + 0.15); box(0.04, 0.04, 0.04, glow, 0.06, A.top + 0.22, A.z + 0.15, { emissive: glow }); for (const sx of [-1, 1]) box(0.04, 0.12, 0.2, sk.body, sx * (A.w / 2 + 0.03), A.top - 0.08, A.z - 0.15); } // antenna + side fins
  return g;
};

// ---------- Shop display models for non-weapon upgrades (lv = tier being sold, 1-based) ----------
function buildUpgradeModel(id, lv) {
  const g = new THREE.Group(), c = TIER_COLORS[clamp(lv, 0, 4)];
  const box = (w, h, d, col, x, y, z, opts) => { const m = mesh(G.box(w, h, d), col, opts); m.position.set(x, y, z); g.add(m); return m; };
  switch (id) {
    case 'grill':
      box(0.8, 0.4, 0.5, c, 0, 0.2, 0);
      for (let k = 0; k <= Math.min(lv, 3); k++) { const b = mesh(G.cyl(0.08, 0.08, 0.03, 10), 0xff3d00, { emissive: 0xff3d00 }); b.position.set(-0.27 + k * 0.18, 0.42, 0); g.add(b); }
      break;
    case 'sign': {
      const s = canvasPlane(0.8, 0.3, (cx, w, h) => { cx.fillStyle = '#111'; cx.fillRect(0, 0, w, h); cx.fillStyle = hex(c); cx.font = 'bold 70px sans-serif'; cx.textAlign = 'center'; cx.fillText('OPEN', w / 2, h * 0.78); }, 256, 96);
      s.material.emissive = new THREE.Color(c).multiplyScalar(0.4); s.position.y = 0.35; g.add(s);
      box(0.06, 0.2, 0.06, 0x455a64, 0, 0.1, 0);
      break;
    }
    case 'boots':
      for (const sx of [-1, 1]) {
        box(0.18, 0.28, 0.2, c, sx * 0.14, 0.18, 0); box(0.2, 0.08, 0.34, 0x37474f, sx * 0.14, 0.04, 0.06);
        if (lv >= 2) { const n = mesh(G.cyl(0.05, 0.07, 0.12, 8), 0x263238); n.position.set(sx * 0.14, 0.2, -0.13); n.rotation.x = Math.PI / 2; g.add(n); const f = mesh(G.cone(0.05, 0.14, 6), 0x40c4ff, { emissive: 0x40c4ff }); f.position.set(sx * 0.14, 0.2, -0.24); f.rotation.x = -Math.PI / 2; g.add(f); }
        if (lv >= 3) box(0.03, 0.14, 0.12, c, sx * 0.25, 0.25, -0.05);
      }
      break;
    case 'thrust': {
      const n = mesh(G.cyl(0.12, 0.22, 0.4, 12), c); n.position.y = 0.25; g.add(n);
      const fl = mesh(G.cone(0.16, 0.3, 10), 0x40c4ff, { emissive: 0x40c4ff }); fl.rotation.x = Math.PI; fl.position.y = -0.08; g.add(fl);
      for (let k = 0; k < lv + 1; k++) { const a = k / (lv + 1) * Math.PI * 2; const f = mesh(G.box(0.03, 0.22, 0.12), 0x455a64); f.position.set(Math.cos(a) * 0.18, 0.3, Math.sin(a) * 0.18); f.rotation.y = -a; g.add(f); }
      break;
    }
    case 'armor':
      box(0.5, 0.55, 0.28, c, 0, 0.35, 0, lv >= 4 ? { emissive: 0x4a148c } : undefined);
      for (const sx of [-1, 1]) box(0.2, 0.12, 0.3, c, sx * 0.32, 0.6, 0);
      if (lv >= 2) box(0.16, 0.16, 0.05, TIER_COLORS[Math.min(lv + 1, 4)], 0, 0.42, 0.15, { emissive: 0x111111 });
      break;
    case 'radar': {
      box(0.05, 0.5, 0.05, 0x90a4ae, 0, 0.25, 0);
      const dish = mesh(new THREE.SphereGeometry(0.28, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3), 0xeceff1, { side: THREE.DoubleSide }); dish.rotation.x = -Math.PI / 2 - 0.5; dish.position.y = 0.55; g.add(dish);
      const l = mesh(G.sph(0.04, 6), 0xff1744, { emissive: 0xff1744 }); l.position.set(0, 0.62, 0.08); g.add(l);
      break;
    }
  }
  return g;
}
function paintCanModel(color) {
  const g = new THREE.Group(); const can = mesh(G.cyl(0.18, 0.18, 0.36, 12), 0xb0bec5); can.position.y = 0.18; g.add(can);
  const lab = mesh(G.cyl(0.185, 0.185, 0.2, 12), color); lab.position.y = 0.18; g.add(lab);
  const drip = mesh(G.cyl(0.19, 0.19, 0.03, 12), color); drip.position.y = 0.37; g.add(drip); return g;
}
function soldOutSign(text = 'SOLD OUT', color = '#e53935') {
  const s = canvasPlane(0.6, 0.26, (c, w, h) => { c.fillStyle = '#fff8e1'; c.fillRect(0, 0, w, h); c.strokeStyle = color; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = color; c.font = `bold ${text.length > 9 ? 40 : 54}px sans-serif`; c.textAlign = 'center'; c.fillText(text, w / 2, h * 0.68); }, 256, 110);
  s.position.y = 0.16; return s;
}

// ---------- Upgrades you can see in the world: UFO thrusters/radar/sign/stove, player armor & boots ----------
function applyUfoUpgrades() {
  if (!U.obj) return; const u = U.obj.userData;
  if (u.upg) U.obj.remove(u.upg); const g = new THREE.Group(); U.obj.add(g); u.upg = g;
  const th = tier('thrust');
  for (let k = 0; k < th * 2; k++) { // thruster pods around the back of the rim
    const a = Math.PI + (k - (th * 2 - 1) / 2) * 0.32; const pod = buildUpgradeModel('thrust', th); pod.scale.setScalar(1.6); pod.rotation.x = Math.PI; pod.position.copy(polarPt(a, 6.6, -1.4)); g.add(pod);
  }
  if (tier('radar')) { const r = buildUpgradeModel('radar', 1); r.scale.setScalar(2.2); r.position.copy(polarPt(2.6, 4.4, 2.6)); g.add(r); }
  const st = tier('sign'); // the OPEN sign changes colour, and gets a hologram ring at higher tiers
  const sc = ['#ff4081', '#18ffff', '#76ff03', '#ffd600', '#e040fb'][st];
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const cx = cv.getContext('2d'); cx.fillStyle = '#111'; cx.fillRect(0, 0, 256, 96); cx.fillStyle = sc; cx.font = 'bold 64px sans-serif'; cx.textAlign = 'center'; cx.fillText('OPEN', 128, 72);
  u.sign.material.map = new THREE.CanvasTexture(cv); u.sign.material.needsUpdate = true;
  if (st >= 2) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 30), new THREE.MeshBasicMaterial({ color: sc, transparent: true, opacity: 0.6 })); ring.position.copy(u.sign.position); ring.rotation.x = -0.45; ring.visible = u.sign.visible; g.add(ring); u.signRing = ring; } else u.signRing = null;
  const stove = u.stations.find(s => s.kind === 'stove'); const gt = tier('grill');
  if (stove) {
    if (stove.obj.userData.plate) { stove.obj.remove(stove.obj.userData.plate); stove.obj.userData.plate = null; }
    if (gt) { // a coloured trim band + a row of pilot flames per grill tier
      const plate = mesh(G.box(stove.def.w + 0.1, 0.12, 1.1), TIER_COLORS[gt]); plate.position.set(0, 0.95, 0); stove.obj.add(plate); stove.obj.userData.plate = plate;
      for (let k = 0; k < gt; k++) { const fl = mesh(G.cone(0.08, 0.2, 6), 0xff6d00, { emissive: 0xff3d00 }); fl.position.set(-1.0 + k * 0.25, 0.15, 0.45); plate.add(fl); }
    }
  }
}
function decoratePlayer(m) { // armor + boots show up on your alien
  const at = tier('armor'), bt = tier('boots');
  if (at) { const plate = buildUpgradeModel('armor', at); plate.scale.set(1.15, 0.85, 2.1); plate.position.set(0, 0.66, 0); m.add(plate); }
  if (bt) { const b = buildUpgradeModel('boots', bt); b.scale.setScalar(0.9); b.position.set(0, -0.02, 0); m.add(b); }
  return m;
}

// ---------- Burrow holes (bait them to lure Hopplets out) ----------
function buildBurrow() {
  const g = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.8, 14), mat(0x1a0f08)); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.06; g.add(hole);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.22, 6, 14), mat(0xa1704a)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; g.add(rim);
  for (let i = 0; i < 5; i++) { const p = mesh(G.box(0.25, 0.2, 0.25), 0xc68b59); const a = i * 1.3; p.position.set(Math.cos(a) * 1.25, 0.1, Math.sin(a) * 1.25); p.rotation.y = a; g.add(p); }
  const bait = new THREE.Group(); bait.position.set(0, 0.15, 1.6); bait.visible = false; g.add(bait); g.userData.bait = bait;
  return g;
}

// ---------- Interiors: same room kit for shops and homes, styled per race ----------
const INTERIOR_STYLE = {
  splashiest: { wall: 0xb3e5fc, floor: 0x4fc3f7, trim: 0x0277bd, accent: 0xff8a80 },
  flingling:  { wall: 0xffe0b2, floor: 0xd7a46a, trim: 0xe64a19, accent: 0x7cb342 },
  robonian:   { wall: 0x90a4ae, floor: 0x546e7a, trim: 0x263238, accent: 0xffeb3b },
  camflon:    { wall: 0xede7f6, floor: 0x9575cd, trim: 0x4527a0, accent: 0xf48fb1 },
  shefusian:  { wall: 0xe8f5e9, floor: 0x81c784, trim: 0x2e7d32, accent: 0xffca28 },
};
function buildRoomShell(g, w, d, style, walls) { // floor, walls (as colliders), ceiling, light, exit door on +z
  const H = 4.2, sx = w / 2, sz = d / 2;
  const fl = mesh(G.box(w, 0.2, d), style.floor); fl.position.y = -0.1; g.add(fl);
  const ce = mesh(G.box(w + 1, 0.3, d + 1), style.trim); ce.position.y = H + 0.15; g.add(ce);
  const wall = (x1, x2, z1, z2) => { const m = mesh(G.box(x2 - x1, H, z2 - z1), style.wall); m.position.set((x1 + x2) / 2, H / 2, (z1 + z2) / 2); g.add(m); walls.push({ x1, x2, z1, z2, on: true }); };
  wall(-sx - 0.4, -sx, -sz, sz); wall(sx, sx + 0.4, -sz, sz); wall(-sx, sx, -sz - 0.4, -sz); wall(-sx, sx, sz, sz + 0.4);
  const base = mesh(G.box(w, 0.25, 0.06), style.trim); base.position.set(0, 0.12, -sz + 0.04); g.add(base);
  const door = mesh(G.box(1.6, 2.6, 0.15), 0x4e342e); door.position.set(0, 1.3, sz - 0.1); g.add(door);
  const knob = mesh(G.sph(0.07, 6), 0xffc107); knob.position.set(0.55, 1.3, sz - 0.2); g.add(knob);
  const L = new THREE.PointLight(0xfff3e0, 1.2, Math.max(w, d) * 2.2, 1.1); L.position.set(0, H - 0.6, 0); g.add(L);
  const lamp = mesh(G.sph(0.3, 10), 0xfff59d, { emissive: 0xfff59d }); lamp.position.set(0, H - 0.3, 0); g.add(lamp);
  return { door: new THREE.Vector3(0, 0, sz - 0.9), spawn: new THREE.Vector3(0, 0, sz - 1.8) };
}
// Shop: shelves on three walls, counter + shopkeeper at the back. Returns shelf slots (local positions + facing).
function buildShopInterior(g, race, walls) {
  const st = INTERIOR_STYLE[race] || INTERIOR_STYLE.shefusian, W_ = 17, D_ = 13;
  const shell = buildRoomShell(g, W_, D_, st, walls);
  const slots = [];
  const unit = (x, z, rotY) => { // 3.4 wide, 3 shelf levels, 3 items each
    const u = new THREE.Group(); u.position.set(x, 0, z); u.rotation.y = rotY; g.add(u);
    const back = mesh(G.box(3.4, 2.8, 0.1), st.trim); back.position.set(0, 1.4, -0.35); u.add(back);
    for (const sx of [-1.65, 1.65]) { const side = mesh(G.box(0.08, 2.8, 0.8), st.trim); side.position.set(sx, 1.4, 0); u.add(side); }
    [0.45, 1.25, 2.05].forEach(y => { const sh = mesh(G.box(3.3, 0.07, 0.75), 0xd7ccc8); sh.position.set(0, y, 0); u.add(sh);
      for (const ix of [-1.05, 0, 1.05]) { const p = new THREE.Vector3(ix, y + 0.04, 0.05); slots.push({ local: p, unit: u }); } });
    const c = Math.cos(rotY), s = Math.sin(rotY); // collider (axis aligned enough: units sit on walls)
    const hw = Math.abs(c) * 1.7 + Math.abs(s) * 0.45, hd = Math.abs(s) * 1.7 + Math.abs(c) * 0.45;
    walls.push({ x1: x - hw, x2: x + hw, z1: z - hd, z2: z + hd, on: true });
  };
  unit(-W_ / 2 + 0.5, -3.0, Math.PI / 2); unit(-W_ / 2 + 0.5, 1.2, Math.PI / 2); unit(-W_ / 2 + 0.5, 4.6, Math.PI / 2);
  unit(W_ / 2 - 0.5, -3.0, -Math.PI / 2); unit(W_ / 2 - 0.5, 1.2, -Math.PI / 2); unit(W_ / 2 - 0.5, 4.6, -Math.PI / 2);
  unit(-5.2, -D_ / 2 + 0.5, 0); unit(5.2, -D_ / 2 + 0.5, 0);
  // counter + register
  const counter = mesh(G.box(4.2, 1.1, 1.0), st.trim); counter.position.set(0, 0.55, -3.6); g.add(counter);
  const top = mesh(G.box(4.4, 0.08, 1.2), 0xfff8e1); top.position.set(0, 1.12, -3.6); g.add(top);
  const reg = mesh(G.box(0.5, 0.35, 0.4), 0x37474f); reg.position.set(1.2, 1.33, -3.6); g.add(reg);
  walls.push({ x1: -2.1, x2: 2.1, z1: -4.1, z2: -3.1, on: true });
  const banner = canvasPlane(5, 1, (c, w, h) => { c.fillStyle = hex(st.trim); c.fillRect(0, 0, w, h); c.fillStyle = '#ffc107'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.fillText('$ GENERAL STORE $', w / 2, h * 0.72); }, 640, 128);
  banner.position.set(0, 3.5, -D_ / 2 + 0.1); g.add(banner);
  const rug = mesh(G.box(5, 0.02, 7), st.accent); rug.position.set(0, 0.01, 1.2); g.add(rug);
  return Object.assign(shell, { slots, keeper: new THREE.Vector3(0, 0, -4.8), counterFront: new THREE.Vector3(0, 0, -2.4) });
}
// Homes: furniture that fits each race. Returns spots for an optional chest / resident.
function buildHouseInterior(g, race, walls, rnd) {
  const st = INTERIOR_STYLE[race] || INTERIOR_STYLE.shefusian, W_ = 10, D_ = 8;
  const shell = buildRoomShell(g, W_, D_, st, walls);
  const add = (geo, col, x, y, z, collide, opts) => { const m = mesh(geo, col, opts); m.position.set(x, y, z); g.add(m); if (collide) walls.push({ x1: x - collide[0], x2: x + collide[0], z1: z - collide[1], z2: z + collide[1], on: true }); return m; };
  switch (race) {
    case 'splashiest':
      add(G.cyl(2.2, 2.2, 0.03, 20), st.accent, 0, 0.02, 0);
      add(new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x81d4fa, -3.3, 0, -2.4, [1.2, 1.2]);   // bubble bed
      add(G.cyl(0.6, 0.6, 0.8, 14), 0x0288d1, 3.2, 0.4, -2.6, [0.6, 0.6]);
      add(new THREE.SphereGeometry(0.45, 12, 8), 0x4fc3f7, 3.2, 1.2, -2.6, null, { transparent: true, opacity: 0.5 }); // fishbowl
      add(G.cone(0.3, 0.8, 8), 0xffccbc, -3.8, 0.4, 2.5);
      break;
    case 'flingling':
      add(G.cone(2.0, 0.03, 3), st.accent, 0, 0.02, 0);
      add(G.box(2.2, 0.5, 1.4), 0xffab91, -3.3, 0.25, -2.6, [1.1, 0.7]); add(G.cone(0.8, 1.4, 3), st.trim, -3.3, 1.2, -3.2);  // pointy bed
      add(G.cone(0.9, 0.9, 3), 0xd84315, 2.6, 0.45, -1.5, [0.7, 0.7]);  // triangle table
      add(G.box(0.6, 0.5, 0.6), 0xbf6b3b, 3.8, 0.25, 2.6); add(G.cyl(0.2, 0.25, 1.0, 8), 0x7cb342, 3.8, 1.0, 2.6);
      break;
    case 'robonian':
      add(G.box(1.2, 2.2, 0.8), 0x37474f, -3.8, 1.1, -2.9, [0.6, 0.4]); add(G.box(0.8, 0.5, 0.05), 0x76ff03, -3.8, 1.5, -2.48, null, { emissive: 0x336600 }); // charging station
      add(G.box(2.4, 0.9, 1.0), 0x78909c, 2.6, 0.45, -2.9, [1.2, 0.5]);  // workbench
      for (let k = 0; k < 3; k++) { const gr = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 5, 10), mat(0xffc107)); gr.position.set(2.0 + k * 0.5, 1.0, -2.9); gr.rotation.x = Math.PI / 2; g.add(gr); }
      add(G.cyl(0.3, 0.3, 0.8, 10), 0xfdd835, 3.8, 0.4, 2.6);
      add(G.box(2.2, 0.4, 1.2), 0x455a64, -3.3, 0.2, 1.8, [1.1, 0.6]);
      break;
    case 'camflon':
      add(G.box(3, 0.02, 3), st.accent, 0, 0.02, 0);
      add(G.box(1.2, 0.8, 1.2), 0x7e57c2, 1.6, 0.4, -1.0, [0.6, 0.6]); add(G.box(0.6, 0.5, 0.6), 0xb39ddb, 2.8, 0.25, -1.0); add(G.box(0.6, 0.5, 0.6), 0xb39ddb, 0.4, 0.25, -1.0);
      add(G.box(2.2, 0.6, 1.6), 0x9575cd, -3.3, 0.3, -2.6, [1.1, 0.8]);
      [[3.8, 0.35, -3.1], [3.8, 1.05, -3.1], [3.8, 1.75, -3.1], [3.1, 0.35, -3.1]].forEach(([x, y, z]) => add(G.box(0.7, 0.7, 0.7), 0xce93d8, x, y, z));
      break;
  }
  return Object.assign(shell, { chestSpot: new THREE.Vector3(rnd() < 0.5 ? -3.6 : 3.6, 0, 1.8), residentSpot: new THREE.Vector3(1.0, 0, -0.8) });
}

// ---------- Death burst: enemies shatter into cubes of their own colours ----------
const bursts = [];
function deathBurst(obj, parent) {
  obj.updateMatrixWorld(true);
  const pos = new THREE.Vector3(); obj.getWorldPosition(pos);
  const cols = []; obj.traverse(o => { if (o.isMesh && o.material && o.material.color && !o.userData.eye) cols.push(o.material.color.getHex()); });
  if (!cols.length) cols.push(0x888888);
  const box3 = new THREE.Box3().setFromObject(obj); const size = box3.getSize(new THREE.Vector3()); const s = clamp(Math.max(size.x, size.y, size.z), 0.6, 4);
  const center = box3.getCenter(new THREE.Vector3());
  const n = Math.round(10 + s * 4);
  for (let i = 0; i < n; i++) {
    const c = mesh(G.box(1, 1, 1), cols[i % cols.length]); const sz = s * (0.08 + Math.random() * 0.1); c.scale.setScalar(sz);
    c.position.set(center.x + (Math.random() - 0.5) * size.x * 0.6, center.y + (Math.random() - 0.5) * size.y * 0.6, center.z + (Math.random() - 0.5) * size.z * 0.6);
    parent.add(c);
    const v = new THREE.Vector3((Math.random() - 0.5) * 9, 3 + Math.random() * 7, (Math.random() - 0.5) * 9);
    bursts.push({ m: c, v, spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8), t: 0, life: 1.4 + Math.random() * 0.8, sz, parent });
  }
  beep(240, 0.18, 'square', 0.06, -180);
}
function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i]; b.t += dt; b.v.y -= 22 * dt; b.m.position.addScaledVector(b.v, dt);
    b.m.rotation.x += b.spin.x * dt; b.m.rotation.y += b.spin.y * dt;
    const g = (D ? 0 : W.H(b.m.position.x, b.m.position.z)) + b.sz / 2;
    if (b.m.position.y < g) { b.m.position.y = g; b.v.y *= -0.35; b.v.x *= 0.6; b.v.z *= 0.6; b.spin.multiplyScalar(0.6); }
    const f = b.t / b.life; if (f > 0.6) b.m.scale.setScalar(b.sz * (1 - (f - 0.6) / 0.4));
    if (b.t >= b.life) { b.parent.remove(b.m); bursts.splice(i, 1); }
  }
}

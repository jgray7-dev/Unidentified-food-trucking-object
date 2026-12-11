// ===================== REVISION 3 MODELS: weapons, medic counter, rubble, vines, scorch =====================
// Weapons point down -z with the grip at the origin. userData.muzzle = where shots come out.
function buildWeaponModel(id, skinId = 'classic', lv = 0) {
  const sk = WEAPON_SKINS.find(s => s.id === skinId) || WEAPON_SKINS[0];
  const glow = GUN_COLORS[Math.min(lv, GUN_COLORS.length - 1)];
  const B = sk.body, A = sk.accent, g = new THREE.Group();
  const box = (w, h, d, c, x, y, z, opts) => { const m = mesh(G.box(w, h, d), c, opts); m.position.set(x, y, z); g.add(m); return m; };
  const cylZ = (r, len, c, x, y, z, opts) => { const m = mesh(G.cyl(r, r, len, 10), c, opts); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; };
  const glowSlot = (len, w, y, z) => { for (const sx of [-1, 1]) box(0.02, 0.05, len, glow, sx * w, y, z, { emissive: glow }); };
  switch (id) {
    case 'raygun': // boxy body with a glowing slot, grip at the back, barrel with two fins and a muzzle block
      box(0.2, 0.22, 0.5, B, 0, 0.04, 0); glowSlot(0.3, 0.101, 0.08, 0.02);
      box(0.11, 0.26, 0.13, A, 0, -0.18, 0.15);
      box(0.13, 0.13, 0.1, B, 0, 0.04, -0.3);
      cylZ(0.035, 0.34, A, 0, 0.04, -0.47);
      for (const z of [-0.41, -0.5]) box(0.03, 0.22, 0.03, B, 0, 0.04, z);
      box(0.09, 0.09, 0.08, glow, 0, 0.04, -0.66, { emissive: glow });
      g.userData.muzzle = new THREE.Vector3(0, 0.04, -0.7);
      break;
    case 'blunder': // big body, grip, flared front plate with three emitter prongs
      box(0.3, 0.3, 0.6, B, 0, 0.06, 0); glowSlot(0.32, 0.151, 0.12, 0);
      box(0.13, 0.3, 0.15, A, 0, -0.2, 0.12);
      box(0.06, 0.5, 0.42, A, 0, 0.06, -0.34);
      for (const y of [-0.13, 0.06, 0.25]) { box(0.08, 0.06, 0.1, B, 0, y, -0.58); box(0.09, 0.07, 0.05, glow, 0, y, -0.65, { emissive: glow }); }
      g.userData.muzzle = new THREE.Vector3(0, 0.06, -0.7);
      break;
    case 'sniper': // stock with a slot, scope on top, long barrel with a ring near the muzzle
      box(0.12, 0.17, 0.38, B, 0, -0.02, 0.36); glowSlot(0.18, 0.061, 0.0, 0.36);
      box(0.12, 0.14, 0.45, B, 0, 0.02, -0.02);
      box(0.09, 0.2, 0.1, A, 0, -0.14, 0.12);
      cylZ(0.055, 0.34, A, 0, 0.15, 0.0); cylZ(0.065, 0.04, glow, 0, 0.15, -0.17, { emissive: glow });
      cylZ(0.03, 0.85, A, 0, 0.03, -0.66);
      box(0.03, 0.14, 0.03, B, 0, 0.03, -0.93);
      box(0.05, 0.05, 0.06, glow, 0, 0.03, -1.1, { emissive: glow });
      g.userData.muzzle = new THREE.Vector3(0, 0.03, -1.14);
      break;
    case 'machete': { // wrapped handle, guard, long blade with a curved back tip and a hole
      const blade = new THREE.Color(0xdfe6ea).lerp(new THREE.Color(B), sk.id === 'classic' ? 0 : 0.45).getHex();
      box(0.07, 0.08, 0.3, sk.id === 'classic' ? 0x4e342e : B, 0, 0, 0.12);
      for (const z of [0.05, 0.18]) box(0.085, 0.095, 0.03, A, 0, 0, z);
      box(0.06, 0.18, 0.05, A, 0, 0.03, -0.04);
      box(0.025, 0.15, 0.8, blade, 0, 0.05, -0.46, { emissive: lv >= 2 ? glow : 0x000000, emissiveIntensity: 0.25 });
      const tip = box(0.025, 0.15, 0.22, blade, 0, 0.09, -0.9); tip.rotation.x = -0.45;
      box(0.03, 0.035, 0.035, 0x222222, 0, 0.09, -0.76);
      g.userData.muzzle = new THREE.Vector3(0, 0.05, -0.9);
      break;
    }
    case 'bomb': {
      box(0.32, 0.3, 0.3, 0x263238, 0, 0, 0);
      const face = canvasPlane(0.28, 0.26, (c, w, h) => { c.fillStyle = '#eceff1'; c.beginPath(); c.moveTo(w * 0.2, h * 0.15); c.lineTo(w * 0.8, h * 0.15); c.lineTo(w * 0.8, h * 0.62); c.lineTo(w * 0.66, h * 0.62); c.lineTo(w * 0.66, h * 0.88); c.lineTo(w * 0.34, h * 0.88); c.lineTo(w * 0.34, h * 0.62); c.lineTo(w * 0.2, h * 0.62); c.fill(); c.fillStyle = '#263238'; c.beginPath(); c.ellipse(w * 0.36, h * 0.38, w * 0.1, h * 0.08, 0.3, 0, 7); c.ellipse(w * 0.64, h * 0.38, w * 0.1, h * 0.08, -0.3, 0, 7); c.fill(); }, 128, 128);
      face.position.set(0, 0, 0.152); g.add(face);
      box(0.16, 0.07, 0.16, 0x455a64, 0, 0.18, 0);
      const fuse = mesh(G.cyl(0.015, 0.015, 0.12), 0x8d6e63); fuse.position.set(0, 0.27, 0); g.add(fuse);
      const spark = new THREE.Mesh(G.sph(0.045, 6), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); spark.position.set(0, 0.34, 0); g.add(spark); g.userData.spark = spark;
      g.userData.muzzle = new THREE.Vector3(0, 0.2, -0.2);
      break;
    }
  }
  return g;
}

// ---------- Medic: same building, now with a counter window staffed by a local ----------
function buildClinicV2(race) {
  const g = new THREE.Group(); const wall = 0xfafafa;
  const box = (w, h, d, c, x, y, z, opts) => { const m = mesh(G.box(w, h, d), c, opts); m.position.set(x, y, z); g.add(m); return m; };
  box(7, 4.5, 0.3, wall, 0, 2.25, -2.85);                 // back
  for (const sx of [-1, 1]) box(0.3, 4.5, 6, wall, sx * 3.35, 2.25, 0); // sides
  box(7, 1.3, 0.3, wall, 0, 0.65, 2.85);                  // front, below the window
  box(7, 1.2, 0.3, wall, 0, 3.9, 2.85);                   // front, above the window
  for (const sx of [-1, 1]) box(2.0, 2.0, 0.3, wall, sx * 2.5, 2.3, 2.85); // front pillars
  box(3.4, 0.12, 0.9, 0xe53935, 0, 1.34, 3.05);           // counter top
  box(6.6, 0.1, 5.6, 0xd7ccc8, 0, 0.05, 0);               // floor
  box(6.4, 0.1, 5.4, 0xfff59d, 0, 4.4, 0, { emissive: 0x777755 }); // ceiling light panel
  const roof = mesh(G.cone(5.6, 2.4, 4), 0xcfd8dc); roof.rotation.y = Math.PI / 4; roof.position.y = 5.7; g.add(roof);
  const plus = s => { const p = new THREE.Group(); p.add(mesh(G.box(1.8 * s, 0.6 * s, 0.15), 0xe53935, { emissive: 0x440000 }), mesh(G.box(0.6 * s, 1.8 * s, 0.15), 0xe53935, { emissive: 0x440000 })); return p; };
  const front = plus(0.55); front.position.set(0, 3.95, 3.05); g.add(front);
  for (const sx of [-1, 1]) { const side = plus(0.8); side.rotation.y = sx * Math.PI / 2; side.position.set(sx * 3.55, 3, 0); g.add(side); }
  // planet-specific detail behind the counter
  switch (race) {
    case 'splashiest': { // fish tank
      box(1.8, 0.8, 0.6, 0x546e7a, -1.2, 0.4, -2.3);
      const tank = new THREE.Mesh(G.box(1.8, 1.1, 0.6), new THREE.MeshLambertMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.55 })); tank.position.set(-1.2, 1.36, -2.3); g.add(tank);
      for (const [x, y] of [[-1.5, 1.4], [-0.9, 1.2]]) { const f = mesh(G.cone(0.09, 0.25, 4), 0xff7043); f.rotation.z = Math.PI / 2; f.position.set(x, y, -2.1); g.add(f); }
      box(1.2, 1.6, 0.1, 0x81d4fa, 1.5, 2.4, -2.66);
      break;
    }
    case 'flingling': { // potted cactus + triangle poster
      box(0.7, 0.6, 0.7, 0xbf6b3b, -1.6, 0.3, -2.2);
      const c = mesh(G.cyl(0.25, 0.28, 1.4, 8), 0x7cb342); c.position.set(-1.6, 1.3, -2.2); g.add(c);
      const arm = mesh(G.cyl(0.14, 0.14, 0.6, 8), 0x7cb342); arm.position.set(-1.3, 1.5, -2.2); g.add(arm);
      const tri = mesh(G.cone(0.8, 1.4, 3), 0xff8a80); tri.rotation.x = Math.PI / 2; tri.scale.z = 0.05; tri.position.set(1.4, 2.5, -2.66); g.add(tri);
      break;
    }
    case 'robonian': { // tool board + oil can
      box(2.2, 1.4, 0.08, 0x8d6e63, 1.2, 2.3, -2.66);
      for (let k = 0; k < 4; k++) box(0.08, 0.6, 0.06, 0xb0bec5, 0.5 + k * 0.45, 2.3, -2.6);
      const can = mesh(G.cyl(0.3, 0.3, 0.8, 10), 0xfdd835); can.position.set(-1.6, 0.45, -2.2); g.add(can);
      box(0.1, 0.3, 0.1, 0x424242, -1.6, 0.95, -2.2);
      break;
    }
    case 'camflon': { // stacked cubes
      [[-1.7, 0.35, 0], [-1.0, 0.35, 0], [-1.35, 1.05, 0], [1.5, 0.35, 1], [1.5, 1.05, 1]].forEach(([x, y, k]) => box(0.7, 0.7, 0.7, k ? 0xce93d8 : 0x9575cd, x, y, -2.25));
      break;
    }
  }
  g.userData.radius = 4.6; g.userData.box = { hw: 3.5, hd: 3.2 };
  return g;
}

// ---------- rubble (bomb it), vines (machete them), scorch marks ----------
function buildRubble(rnd = Math.random) {
  const g = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const s = 0.6 + rnd() * 1.3; const b = mesh(G.box(s, s * (0.6 + rnd() * 0.5), s), rnd() < 0.5 ? 0x8d8a85 : 0x6d5d4b);
    const a = rnd() * 6.28, r = rnd() * 1.8; b.position.set(Math.cos(a) * r, s * 0.35 + (i > 7 ? 0.9 : 0), Math.sin(a) * r); b.rotation.set(rnd(), rnd() * 3, rnd()); g.add(b);
  }
  return g;
}
function buildVines() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.85 + i * 0.03, 0.06, 5, 14), mat(i % 2 ? 0x2e7d32 : 0x43a047));
    t.position.y = 0.45 + (i - 2) * 0.18; t.rotation.set(Math.PI / 2 + (i - 2) * 0.25, 0, i * 0.7); g.add(t);
  }
  for (let i = 0; i < 10; i++) { const l = mesh(G.cone(0.14, 0.32, 3), 0x66bb6a); const a = i * 0.63; l.position.set(Math.cos(a) * 0.9, 0.3 + (i % 3) * 0.3, Math.sin(a) * 0.9); l.rotation.set(Math.random(), a, 1.2); g.add(l); }
  return g;
}
function buildScorch() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshBasicMaterial({ color: 0x0d0d0d, transparent: true, opacity: 0.85, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m;
}

// ===================== REVISION 2: WALK-IN UFO + KITCHEN MODELS (from Joseph's UFO sketch) =====================
// Local UFO coords: +z = serving window (front), y = 0 at the rim. Landed: bottom touches the ground.
const UFO_DIM = {
  floor: -1.5,          // interior floor height
  rFloor: 6.6,          // floor disc radius / where the ramp hinges
  rWalk: 4.55,          // how far from centre you can walk inside (stations line the wall)
  rOut: 7.95,           // keep-out radius for people outside
  doorPhi: Math.PI * 0.75, doorHalf: 0.24, // ramp door: back-right
  winHalf: 0.5,         // serving window: front, ±0.5 rad
  landH: 2.05,          // centre height above ground when landed
  rampLen: 3.0,
  station: 5.5,         // radius stations sit at
};
const polarPt = (phi, r, y) => new THREE.Vector3(Math.sin(phi) * r, y, Math.cos(phi) * r);

// Kitchen layout (angle in degrees around the room, 0 = window). Sketch: stove back, fryer left, sink right.
const STATIONS = [
  { kind: 'serve',    deg: 0,   w: 5.6, label: 'SERVING WINDOW' },
  { kind: 'board',    deg: 42,  w: 1.6, label: 'CUTTING BOARD' },
  { kind: 'sink',     deg: 88,  w: 1.6, label: 'SINK' },
  { kind: 'armory',   deg: 112, w: 1.2, label: 'ARMORY' },
  { kind: 'terminal', deg: 166, w: 0.9, label: 'SHIP COMPUTER' },
  { kind: 'stove',    deg: 196, w: 2.6, label: 'STOVE' },
  { kind: 'fridge',   deg: 236, w: 1.3, label: 'FRIDGE' },
  { kind: 'fryer',    deg: 270, w: 2.2, label: 'FRYER' },
  { kind: 'trash',    deg: 299, w: 0.7, label: 'TRASH' },
  { kind: 'assembly', deg: 322, w: 2.4, label: 'PLATING' },
];

function checkerTexture(a = '#f5f5f5', b = '#263238', n = 8) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); const s = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * s, j * s, s, s); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function labelSprite(text, scale = 0.24) { const s = textSprite(text, '#fff', 'rgba(20,12,40,.75)', scale); s.material.depthTest = true; return s; }

function buildUFO(paint = 0xb0bec5) {
  const g = new THREE.Group(); const V = (r, y) => new THREE.Vector2(r, y);
  const paintMat = new THREE.MeshLambertMaterial({ color: paint, flatShading: true, side: THREE.DoubleSide });
  const dp = UFO_DIM.doorPhi, dh = UFO_DIM.doorHalf, wh = UFO_DIM.winHalf, TAU = Math.PI * 2;
  const lathe = (pts, a0, a1, m = paintMat) => { const me = new THREE.Mesh(new THREE.LatheGeometry(pts, Math.max(3, Math.round((a1 - a0) / TAU * 56)), a0, a1 - a0), m); g.add(me); return me; };
  const hull = [];
  hull.push(lathe([V(0.01, -2.0), V(4.8, -2.0), V(6.6, -1.45)], 0, TAU));                 // underside
  hull.push(lathe([V(6.6, -1.45), V(7.4, -0.55)], dp + dh, dp - dh + TAU));               // lower lip (gap at the door)
  const wall = [V(7.4, -0.55), V(7.25, 0.6), V(6.9, 1.6), V(6.3, 2.3), V(5.2, 2.75)];
  hull.push(lathe(wall, wh, dp - dh));                                                     // walls, with gaps for window + door
  hull.push(lathe(wall, dp + dh, TAU - wh));
  hull.push(lathe([V(7.15, 0.9), V(6.9, 1.6), V(6.3, 2.3), V(5.2, 2.75)], dp - dh, dp + dh)); // door lintel
  hull.push(lathe([V(6.9, 1.6), V(6.3, 2.3), V(5.2, 2.75)], -wh, wh));                    // band above the window
  hull.push(lathe([V(5.2, 2.75), V(3.6, 2.95), V(2.3, 3.0)], 0, TAU));                    // roof
  g.userData.hullParts = hull;
  // rim with chase lights (skips the doorway)
  lathe([V(7.35, -0.72), V(7.62, -0.72), V(7.62, -0.38), V(7.35, -0.38), V(7.35, -0.72)], dp + dh, dp - dh + TAU, mat(0x37474f));
  const lights = [];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU; if (Math.abs(Math.atan2(Math.sin(a - dp), Math.cos(a - dp))) < dh + 0.1) continue;
    const l = new THREE.Mesh(G.sph(0.2, 6), new THREE.MeshBasicMaterial({ color: 0xffeb3b })); l.position.copy(polarPt(a, 7.64, -0.55)); g.add(l); lights.push(l);
  }
  g.userData.lights = lights;
  // interior: checkered diner floor, cockpit ceiling, ladder, warm light
  const floor = new THREE.Mesh(new THREE.CircleGeometry(UFO_DIM.rFloor + 0.05, 40), new THREE.MeshLambertMaterial({ map: checkerTexture() }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = UFO_DIM.floor; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), mat(0x37474f, { side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.0; g.add(ceil);
  for (const x of [-0.28, 0.28]) { const r = mesh(G.box(0.08, 4.5, 0.08), 0x90a4ae); r.position.set(x, 0.75, 0); g.add(r); }
  for (let y = -1.1; y < 3; y += 0.45) { const r = mesh(G.box(0.56, 0.06, 0.08), 0x90a4ae); r.position.set(0, y, 0); g.add(r); }
  const lamp = new THREE.PointLight(0xfff1d6, 1.1, 16, 1.3); lamp.position.set(0, 2.4, 0); g.add(lamp);
  const lampShade = mesh(G.cone(0.5, 0.35, 10), 0xffe082, { emissive: 0x886600 }); lampShade.position.set(1.8, 2.75, 1.2); g.add(lampShade);
  // cockpit dome + seats (raised so crew are clearly visible)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x80deea, transparent: true, opacity: 0.3, depthWrite: false }));
  dome.position.y = 3.0; g.add(dome);
  // serving window: counter + awning + OPEN sign
  const counter = mesh(G.box(6.2, 1.05, 0.9), 0xeceff1); counter.position.set(0, UFO_DIM.floor + 0.525, 6.55); g.add(counter);
  const ctop = mesh(G.box(6.4, 0.08, 1.1), 0xe53935); ctop.position.set(0, UFO_DIM.floor + 1.08, 6.55); g.add(ctop);
  for (let i = 0; i < 9; i++) { const a = -wh + (i + 0.5) / 9 * wh * 2; const s = mesh(G.box(0.8, 0.07, 1.6), i % 2 ? 0xffffff : 0xe53935); s.position.copy(polarPt(a, 7.85, 1.75)); s.rotation.set(0.4, a, 0, 'YXZ'); g.add(s); }
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
  const cx = cv.getContext('2d'); cx.fillStyle = '#111'; cx.fillRect(0, 0, 256, 96); cx.fillStyle = '#ff4081'; cx.font = 'bold 64px sans-serif'; cx.textAlign = 'center'; cx.fillText('OPEN', 128, 72);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  sign.position.set(0, 2.45, 6.55); sign.rotation.x = -0.45; sign.visible = false; g.add(sign); g.userData.sign = sign;
  // short landing legs
  const legs = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + 0.5;
    const l = mesh(G.cyl(0.14, 0.14, 0.6), 0x455a64); l.position.copy(polarPt(a, 4.4, -2.0)); legs.add(l);
    const f = mesh(G.cyl(0.5, 0.5, 0.1), 0x455a64); f.position.copy(polarPt(a, 4.4, -2.02)); legs.add(f);
  }
  g.add(legs); g.userData.legs = legs;
  // ramp (hinged at the floor edge; raised = it's the door)
  const ramp = new THREE.Group(); ramp.position.copy(polarPt(dp, UFO_DIM.rFloor - 0.05, UFO_DIM.floor)); ramp.rotation.order = 'YXZ'; ramp.rotation.y = dp;
  const plank = mesh(G.box(1.9, 0.12, UFO_DIM.rampLen), 0x78909c); plank.position.z = UFO_DIM.rampLen / 2; ramp.add(plank);
  for (let k = 0; k < 5; k++) { const st = mesh(G.box(1.7, 0.05, 0.1), 0xffc107); st.position.set(0, 0.08, 0.35 + k * 0.55); ramp.add(st); }
  ramp.rotation.x = -Math.PI / 2; g.add(ramp); g.userData.ramp = ramp;
  // tractor beam
  const beam = new THREE.Mesh(G.cyl(1.4, 4, 1, 16), new THREE.MeshBasicMaterial({ color: 0xb2ff59, transparent: true, opacity: 0.25, depthWrite: false }));
  beam.visible = false; g.add(beam); g.userData.beam = beam;
  // kitchen
  g.userData.stations = STATIONS.map(def => buildStation(g, def));
  return g;
}
function setUfoPaint(color) { if (!U.obj) return; const m = new THREE.MeshLambertMaterial({ color, flatShading: true, side: THREE.DoubleSide }); U.obj.userData.hullParts.forEach(p => p.material = m); }

function buildStation(ufo, def) {
  const phi = def.deg * Math.PI / 180;
  const st = { kind: def.kind, phi, def, slots: [], slotObjs: [] };
  if (def.kind === 'serve') { // the window counter is already part of the hull
    st.front = polarPt(0, 4.4, UFO_DIM.floor);
    const lab = labelSprite(def.label); lab.position.set(0, 1.45, 6.0); ufo.add(lab);
    return st;
  }
  const o = new THREE.Group(); o.position.copy(polarPt(phi, UFO_DIM.station, UFO_DIM.floor)); o.rotation.y = phi + Math.PI; ufo.add(o);
  st.obj = o; st.front = polarPt(phi, UFO_DIM.station - 1.15, UFO_DIM.floor);
  const cab = (w, col = 0xcfd8dc) => { const c = mesh(G.box(w, 1.05, 1.0), col); c.position.y = 0.525; o.add(c); const top = mesh(G.box(w + 0.06, 0.06, 1.06), 0x90a4ae); top.position.y = 1.05; o.add(top); };
  const slot = (x, y = 1.1, z = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); o.add(s); st.slots.push(s); };
  switch (def.kind) {
    case 'stove': {
      cab(def.w, 0xb0bec5);
      for (const x of [-0.65, 0.65]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 16), mat(0x212121)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.1, 0); o.add(ring);
        const glow = mesh(G.cyl(0.24, 0.24, 0.02, 14), 0x5d1b00, { emissive: 0x220000 }); glow.position.set(x, 1.09, 0); o.add(glow); st.glows = (st.glows || []).concat(glow);
        const knob = mesh(G.cyl(0.06, 0.06, 0.08, 8), 0x212121); knob.rotation.x = Math.PI / 2; knob.position.set(x, 0.8, 0.52); o.add(knob);
        slot(x, 1.14);
      }
      const hood = mesh(G.box(def.w, 0.4, 0.9), 0x90a4ae); hood.position.set(0, 2.9, -0.1); o.add(hood);
      break;
    }
    case 'fryer': {
      cab(def.w, 0x9e9e9e);
      for (const x of [-0.5, 0.5]) {
        const vat = mesh(G.box(0.8, 0.1, 0.75), 0x424242); vat.position.set(x, 1.05, 0); o.add(vat);
        const oil = mesh(G.box(0.7, 0.02, 0.65), 0xffb300, { emissive: 0x553300 }); oil.position.set(x, 1.11, 0); o.add(oil);
        const handle = mesh(G.box(0.06, 0.06, 0.5), 0x212121); handle.position.set(x, 1.25, 0.55); o.add(handle);
        slot(x, 1.16);
      }
      break;
    }
    case 'sink': {
      cab(def.w, 0xeceff1);
      const basin = mesh(G.box(1.0, 0.04, 0.6), 0x4fc3f7, { emissive: 0x01579b }); basin.position.set(0, 1.07, 0); o.add(basin);
      const tap = mesh(G.cyl(0.04, 0.04, 0.5), 0xb0bec5); tap.position.set(0, 1.3, -0.4); o.add(tap);
      const spout = mesh(G.box(0.06, 0.06, 0.3), 0xb0bec5); spout.position.set(0, 1.53, -0.27); o.add(spout);
      slot(0, 1.15);
      break;
    }
    case 'board': {
      cab(def.w, 0xd7ccc8);
      const board = mesh(G.box(1.0, 0.06, 0.6), 0xa1887f); board.position.set(0, 1.11, 0); o.add(board);
      const knife = mesh(G.box(0.05, 0.03, 0.45), 0xeceff1); knife.position.set(0.6, 1.12, 0.05); o.add(knife);
      slot(0, 1.16);
      break;
    }
    case 'assembly': {
      cab(def.w, 0xfff8e1);
      for (const x of [-0.6, 0.6]) { const pad = mesh(G.cyl(0.5, 0.5, 0.02, 16), 0xffe0b2); pad.position.set(x, 1.09, 0); o.add(pad); slot(x, 1.12); }
      for (let k = 0; k < 4; k++) { const pl = mesh(G.cyl(0.4, 0.36, 0.05, 14), 0xffffff); pl.position.set(-1.35, 1.12 + k * 0.06, -0.25); o.add(pl); }
      break;
    }
    case 'fridge': {
      const box = mesh(G.box(def.w, 2.6, 0.9), 0xf5f5f5); box.position.y = 1.3; o.add(box);
      const line = mesh(G.box(def.w, 0.03, 0.02), 0xbdbdbd); line.position.set(0, 1.7, 0.46); o.add(line);
      for (const y of [1.3, 2.1]) { const h = mesh(G.box(0.06, 0.4, 0.08), 0x9e9e9e); h.position.set(0.5, y, 0.5); o.add(h); }
      const snow = labelSprite('❄', 0.35); snow.position.set(0, 2.3, 0.5); o.add(snow);
      break;
    }
    case 'trash': {
      const bin = mesh(G.cyl(0.32, 0.28, 0.95, 10), 0x607d8b); bin.position.y = 0.48; o.add(bin);
      const lid = mesh(G.cyl(0.34, 0.34, 0.06, 10), 0x455a64); lid.position.y = 0.98; o.add(lid);
      break;
    }
    case 'armory': { // weapon rack on the wall
      const board = mesh(G.box(1.3, 1.7, 0.12), 0x5d4037); board.position.set(0, 1.6, -0.4); o.add(board);
      for (const y of [1.15, 1.6, 2.05]) { const peg = mesh(G.box(1.1, 0.05, 0.12), 0x8d6e63); peg.position.set(0, y, -0.3); o.add(peg); }
      const rg = buildWeaponModel('raygun'); rg.rotation.y = Math.PI / 2; rg.scale.setScalar(1.3); rg.position.set(0, 1.85, -0.22); o.add(rg);
      const mc = buildWeaponModel('machete', 'classic'); mc.rotation.set(0, Math.PI / 2, 0); mc.scale.setScalar(1.1); mc.position.set(-0.1, 1.3, -0.22); o.add(mc);
      const crate = mesh(G.box(0.8, 0.6, 0.6), 0x6d4c41); crate.position.set(0, 0.3, -0.1); o.add(crate);
      break;
    }
    case 'terminal': {
      const ped = mesh(G.box(0.5, 1.1, 0.4), 0x455a64); ped.position.y = 0.55; o.add(ped);
      const scr = canvasPlane(0.8, 0.55, (c, w, h) => { c.fillStyle = '#062a33'; c.fillRect(0, 0, w, h); c.fillStyle = '#64ffda'; c.font = 'bold 34px monospace'; c.fillText('> SHIP', 18, 52); c.font = '22px monospace'; c.fillText('  MENU_', 18, 92); }, 200, 136);
      scr.material.emissive = new THREE.Color(0x0a3a40); scr.position.set(0, 1.35, 0.1); scr.rotation.x = -0.5; o.add(scr);
      break;
    }
  }
  const lab = labelSprite(def.label); lab.position.set(0, def.kind === 'fridge' ? 2.95 : 2.55, 0.2); o.add(lab);
  return st;
}

// A small sprite with a progress bar + caption (cooking timers, customer patience)
function barSprite(width = 1.3, withText = false) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = withText ? 84 : 36;
  const tex = new THREE.CanvasTexture(cv); const cx = cv.getContext('2d');
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(width, width * cv.height / 256, 1); sp.renderOrder = 12;
  let last = '';
  sp.userData.set = (frac, color, text = '') => {
    const key = (Math.round(frac * 60)) + color + text; if (key === last) return; last = key;
    cx.clearRect(0, 0, cv.width, cv.height);
    const by = withText ? 48 : 4;
    if (withText) { cx.fillStyle = 'rgba(15,10,30,.8)'; cx.beginPath(); cx.roundRect ? cx.roundRect(0, 0, 256, 84, 14) : cx.rect(0, 0, 256, 84); cx.fill(); cx.fillStyle = '#fff'; cx.font = 'bold 28px sans-serif'; cx.textAlign = 'center'; cx.fillText(text, 128, 34); }
    cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(8, by, 240, 28);
    cx.fillStyle = color; cx.fillRect(10, by + 2, 236 * clamp(frac, 0, 1), 24);
    tex.needsUpdate = true;
  };
  return sp;
}

// Food meshes for ingredients in every prep state, and finished dishes
function buildFoodMesh(it) {
  const g = new THREE.Group();
  if (it.kind === 'dish') {
    const plate = mesh(G.cyl(0.42, 0.36, 0.05, 16), 0xffffff); g.add(plate);
    const mound = mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), DISHES[it.id].color); mound.position.y = 0.03; mound.scale.y = 0.8; g.add(mound);
    const gar = mesh(G.sph(0.07, 6), 0x66bb6a); gar.position.set(0.08, 0.27, 0.05); g.add(gar);
    return g;
  }
  const def = ITEMS[it.id]; let col = new THREE.Color(def.color);
  const cooked = it.steps.slice(0, it.si).some(s => s === 'stove' || s === 'fry');
  if (cooked) col.lerp(new THREE.Color(0x8d5524), 0.45);
  if (it.burnt) col = new THREE.Color(0x1b1b1b);
  const chopped = it.steps.slice(0, it.si).includes('chop');
  const m = new THREE.MeshLambertMaterial({ color: col, flatShading: true, emissive: it.steps.slice(0, it.si).includes('wash') ? 0x112233 : 0x000000 });
  if (chopped) for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(G.box(0.12, 0.1, 0.12), m); c.position.set((k % 2 - 0.5) * 0.18, 0.05, (Math.floor(k / 2) - 0.5) * 0.18); c.rotation.y = k; g.add(c); }
  else if (def.kind === 'meat') { const b = new THREE.Mesh(G.box(0.36, 0.16, 0.26), m); b.position.y = 0.08; g.add(b); const bone = mesh(G.cyl(0.04, 0.04, 0.5), 0xffffff); bone.rotation.z = Math.PI / 2; bone.position.y = 0.08; g.add(bone); }
  else { const f = new THREE.Mesh(G.sph(0.17, 8), m); f.position.y = 0.15; g.add(f); }
  return g;
}

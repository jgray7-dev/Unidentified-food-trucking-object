// ===================== REVISION 2: KITCHEN, LIVE SERVICE, FEAST, COOKBOOK, TIPS =====================
const STEP = {
  wash:  { icon: '💧', verb: 'Wash',  station: 'sink' },
  chop:  { icon: '🔪', verb: 'Chop',  station: 'board' },
  stove: { icon: '🔥', verb: 'Cook on the stove', station: 'stove' },
  fry:   { icon: '🍳', verb: 'Fry',   station: 'fryer' },
};
const HOLD_TIME = { wash: 1.3, chop: 1.7 };
// cooked at `done` s; perfect until done+perfect; overcooked until burn; then burnt
const COOK_T = { stove: { done: 7, perfect: 3.5, burn: 15 }, fry: { done: 4.5, perfect: 2.2, burn: 10 } };
const PATIENCE = { customer: 85, critic: 70, feast: 110 };
const PLAYERS_IN_KITCHEN = () => 1; // multiplayer hook: real co-op would return the number of connected cooks
const timerScale = () => 1 / (1 + 0.2 * (PLAYERS_IN_KITCHEN() - 1)); // more cooks = stricter timers

const K = { held: null, slots: { stove: [null, null], fryer: [null, null], assembly: [null, null], sink: [null], board: [null] }, work: 0, workKey: '', heldMesh: null, visT: 0 };
const holdRig = new THREE.Group(); holdRig.position.set(-0.38, -0.34, -0.8); camera.add(holdRig);

// ---------- one-time tutorial tips ----------
function tip(id, html, ms = 6000) { S.tips = S.tips || {}; if (S.tips[id]) return; S.tips[id] = 1; save(); toast('💡 ' + html, ms); }

// ---------- items ----------
const prepOf = id => { for (const d of Object.values(DISHES)) if (d.prep[id]) return d.prep[id]; return []; };
function newIngredient(id) { return { kind: 'ing', id, steps: prepOf(id).slice(), si: 0, q: 1, burnt: false }; }
const isReady = it => it.kind === 'ing' && it.si >= it.steps.length;
const nextStep = it => it && it.kind === 'ing' ? it.steps[it.si] : null;
function itemName(it) {
  if (!it) return '';
  if (it.kind === 'dish') return `${DISHES[it.id].name} ${stars(it.q)}`;
  const done = it.steps.slice(0, it.si);
  const adj = it.burnt ? 'burnt ' : done.includes('stove') || done.includes('fry') ? 'cooked ' : done.includes('chop') ? 'chopped ' : done.includes('wash') ? 'washed ' : 'raw ';
  return adj + ITEMS[it.id].name;
}
function itemNeeds(it) { if (!it || it.kind !== 'ing') return ''; const rest = it.steps.slice(it.si); return rest.length ? rest.map(s => STEP[s].icon + ' ' + STEP[s].verb).join(' → ') : '✅ ready to plate'; }

// ---------- UFO footprint: walking inside, the ramp, keeping out of the hull ----------
function ufoLocal(x, z) { const c = Math.cos(U.yaw), s = Math.sin(U.yaw), dx = x - U.pos.x, dz = z - U.pos.z; return [dx * c - dz * s, dx * s + dz * c]; }
function ufoWorld(v) { const c = Math.cos(U.yaw), s = Math.sin(U.yaw); return new THREE.Vector3(U.pos.x + v.x * c + v.z * s, U.pos.y + v.y, U.pos.z - v.x * s + v.z * c); }
function ufoFootprint(pos) {
  if (!U.obj || U.landing || P.mode !== 'foot') return null;
  const dx = pos.x - U.pos.x, dz = pos.z - U.pos.z; if (dx * dx + dz * dz > 14 * 14) return null;
  const c = Math.cos(U.yaw), s = Math.sin(U.yaw);
  let lx = dx * c - dz * s, lz = dx * s + dz * c;
  const ax = Math.sin(UFO_DIM.doorPhi), az = Math.cos(UFO_DIM.doorPhi);
  let a = lx * ax + lz * az, b = lx * az - lz * ax;
  const r = Math.hypot(lx, lz), floorY = ufoFloorY(pos.x, pos.z);
  let ground = null, inside = false;
  const rampEnd = UFO_DIM.rFloor + UFO_DIM.rampLen * (U.rampCos || 1);
  if (U.rampOpen && Math.abs(b) < 1.0 && a > 3.9 && a < rampEnd + 0.3) {
    b = clamp(b, -0.8, 0.8); lx = a * ax + b * az; lz = a * az - b * ax;
    if (a <= UFO_DIM.rFloor) { ground = floorY; inside = a < UFO_DIM.rFloor - 0.6; }
    else { const hinge = ufoWorld(polarPt(UFO_DIM.doorPhi, UFO_DIM.rFloor, 0)); ground = lerp(ufoFloorY(hinge.x, hinge.z), U.rampEndY, (a - UFO_DIM.rFloor) / (rampEnd - UFO_DIM.rFloor)); }
  } else if (r < 6.4) {
    if (r > UFO_DIM.rWalk) { lx *= UFO_DIM.rWalk / r; lz *= UFO_DIM.rWalk / r; }
    const r2 = Math.hypot(lx, lz); if (r2 < 0.6 && r2 > 1e-4) { lx *= 0.6 / r2; lz *= 0.6 / r2; } // ladder
    ground = floorY; inside = true;
  } else if (r < UFO_DIM.rOut) { lx *= UFO_DIM.rOut / r; lz *= UFO_DIM.rOut / r; }
  pos.x = U.pos.x + lx * c + lz * s; pos.z = U.pos.z - lx * s + lz * c;
  return ground === null ? null : { ground, inside };
}
function setRamp(open) {
  if (!U.obj) return;
  U.rampOpen = open;
  if (open) {
    const end = ufoWorld(polarPt(UFO_DIM.doorPhi, UFO_DIM.rFloor + UFO_DIM.rampLen, 0));
    U.obj.updateMatrixWorld(true);
    const hinge = U.obj.localToWorld(polarPt(UFO_DIM.doorPhi, UFO_DIM.rFloor, UFO_DIM.floor)), endW = U.obj.localToWorld(polarPt(UFO_DIM.doorPhi, UFO_DIM.rFloor + UFO_DIM.rampLen, UFO_DIM.floor));
    const tiltDrop = hinge.y - endW.y; // how much the tilted hull already lowers the ramp end
    const drop = hinge.y - W.H(endW.x, endW.z) - tiltDrop;
    const th = Math.asin(clamp(drop / UFO_DIM.rampLen, -0.6, 0.9));
    U.rampAngle = th; U.rampCos = Math.cos(th); U.rampEndY = clamp(W.H(endW.x, endW.z), hinge.y - UFO_DIM.rampLen * 0.9, hinge.y + UFO_DIM.rampLen * 0.5);
    beep(180, 0.4, 'sawtooth', 0.04, -60);
  } else U.rampAngle = -Math.PI / 2;
}
function animateRamp(dt) { if (!U.obj) return; const r = U.obj.userData.ramp; const want = U.rampOpen ? U.rampAngle : -Math.PI / 2; r.rotation.x = lerp(r.rotation.x, want, 1 - Math.exp(-dt * 6)); }

// ---------- station lookup / interaction ----------
function stationWorld(st) { return ufoWorld(st.front); }
function findKitchenInteract() {
  const fwd = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  let best = null, bd = 1e9;
  const consider = (wp, range, obj) => {
    const dx = wp.x - P.pos.x, dz = wp.z - P.pos.z, d = Math.hypot(dx, dz); if (d > range) return;
    const dot = d < 0.7 ? 1 : (dx * fwd.x + dz * fwd.z) / d; if (dot < 0.35) return;
    const sc = d - dot * 1.5; if (sc < bd) { bd = sc; best = obj; }
  };
  // stations: aim at the station body, not just its front spot
  for (const st of U.obj.userData.stations) {
    const target = st.kind === 'serve' ? ufoWorld(polarPt(0, 5.6, 0)) : ufoWorld(polarPt(st.phi, UFO_DIM.station - 0.3, 0));
    const near = stationWorld(st); const d = Math.hypot(near.x - P.pos.x, near.z - P.pos.z);
    if (d < (st.kind === 'serve' ? 2.6 : 1.9)) consider(target, 3.4, { type: 'station', st });
  }
  consider(ufoWorld(new THREE.Vector3(0, 0, 0)), 1.6, { type: 'ladder' });
  consider(ufoWorld(polarPt(UFO_DIM.doorPhi, 5.2, 0)), 1.8, { type: 'door' });
  return best;
}
function kitchenPrompt(it) {
  const E = glyph('interact');
  if (it.type === 'ladder') return service ? '🔒 Close the shop before flying' : `${E} Climb to the cockpit (fly)`;
  if (it.type === 'door') return `${E} ${U.rampOpen ? 'Raise' : 'Lower'} the ramp`;
  const st = it.st, h = K.held, ns = nextStep(h);
  switch (st.kind) {
    case 'fridge': return !h ? `${E} Open the fridge` : (h.kind === 'ing' && h.si === 0 ? `${E} Put ${ITEMS[h.id].name} back` : '🖐 Hands full');
    case 'sink': case 'board': {
      const step = st.kind === 'sink' ? 'wash' : 'chop';
      if (h && ns === step) return `Hold ${E} to ${step} ${ITEMS[h.id].name} ${progressBar(K.workKey === st.kind ? K.work / HOLD_TIME[step] : 0)}`;
      return h ? `${itemName(h)} doesn't need ${step === 'wash' ? 'washing' : 'chopping'} now` : st.def.label;
    }
    case 'stove': case 'fryer': {
      const step = st.kind === 'stove' ? 'stove' : 'fry'; const slots = K.slots[st.kind];
      if (h && ns === step) return slots.some(x => !x) ? `${E} Put ${ITEMS[h.id].name} in the ${st.kind}` : `The ${st.kind} is full`;
      if (!h) { const i = pickCookSlot(st.kind); if (i >= 0) return `${E} Take ${ITEMS[slots[i].item.id].name} (${cookState(step, slots[i].t).label})`; return st.def.label; }
      return `${itemName(h)} doesn't go in the ${st.kind}`;
    }
    case 'assembly': {
      if (h && h.kind === 'ing') return isReady(h) ? (plateSlotFor(h) >= 0 ? `${E} Add ${itemName(h)} to a plate` : 'No recipe fits that on these plates') : `${itemName(h)} first needs: ${itemNeeds(h)}`;
      if (h) return '🖐 Hands full';
      const di = K.slots.assembly.findIndex(p => p && p.dish);
      if (di >= 0) return `${E} Pick up ${DISHES[K.slots.assembly[di].dish].name}`;
      const pi = K.slots.assembly.findIndex(p => p && p.items.length);
      if (pi >= 0) return `${E} Take ${ITEMS[K.slots.assembly[pi].items.slice(-1)[0].id].name} back off the plate`;
      return 'Plating station — bring prepped ingredients here';
    }
    case 'serve': {
      if (h && h.kind === 'dish') return orderFor(h.id) ? `${E} Serve ${DISHES[h.id].name}` : `Nobody has ordered ${DISHES[h.id].name}`;
      const n = activeOrders().length; return n ? `${n} order${n > 1 ? 's' : ''} waiting` : (service ? 'No orders right now' : 'Serving window');
    }
    case 'trash': return h ? `${E} Throw away ${itemName(h)}` : 'Trash';
    case 'terminal': return `${E} Use the ship computer`;
    case 'armory': return `${E} Open the armory`;
  }
  return '';
}
const progressBar = f => `<span class="pbar"><span style="width:${Math.round(clamp(f, 0, 1) * 100)}%"></span></span>`;
function cookState(step, t) {
  const c = COOK_T[step];
  if (t < c.done) return { label: `cooking ${Math.round(t / c.done * 100)}%`, q: 0.3 + 0.35 * t / c.done, color: '#ffb74d' };
  if (t < c.done + c.perfect) return { label: 'perfect!', q: 1, color: '#69f0ae' };
  if (t < c.burn) return { label: 'overcooking!', q: 0.6, color: '#ff7043' };
  return { label: 'BURNT', q: 0.1, color: '#424242', burnt: true };
}
function pickCookSlot(kind) {
  const step = kind === 'stove' ? 'stove' : 'fry'; let best = -1, bt = -1;
  K.slots[kind].forEach((s, i) => { if (s && s.t > bt) { bt = s.t; best = i; } });
  return best;
}

function doKitchen(it) {
  if (it.type === 'ladder') { if (service) return toast('Close the shop before flying off!'); setRamp(false); return enterUFO(); }
  if (it.type === 'door') return setRamp(!U.rampOpen);
  const st = it.st, h = K.held, ns = nextStep(h);
  switch (st.kind) {
    case 'fridge':
      if (!h) return openFridge();
      if (h.kind === 'ing' && h.si === 0) { if (!(service && service.mode === 'feast')) addItem(h.id); K.held = null; sfx.pick(); }
      return;
    case 'stove': case 'fryer': {
      const step = st.kind === 'stove' ? 'stove' : 'fry', slots = K.slots[st.kind];
      if (h && ns === step) { const i = slots.findIndex(x => !x); if (i < 0) return; slots[i] = { item: h, t: 0 }; K.held = null; beep(st.kind === 'fryer' ? 300 : 220, 0.3, 'sawtooth', 0.03, -100); refreshSlot(st, i); tip('cook', 'Food on the stove/fryer cooks by itself. Grab it when the bar turns <b style="color:#69f0ae">green</b> — leave it too long and it burns!'); return; }
      if (!h) {
        const i = pickCookSlot(st.kind); if (i < 0) return;
        const s = slots[i], cs = cookState(step, s.t);
        s.item.si++; s.item.q = Math.min(s.item.q, cs.q); if (cs.burnt) s.item.burnt = true;
        K.held = s.item; slots[i] = null; refreshSlot(st, i); sfx.pick();
        if (cs.q < 0.5) toast(cs.burnt ? '🔥 Burnt! Customers will NOT be impressed. (Toss it in the trash?)' : '😬 That was pulled out undercooked.', 2500);
      }
      return;
    }
    case 'assembly': {
      const plates = K.slots.assembly;
      if (h && h.kind === 'ing' && isReady(h)) {
        const i = plateSlotFor(h); if (i < 0) return toast('No known recipe fits that ingredient on these plates.', 2000);
        if (!plates[i]) plates[i] = { items: [], dish: null };
        plates[i].items.push(h); K.held = null; sfx.pick();
        const d = completedDish(plates[i].items); if (d) { plates[i].dish = d; plates[i].q = plates[i].items.reduce((a, x) => a + x.q, 0) / plates[i].items.length; sfx.good(); toast(`🍽️ ${DISHES[d].name} assembled! ${stars(plates[i].q)}`, 2000); }
        refreshSlot(st, i); return;
      }
      if (!h) {
        const di = plates.findIndex(p => p && p.dish);
        if (di >= 0) { K.held = { kind: 'dish', id: plates[di].dish, q: plates[di].q }; plates[di] = null; refreshSlot(st, di); sfx.pick(); tip('serve', 'Carry finished dishes to the <b>serving window</b> at the front to hand them to customers.'); return; }
        const pi = plates.findIndex(p => p && p.items.length);
        if (pi >= 0) { K.held = plates[pi].items.pop(); if (!plates[pi].items.length) plates[pi] = null; refreshSlot(st, pi); }
      }
      return;
    }
    case 'serve': if (h && h.kind === 'dish') serveDish(); return;
    case 'trash': if (h) { K.held = null; beep(120, 0.15, 'square', 0.04); } return;
    case 'terminal': return openTerminal();
    case 'armory': return openArmory();
  }
}
// Hold-to-work stations (sink, cutting board)
function kitchenHold(inp, dt) {
  const it = currentInteract; let key = '';
  if (it && it.type === 'station' && (it.st.kind === 'sink' || it.st.kind === 'board') && K.held) {
    const step = it.st.kind === 'sink' ? 'wash' : 'chop';
    if (nextStep(K.held) === step) {
      key = it.st.kind;
      if (inp.interactHeld) {
        if (K.workKey !== key) { K.workKey = key; K.work = 0; }
        K.work += dt;
        if (Math.random() < dt * (step === 'chop' ? 8 : 4)) beep(step === 'chop' ? 700 + Math.random() * 200 : 260 + Math.random() * 80, 0.04, step === 'chop' ? 'square' : 'sine', 0.03);
        if (K.work >= HOLD_TIME[step]) { K.held.si++; K.work = 0; sfx.pick(); }
        return;
      }
    }
  }
  if (!inp.interactHeld && key !== K.workKey) { K.workKey = ''; K.work = 0; }
}

// ---------- plating ----------
function availableRecipes() { return service && service.mode === 'feast' ? Object.keys(DISHES) : Object.keys(S.known); }
function countIds(items) { const c = {}; for (const x of items) c[x.id] = (c[x.id] || 0) + 1; return c; }
function fitsRecipe(items, dishId) { const need = DISHES[dishId].needs, c = countIds(items); return Object.entries(c).every(([k, v]) => (need[k] || 0) >= v); }
function completedDish(items) { const c = countIds(items); return availableRecipes().find(d => { const n = DISHES[d].needs; return Object.keys(n).length === Object.keys(c).length && Object.entries(n).every(([k, v]) => c[k] === v); }) || null; }
function plateSlotFor(ing) {
  const plates = K.slots.assembly, recipes = availableRecipes();
  for (let i = 0; i < plates.length; i++) { const p = plates[i]; if (p && !p.dish && recipes.some(d => fitsRecipe([...p.items, ing], d))) return i; }
  if (!recipes.some(d => fitsRecipe([ing], d))) return -1;
  return plates.findIndex(p => !p);
}

// ---------- visuals for station contents + held item ----------
function refreshSlot(st, i) {
  const holder = st.slots[i]; if (!holder) return;
  while (holder.children.length) holder.remove(holder.children[0]);
  const s = K.slots[st.kind][i]; if (!s) return;
  if (st.kind === 'assembly') {
    const plate = mesh(G.cyl(0.42, 0.36, 0.05, 16), 0xffffff); holder.add(plate);
    if (s.dish) { const d = buildFoodMesh({ kind: 'dish', id: s.dish }); holder.add(d); }
    else s.items.forEach((x, k) => { const f = buildFoodMesh(x); f.scale.setScalar(0.7); f.position.set((k - 1) * 0.22, 0.03, 0); holder.add(f); });
    return;
  }
  const f = buildFoodMesh(s.item); holder.add(f);
  const bar = barSprite(0.9); bar.position.y = 0.75; holder.add(bar); s.bar = bar; s.food = f;
}
function updateKitchenVisuals(dt) {
  if (!U.obj) return;
  for (const st of U.obj.userData.stations) {
    if (st.kind !== 'stove' && st.kind !== 'fryer') continue;
    const step = st.kind === 'stove' ? 'stove' : 'fry';
    K.slots[st.kind].forEach((s, i) => {
      if (st.glows) st.glows[i].material = s ? mat(0xff3d00, { emissive: 0xff3d00 }) : mat(0x5d1b00, { emissive: 0x220000 });
      if (!s) return;
      s.t += dt; const cs = cookState(step, s.t), c = COOK_T[step];
      if (s.bar) s.bar.userData.set(s.t < c.done ? s.t / c.done : s.t < c.done + c.perfect ? 1 : 1 - (s.t - c.done - c.perfect) / (c.burn - c.done - c.perfect), cs.color);
      if (cs.burnt && !s.wasBurnt) { s.wasBurnt = true; s.item.burnt = true; refreshSlot(st, i); }
      if (s.t >= c.done && !s.doneDing) { s.doneDing = true; beep(1046, 0.12, 'triangle', 0.06); }
      if (cs.burnt && Math.random() < dt * 3) floatText('💨', ufoWorld(st.front).add(new THREE.Vector3(0, 2.2, 0)), '#bdbdbd');
    });
  }
  // held item in first person
  const key = K.held ? JSON.stringify([K.held.kind, K.held.id, K.held.si, K.held.burnt]) : '';
  if (key !== K.heldKey) { K.heldKey = key; while (holdRig.children.length) holdRig.remove(holdRig.children[0]); if (K.held) { const m = buildFoodMesh(K.held); m.scale.setScalar(0.42); m.rotation.x = 0.5; holdRig.add(m); } }
  holdRig.visible = !!K.held && P.mode === 'foot';
}

// ---------- fridge ----------
function openFridge() {
  const feast = service && service.mode === 'feast';
  let ids;
  if (feast) { const d = service.list[service.idx]; ids = Object.keys(DISHES[d].needs); }
  else ids = Object.keys(S.inv).filter(k => S.inv[k] > 0);
  const rows = ids.map(id => {
    const uses = Object.keys(DISHES).filter(d => DISHES[d].needs[id] && (feast || S.known[d])).map(d => DISHES[d].name).join(', ');
    return `<div class="row"><div><span class="sw" style="background:${hex(ITEMS[id].color)}"></span><b>${ITEMS[id].name}</b> ${feast ? '' : `×${S.inv[id]}`}<br><small class="dim">${prepOf(id).map(s => STEP[s].icon).join(' → ')} · ${uses || 'no known recipe yet'}</small></div>${btn('Take', () => { if (!feast) S.inv[id]--; K.held = newIngredient(id); sfx.pick(); UI.close(); requestLock(); })}</div>`;
  }).join('');
  UI.open(`<h2>❄️ Fridge</h2>${rows || '<p class="dim">Empty! Go hunt and gather some ingredients.</p>'}${btn('Close', () => { UI.close(); requestLock(); })}`, { onBack: () => { UI.close(); requestLock(); } });
}

// ---------- ship computer ----------
function nearestTownToUFO() {
  let best = null, bd = 1e9; for (const t of W.towns) { const d = Math.hypot(U.pos.x - t.x, U.pos.z - t.z); if (d < bd) { bd = d; best = t; } }
  return best && bd < 95 ? best : null;
}
const canCook = id => Object.entries(DISHES[id].needs).every(([k, v]) => (S.inv[k] || 0) >= v);
function openTerminal() {
  const town = nearestTownToUFO(); let shopLine;
  if (service && service.mode === 'shop') shopLine = btn('🔒 Close shop', () => { UI.close(); closeShop('manual'); });
  else if (service) shopLine = btn('🏪 Open for business', null, 'disabled');
  else if (W.p.home) shopLine = btn('🏪 Open for business <small>(no customers here)</small>', null, 'disabled');
  else if (!town) shopLine = btn('🏪 Open for business <small>(land near a town)</small>', null, 'disabled');
  else if (!Object.keys(S.known).some(canCook)) shopLine = btn('🏪 Open for business <small>(need ingredients for at least one meal)</small>', null, 'disabled');
  else shopLine = btn(`🏪 Open for business in ${town.def.name}`, () => { UI.close(); openShop(town); });
  const ts = town && town.state;
  const critic = !ts ? '' : ts.complete ? `<p class="good">⭐ ${town.def.name} is mastered — you can keep serving here anytime.</p>` : ts.critic ? `<p class="warn">📰 The critic will be first in line in ${town.def.name}! They'll order ${DISHES[town.def.dish].name} — serve it ★★★★+ and before their timer runs out.</p>` : `<p>📈 ${town.def.name}: <b>${ts.sat || 0}/${ts.need || CRITIC_NEED}</b> satisfied customers until the critic visits <small class="dim">(served on time, ★★★+)</small></p>`;
  UI.open(`<h2>🖥️ Ship Computer <small>${S.profile.name}'s Food Truck</small></h2>${critic}
    <div class="col">${shopLine}
    ${btn('📖 Cookbook', openCookbook)}
    ${btn('🔫 Armory', openArmory)}
    ${btn('👕 Wardrobe', openWardrobe)}
    ${btn('🌌 Galaxy Map', openGalaxy)}
    ${btn('Close', () => { UI.close(); requestLock(); })}</div>`, { onBack: () => { UI.close(); requestLock(); } });
}
const openUFOMenu = openTerminal;

// ---------- live service ----------
function supplyCounts() { // everything you could still cook with: fridge + anything mid-prep
  const c = Object.assign({}, S.inv);
  const addIng = it => { if (it && it.kind === 'ing' && !it.burnt) c[it.id] = (c[it.id] || 0) + 1; };
  const addDish = id => { for (const [k, v] of Object.entries(DISHES[id].needs)) c[k] = (c[k] || 0) + v; };
  if (K.held) K.held.kind === 'dish' ? addDish(K.held.id) : addIng(K.held);
  for (const k of ['stove', 'fryer', 'sink', 'board']) K.slots[k].forEach(s => s && addIng(s.item));
  K.slots.assembly.forEach(p => { if (!p) return; if (p.dish) addDish(p.dish); else p.items.forEach(addIng); });
  return c;
}
function satisfiable(counts, dishId) { return Object.entries(DISHES[dishId].needs).every(([k, v]) => (counts[k] || 0) >= v); }
function pendingDemand(c) { for (const cu of service.customers) if (cu.order && !cu.served && !cu.gone) for (const [k, v] of Object.entries(DISHES[cu.order.dish].needs)) c[k] = (c[k] || 0) - v; return c; }
function activeOrders() {
  if (!service) return [];
  if (service.mode === 'feast') return service.order ? [service.order] : [];
  const f = frontCustomer(); return f && f.atWindow ? [f.order] : [];
}
function frontCustomer() { return service && service.customers ? service.customers.find(c => !c.served && !c.gone) || null : null; }
function orderFor(dishId) { const os = activeOrders().filter(o => o.dish === dishId); return os.sort((a, b) => a.left - b.left)[0] || null; }

function openShop(town) {
  const ts = town.state;
  U.open = true; U.obj.userData.sign.visible = true;
  const total = 3 + tier('sign') + Math.floor(Math.random() * 3);
  service = { mode: 'shop', town, total, spawned: 0, served: 0, earned: 0, t: 3, customers: [], critic: ts.critic && !ts.complete, criticResolved: false };
  // put the player in the kitchen, facing the window
  placePlayerInUFO(0.9, 2.6);
  toast(`🏪 Open for business in ${town.def.name}! ${service.critic ? '📰 The <b>critic</b> is first in line…' : 'Customers incoming!'}`);
  tip('service', 'Customers order at the window. Timers above their heads show how long until they get grumpy — they still wait, but pay less when you\'re late.', 8000);
  if (service.critic) spawnCustomer(true);
  requestLock(); save();
}
function spawnCustomer(critic = false) {
  const t = service.town;
  let dish;
  if (critic) dish = t.def.dish;
  else {
    const supply = pendingDemand(supplyCounts());
    const options = Object.keys(S.known).filter(d => satisfiable(supply, d));
    if (!options.length) return null;
    dish = options.includes(t.def.dish) && Math.random() < 0.6 ? t.def.dish : pick(options);
  }
  const a = Math.random() * 6.28;
  const n = spawnNPC(W.p.race, t.x + Math.cos(a) * 10, t.z + Math.sin(a) * 10, { kind: 'customer', name: critic ? 'Food Critic' : 'Customer', town: t, critic });
  if (critic) putHat(n.obj, 'top_hat');
  const total = (critic ? PATIENCE.critic : PATIENCE.customer) * timerScale();
  const cu = { npc: n, critic, order: { dish, total, left: total, critic }, atWindow: false, served: false, gone: false };
  const bar = barSprite(2.4, true); bar.position.y = 3.9; n.obj.add(bar); cu.bar = bar;
  service.customers.push(cu); if (!critic) service.spawned++;
  assignSpots();
  return cu;
}
function assignSpots() { // first 3 stand at the window, the rest line up behind
  const live = service.customers.filter(c => !c.served && !c.gone);
  live.forEach((c, i) => {
    const spot = i === 0 ? { d: 9.2, off: 0 } : { d: 11.2 + (i - 1) * 1.7, off: 0.6 * ((i % 2) - 0.5) };
    const w = ufoWorld(new THREE.Vector3(spot.off, 0, spot.d));
    c.npc.walkTarget = new THREE.Vector3(w.x, 0, w.z); c.npc.speed = c.critic ? 3.5 : 5.5;
    c.npc.onArrive = () => { c.npc.obj.lookAt(U.pos.x, c.npc.pos.y, U.pos.z); if (i === 0) c.atWindow = true; };
    if (i !== 0) c.atWindow = false;
  });
}
function serveDish() {
  const h = K.held; const o = orderFor(h.id); if (!o) return toast(`Nobody ordered ${DISHES[h.id].name}.`, 1800);
  K.held = null;
  if (service.mode === 'feast') return feastServe(h);
  const cu = service.customers.find(c => c.order === o);
  cu.served = true;
  if (cu.critic) return criticJudge(cu, h);
  const d = DISHES[h.id], local = h.id === service.town.def.dish, onTime = o.left > 0;
  const pay = Math.round(d.base * (0.35 + h.q) * (local ? 1.5 : 1) * (1 + tier('sign') * 0.08) * (onTime ? 1 + 0.3 * o.left / o.total : 0.6));
  S.money += pay; service.earned += pay; service.served++; sfx.coin();
  const react = !onTime ? '😤' : h.q >= 0.9 ? '😍' : h.q >= 0.7 ? '😋' : h.q >= 0.5 ? '🙂' : '🤢';
  const ts = service.town.state; ts.need = ts.need || CRITIC_NEED; ts.sat = ts.sat || 0;
  if (onTime && h.q >= 0.5) { service.satisfied = (service.satisfied || 0) + 1; if (!ts.complete && !ts.critic) { ts.sat++; if (ts.sat >= ts.need) { ts.critic = true; toast(`📰 ${service.town.def.name} is buzzing! The <b>food critic</b> will be first in line next time you open here.`, 6000); } } }
  floatText(`${react} +$${pay}${onTime ? '' : ' (late)'}`, cu.npc.pos.clone().add(new THREE.Vector3(0, 3.4, 0)), '#ffeb3b');
  setTimeout(() => leaveCustomer(cu), 700);
}
function criticJudge(cu, h) {
  const town = service.town, ts = town.state, o = cu.order;
  service.criticResolved = true;
  const late = o.left <= 0, pass = !late && h.q >= 0.8;
  if (pass) {
    ts.complete = true; ts.critic = false; S.money += 150; sfx.good(); setTimeout(sfx.coin, 200);
    floatText('⭐⭐⭐⭐ “Magnificent!”', cu.npc.pos.clone().add(new THREE.Vector3(0, 3.6, 0)), '#ffeb3b');
    const planetDone = planetComplete(W.index);
    UI.open(`<h2>📰 Critic's Review</h2><p class="speech">“${h.q >= 0.95 ? 'Transcendent — and SWIFT. I wept into my monocle.' : 'Delicious, and served with real hustle. This outsider truly understands ' + DISHES[h.id].name + '.'}”</p>
      <p class="good">${town.def.name} complete! +$150</p>${planetDone ? `<p class="gold">🌍 Every town on ${W.p.name} is conquered! Use the Galaxy Map on the ship computer to travel on.</p>` : '<p>Head to the next town on the map.</p>'}${btn('Woohoo!', () => { UI.close(); requestLock(); })}`);
  } else criticFail(cu, h.q < 0.8 ? `A ${stars(h.q)} ${DISHES[h.id].name}? ${town.def.name} deserves better.` : 'Too slow! I have other restaurants to ruin.');
  save(); setTimeout(() => leaveCustomer(cu), 1000);
}
function criticFail(cu, line) {
  const ts = service.town.state; service.criticResolved = true;
  ts.critic = false; ts.sat = 0; ts.need = Math.ceil(CRITIC_NEED / 2); sfx.bad();
  floatText('👎', cu.npc.pos.clone().add(new THREE.Vector3(0, 3.6, 0)), '#ff8a80');
  UI.open(`<h2>📰 Critic's Review</h2><p class="speech">“${line}”</p><p class="bad">The critic left unimpressed. Satisfy ${Math.ceil(CRITIC_NEED / 2)} more customers here and they'll give you another shot.</p>${btn('I\'ll do better', () => { UI.close(); requestLock(); })}`);
  save();
}
function leaveCustomer(cu) {
  if (cu.gone) return; cu.gone = true; cu.atWindow = false;
  if (cu.bar) cu.npc.obj.remove(cu.bar);
  const n = cu.npc, t = n.town;
  n.walkTarget = new THREE.Vector3(t.x + (Math.random() - 0.5) * 20, 0, t.z + (Math.random() - 0.5) * 20); n.speed = 5;
  n.onArrive = () => { W.group.remove(n.obj); const i = W.npcs.indexOf(n); if (i >= 0) W.npcs.splice(i, 1); };
  if (service) assignSpots();
}
function updateService(dt) {
  if (!service) return;
  if (service.mode === 'feast') return updateFeast(dt);
  const s = service;
  // timers tick only once customers reach the window
  const front = frontCustomer();
  for (const c of s.customers) {
    if (c.gone || c.served) continue;
    c.bar.visible = c === front && c.atWindow; // only the customer at the window has a running timer
    if (!c.bar.visible) continue;
    c.order.left -= dt;
    const o = c.order, f = o.left / o.total;
    c.bar.userData.set(Math.max(0, f), f > 0.5 ? '#69f0ae' : f > 0.2 ? '#ffca28' : o.left > 0 ? '#ff5252' : '#9e9e9e', (c.critic ? '📰 ' : '') + DISHES[o.dish].name + (o.left <= 0 ? ' (late!)' : ''));
    if (c.critic && o.left <= 0 && !s.criticResolved) { c.served = true; criticFail(c, 'Too slow! I have other restaurants to ruin.'); setTimeout(() => leaveCustomer(c), 800); }
  }
  // new customers
  s.t -= dt;
  const live = s.customers.filter(c => !c.gone && !c.served).length;
  if (s.t <= 0 && s.spawned < s.total && live < 5 && (!s.critic || s.criticResolved || live < 3)) { s.t = 7 + Math.random() * 5; if (!spawnCustomer()) s.t = 3; }
  // out of food → close; everyone served → day done
  const supply = supplyCounts();
  const anyMakeable = Object.keys(S.known).some(d => satisfiable(supply, d)) || (K.held && K.held.kind === 'dish') || K.slots.assembly.some(p => p && p.dish);
  if (!anyMakeable) return closeShop('outoffood');
  const canStillSpawn = s.spawned < s.total && Object.keys(S.known).some(d => satisfiable(pendingDemand(supplyCounts()), d));
  if (live === 0 && !canStillSpawn && s.served + (s.criticResolved ? 1 : 0) > 0) closeShop('done');
}
function closeShop(reason) {
  if (!service || service.mode !== 'shop') return;
  const s = service, ts = s.town.state; service = null; U.open = false; U.obj.userData.sign.visible = false;
  for (const c of s.customers) if (!c.gone) leaveCustomer(c);
  if (reason === 'outoffood') toast('🥡 Out of ingredients — the shop closed itself. Patrons in line went home.', 4500);
  if (s.served > 0) {
    ts.days = (ts.days || 0) + 1;
    const extra = ts.complete ? '<p class="good">⭐ This town is already mastered — keep serving for cash!</p>' : ts.critic ? `<p class="warn">📰 The <b>food critic</b> will be first in line next time you open in ${s.town.def.name}! They want ${DISHES[s.town.def.dish].name}, fast and ★★★★+.</p>` : `<p>Satisfied customers toward the critic: <b>${ts.sat}/${ts.need}</b> <small class="dim">(on time, ★★★ or better)</small></p>`;
    UI.open(`<h2>🌙 ${s.town.def.name} — closed!</h2><p>Served <b>${s.served}</b> customer${s.served === 1 ? '' : 's'} (${s.satisfied || 0} satisfied) and earned <b class="gold">$${s.earned}</b>.</p>${extra}${btn('Nice', () => { UI.close(); requestLock(); })}`);
  } else if (reason === 'manual') toast('Shop closed.');
  save();
}

// ---------- the Great Squid Chef's feast (endgame) ----------
function squidDialog() {
  if (!allPlanetsDone()) return UI.open(`<h2>The Great Squid Chef</h2><p class="speech">“GLRRRBL. You are not ready, little one.”</p>${btn('Gulp', () => UI.close())}`);
  UI.open(`<h2>🦑 The Great Squid Chef</h2><p class="speech">“SO. The disgrace returns, claiming mastery. Cook me EVERY dish of the galaxy — ${Object.keys(DISHES).length} in all — one after another, in your little flying kitchen. Each must be ★★★★ or better, and on time. One failure and I spit it ALL back out.”</p>
    <p class="dim">Your fridge is stocked with everything you need for the feast.</p>
    ${btn('Begin the Feast', () => { UI.close(); startFeast(); })}${btn('Not yet', () => UI.close())}`);
}
function startFeast() {
  const list = Object.keys(DISHES).sort(() => Math.random() - 0.5);
  service = { mode: 'feast', list, idx: 0, order: null, customers: [] };
  placePlayerInUFO(0.9, 2.6);
  nextFeastOrder(); requestLock();
}
function nextFeastOrder() { const total = PATIENCE.feast * timerScale(); service.order = { dish: service.list[service.idx], total, left: total }; toast(`🦑 “Now… <b>${DISHES[service.order.dish].name}</b>!” (${service.idx + 1}/${service.list.length})`, 3500); }
function updateFeast(dt) { const o = service.order; if (!o) return; o.left -= dt; if (o.left <= 0) feastFail('TOO SLOW'); }
function feastServe(h) {
  if (h.q < 0.8) return feastFail(`A ${stars(h.q)} ${DISHES[h.id].name}?!`);
  sfx.good(); service.idx++;
  if (service.idx >= service.list.length) { service = null; return victory(); }
  nextFeastOrder();
}
function feastFail(why) {
  const got = service.idx, total = service.list.length; service = null; sfx.bad();
  UI.open(`<h2>🤮 PTOOO!</h2><p class="speech">“${why} Begin again, small one.”</p><p>Made it through ${got}/${total} dishes.</p>${btn('Try again', () => { UI.close(); startFeast(); })}${btn('Give up for now', () => { UI.close(); requestLock(); })}`);
}
function victory() {
  S.won = true; save();
  UI.open(`<h1 class="big">🦑 THE SQUID IS SATISFIED 🦑</h1><p class="speech">“...Mmmmf. MAGNIFICENT. ${S.profile.name}, you are a TRUE Shefusian chef.”</p><p>The crowd of snobby chefs erupts in applause. Your banishment is lifted. Your food truck is now the most famous in the galaxy.</p><p class="gold">THANKS FOR PLAYING THE PROTOTYPE!</p>${btn('Keep playing', () => UI.close())}`, { cls: 'win' });
}

// ---------- HUD: order tickets + held item ----------
function updateKitchenHUD() {
  const os = activeOrders().slice().sort((a, b) => a.left - b.left);
  const ingLine = id => Object.entries(DISHES[id].prep).map(([k, st]) => `${DISHES[id].needs[k]}× ${ITEMS[k].name} ${st.map(s => STEP[s].icon).join('')}`).join(' · ');
  $('tickets').innerHTML = os.slice(0, 1).map(o => { const f = Math.max(0, o.left / o.total); return `<div class="ticket ${o.critic ? 'critic' : ''} ${o.left <= 0 ? 'late' : ''}"><b>${o.critic ? '📰 ' : ''}${DISHES[o.dish].name}</b><small>${ingLine(o.dish)}</small><span class="tbar"><span style="width:${f * 100}%;background:${f > 0.5 ? '#69f0ae' : f > 0.2 ? '#ffca28' : '#ff5252'}"></span></span></div>`; }).join('');
  $('held').innerHTML = K.held ? `🖐 <b>${itemName(K.held)}</b>${K.held.kind === 'ing' ? ` <small>${itemNeeds(K.held)}</small>` : ''}` : '';
}

// ---------- Cookbook (bestiary + recipes) ----------
function cookbookEntries() {
  const out = [];
  for (const [k, a] of Object.entries(ANIMALS)) {
    const planet = PLANETS.find(p => p.animals.includes(k));
    out.push({ key: k, name: a.name, where: planet ? planet.name : '?', temper: (a.hostile ? '😠 Hostile — bites! ' : '🙂 Passive. ') + (a.behavior ? BEHAVIOR_INFO[a.behavior] + '.' : (a.hostile ? '' : 'Runs when shot.')), drops: ITEMS[a.drop].name, foods: Object.values(DISHES).filter(d => d.needs[a.drop]).map(d => d.name), build: () => buildAnimal(a) });
  }
  for (const [k, e] of Object.entries(ENEMIES)) out.push({ key: k, name: e.name, where: 'Dungeons (every planet)', temper: { flii: '🦇 Swoops from above', scowl: '🪨 Slow tank, huge slam', bewmer: '💣 Keeps away and fires cannonballs' }[k], drops: 'Gold coins', foods: [], build: () => ({ flii: buildFlii, scowl: buildScowl, bewmer: buildBewmer })[k]() });
  out.push({ key: 'muncher', name: 'Money Muncher', where: 'Anywhere (rare)', temper: '💨 Harmless — bolts when shot', drops: 'A big bag of cash', foods: [], build: buildMuncher });
  return out;
}
function openCookbook(tab = 'creatures') {
  UI.close();
  const kills = S.kills || {};
  let m;
  const showEntry = e => {
    const known = kills[e.key] > 0;
    m.el.querySelector('#cbdetail').innerHTML = known ? `<h3>${e.name}</h3><p><b>Found:</b> ${e.where}<br><b>Temperament:</b> ${e.temper}<br><b>Drops:</b> ${e.drops}<br><b>Cooks into:</b> ${e.foods.length ? e.foods.join(', ') : '—'}<br><b>Defeated:</b> ${kills[e.key]}</p>` : `<h3>???</h3><p class="dim">Defeat one to fill in this page. Found: ${e.where}</p>`;
    const pv = m.el.querySelector('#cbprev'); pv.innerHTML = '';
    if (known) makePreview(pv, () => { const o = e.build(); const box = new THREE.Box3().setFromObject(o); const h = box.max.y - box.min.y || 2; o.scale.multiplyScalar(2.4 / Math.max(h, box.max.x - box.min.x, box.max.z - box.min.z)); return o; });
  };
  const back = () => { UI.close(); requestLock(); };
  if (tab === 'creatures') {
    const ents = cookbookEntries();
    m = UI.open(`<h2>📖 Cookbook</h2><div class="chips">${btn('Creatures ✓', () => { })}${btn('Recipes', () => openCookbook('recipes'))}</div>
      <div class="split"><div><div class="preview small" id="cbprev"></div><div id="cbdetail"></div></div><div class="cblist">${ents.map((e, i) => btn(kills[e.key] > 0 ? `${e.name} <small>×${kills[e.key]}</small>` : '??? <small>' + e.where + '</small>', () => showEntry(e), `data-i="${i}"`)).join('')}</div></div>${btn('Close', back)}`, { cls: 'cookbook', onBack: back });
    setTimeout(() => showEntry(ents.find(e => kills[e.key] > 0) || ents[0]), 0);
  } else {
    const rows = Object.entries(DISHES).map(([id, d]) => S.known[id] ? `<div class="recipe"><h3>${d.name}</h3><ul>${Object.entries(d.prep).map(([k, st]) => `<li><span class="sw" style="background:${hex(ITEMS[k].color)}"></span>${d.needs[k]}× ${ITEMS[k].name}: ${st.map(s => STEP[s].icon + ' ' + STEP[s].verb).join(' → ')}</li>`).join('')}<li>🍽️ Combine on a plate, any order</li></ul></div>` : `<div class="recipe dim"><h3>??? </h3><small>Meet the right town greeter to learn this recipe.</small></div>`).join('');
    m = UI.open(`<h2>📖 Cookbook</h2><div class="chips">${btn('Creatures', () => openCookbook('creatures'))}${btn('Recipes ✓', () => { })}</div>${rows}${btn('Close', back)}`, { cls: 'cookbook', onBack: back });
  }
}
function recordKill(key) { S.kills = S.kills || {}; const first = !S.kills[key]; S.kills[key] = (S.kills[key] || 0) + 1; if (first) toast(`📖 New cookbook entry!`, 2000); }

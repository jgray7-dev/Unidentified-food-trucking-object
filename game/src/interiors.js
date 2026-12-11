// ===================== REVISION 4: WALK-IN SHOPS & HOMES, UFO SLOPE LANDING + RESET =====================
// Interiors reuse the dungeon "pocket world" (D): the overworld is hidden and a small room is built.
function newInteriorState(sub, ret, title) {
  const g = new THREE.Group(); scene.add(g);
  const st = { kind: 'interior', sub, title, group: g, rnd: Math.random, rooms: [], walls: [], enemies: [], shots: [], doors: [], spikes: [], crystals: [], targets: [], coins: [], ints: [], lights: [], npcs: [], scale: { hp: 1, dmg: 1 }, hurtSpikeT: 0, ret, dg: { interior: true, done: false } };
  st.savedFog = scene.fog; st.savedBg = scene.background;
  scene.fog = new THREE.Fog(0x2a2035, 14, 60); scene.background = new THREE.Color(0x2a2035); hemi.intensity = 0.7;
  W.group.visible = false;
  return st;
}
function interiorNPC(race, pos, name, kind, faceYaw = 0) {
  const tints = RACE_TINTS[race] || RACE_TINTS.shefusian;
  const model = buildRace(race, race === 'shefusian' ? { skin: pick(tints) } : { color: pick(tints) });
  model.position.copy(pos); model.rotation.y = faceYaw; D.group.add(model);
  const n = { obj: model, pos: model.position, name, kind, hop: 0, baseY: pos.y };
  n.onHit = () => npcOuch(n); model.traverse(c => c.userData.ent = n);
  D.npcs.push(n); return n;
}
function enterBuilding(build, ret) {
  $('fade').classList.add('on');
  setTimeout(() => { build(ret); P.vy = 0; P.mode = 'foot'; $('fade').classList.remove('on'); requestLock(); }, 450);
}

// ---------- Shops ----------
function enterShop(s) {
  if (U.open) return toast('Close your food truck before going shopping!');
  const town = s.town, th = s.obj.rotation.y;
  enterBuilding(() => {
    D = newInteriorState('shop', { pos: s.door.clone(), yaw: th }, `${town.def.name} General Store`);
    const room = buildShopInterior(D.group, W.p.race, D.walls);
    D.shop = { town, slots: room.slots.map(sl => ({ holder: (() => { const h = new THREE.Group(); h.position.copy(sl.local); sl.unit.add(h); return h; })(), item: null, key: '' })) };
    D.ints.push({ kind: 'exit', pos: room.door, label: 'Leave the shop', range: 2.2 });
    const keeper = interiorNPC(W.p.race, room.keeper, ({ splashiest: 'Shopkeep Bubbles', flingling: 'Shopkeep Tangent', robonian: 'Vendor-9', camflon: 'Mr. Boxworth' })[W.p.race] || 'Shopkeeper', 'keeper', 0);
    putHat(keeper.obj, 'hat_captain');
    D.ints.push({ kind: 'keeper', pos: room.counterFront, label: `Talk to ${keeper.name}`, range: 2.6, npc: keeper });
    stockShelves(true);
    P.pos.copy(room.spawn); P.yaw = 0; P.pitch = 0;
    tip('shopwalk', 'Walk up to anything on the shelves and press ' + glyph('interact') + ' to look at it. The shopkeeper can show you the full catalog too.');
  }, null);
}
// Everything a store sells, as shelf items (same rules as the catalog: weapon stuff everywhere, gear split by town)
function shopItems(town) {
  ensureWeaponSave();
  const pi = typeof W.index === 'number' ? W.index : 0, cap = planetCap(), tIdx = W.towns.indexOf(town), items = [];
  const weaponList = [WEAPON_ORDER.find(w => WEAPONS[w].planet === pi), 'raygun', ...WEAPON_ORDER.filter(w => w !== 'raygun' && WEAPONS[w].planet < pi)].filter(Boolean);
  for (const w of weaponList) {
    const def = WEAPONS[w], owned = () => !!S.weapons[w];
    if (w === 'bomb') {
      items.push({ key: 'bomb1', name: 'Space Bomb', desc: def.desc, price: () => def.price, model: () => buildWeaponModel('bomb'), state: () => S.bombs >= BOMB.max ? 'FULL' : 'ok', buy: () => giveBombsShop(1) });
      items.push({ key: 'bomb3', name: 'Space Bomb 3-pack', desc: def.desc, price: () => BOMB.packPrice, model: () => { const g = new THREE.Group(); [-0.2, 0, 0.2].forEach(x => { const b = buildWeaponModel('bomb'); b.scale.setScalar(0.7); b.position.x = x * 1.6; g.add(b); }); return g; }, state: () => S.bombs > BOMB.max - 3 ? 'FULL' : 'ok', buy: () => giveBombsShop(3) });
      continue;
    }
    if (w !== 'raygun') items.push({ key: 'w_' + w, name: def.name, desc: def.desc, price: () => def.price, model: () => buildWeaponModel(w, 'classic', 0), state: () => owned() ? 'SOLD OUT' : 'ok', buy: () => { S.weapons[w] = 1; if (!S.loadout[1]) S.loadout[1] = w; rebuildGun(); toast(`🔫 Bought the ${def.name}! ${S.loadout.includes(w) ? 'Swap to it with ' + glyph('swap') + '.' : 'Equip it at the Armory in your UFO.'}`, 4000); } });
    const line = UPGRADE_LINES.find(l => l.weapon === w);
    if (line) items.push({ key: 'u_' + line.id, name: () => (line.tiers[tier(line.id)] || line.tiers[line.tiers.length - 1])[0], desc: line.desc + ' (Changes how it looks, too!)', price: () => (line.tiers[tier(line.id)] || [0, 0])[1], model: () => buildWeaponModel(w, weaponSkin(w), tier(line.id) + 1), state: () => !owned() ? 'NEED WEAPON' : tier(line.id) >= line.tiers.length ? 'MAXED' : tier(line.id) >= cap ? 'NEXT PLANET' : 'ok', buy: () => { S.tiers[line.id] = tier(line.id) + 1; rebuildGun(); toast(`⬆️ Upgraded! Check out its new look.`); } });
    if (SKINNABLE.includes(w)) for (const sk of WEAPON_SKINS.filter(s => s.price > 0)) {
      const k = 'wskin_' + w + '_' + sk.id;
      items.push({ key: k, name: `${def.name}: ${sk.name} skin`, desc: `A ${sk.name.toLowerCase()} finish for your ${def.name}. Apply it at the Armory in your UFO.`, price: () => sk.price, model: () => buildWeaponModel(w, sk.id, 0), state: () => S.owned[k] ? 'SOLD OUT' : !owned() ? 'NEED WEAPON' : 'ok', buy: () => { S.owned[k] = 1; } });
    }
  }
  for (const line of UPGRADE_LINES.filter(l => !l.weapon && l.stock === tIdx)) {
    items.push({ key: 'u_' + line.id, name: () => (line.tiers[tier(line.id)] || line.tiers[line.tiers.length - 1])[0], desc: line.desc + (line.id === 'thrust' || line.id === 'radar' || line.id === 'sign' ? ' It shows up on your UFO.' : line.id === 'grill' ? ' Your stove gets an upgrade you can see.' : ' You\'ll see it on your alien.'), price: () => (line.tiers[tier(line.id)] || [0, 0])[1], model: () => buildUpgradeModel(line.id, tier(line.id) + 1), state: () => tier(line.id) >= line.tiers.length ? (line.anyPlanet ? 'SOLD OUT' : 'MAXED') : (tier(line.id) >= cap && !line.anyPlanet) ? 'NEXT PLANET' : 'ok', buy: () => { S.tiers[line.id] = tier(line.id) + 1; applyUfoUpgrades(); } });
  }
  for (const c of COSMETICS.filter(c => c.price > 0 && c.planet === pi)) items.push({ key: c.id, name: c.name, desc: c.slot === 'hat' ? 'A hat for your alien. Equip it in the Wardrobe.' : 'A new paint job for your UFO. Apply it in the Wardrobe.', price: () => c.price, model: () => c.slot === 'hat' ? buildHat(c.id) : paintCanModel(c.color), state: () => S.owned[c.id] ? 'SOLD OUT' : 'ok', buy: () => { S.owned[c.id] = 1; } });
  return items;
}
function giveBombsShop(n) { S.weapons.bomb = 1; S.bombs = Math.min(BOMB.max, S.bombs + n); if (!S.loadout[1]) S.loadout[1] = 'bomb'; rebuildGun(); }
const shopItemName = it => typeof it.name === 'function' ? it.name() : it.name;
function fitModel(m, size) { const b = new THREE.Box3().setFromObject(m); const s = b.getSize(new THREE.Vector3()); const k = size / Math.max(s.x, s.y, s.z, 0.01); m.scale.multiplyScalar(k); const b2 = new THREE.Box3().setFromObject(m); m.position.y -= b2.min.y; return m; }
function stockShelves(first) { // (re)fill shelf slots; only slots whose state changed get rebuilt
  if (!D || D.sub !== 'shop') return;
  const items = shopItems(D.shop.town);
  D.ints = D.ints.filter(i => i.kind !== 'shelf');
  D.shop.slots.forEach((slot, i) => {
    const it = items[i];
    const key = it ? it.key + '|' + it.state() + '|' + shopItemName(it) + '|' + it.price() : 'empty';
    if (key !== slot.key) {
      slot.key = key; slot.item = it; const h = slot.holder; while (h.children.length) h.remove(h.children[0]);
      if (it) {
        const st = it.state();
        if (st === 'SOLD OUT' || st === 'MAXED') h.add(soldOutSign(st));
        else {
          const m = it.model(); if (m.userData && m.userData.muzzle) m.rotation.y = Math.PI / 2; fitModel(m, 0.62); h.add(m);
          const tag = textSprite(st === 'ok' ? '$' + it.price() : st, st === 'ok' ? '#1b1230' : '#c62828', 'rgba(255,248,231,.95)', 0.12); tag.material.depthTest = true; tag.position.set(0, 0.62, 0.25); h.add(tag);
        }
      }
    }
    if (it) { h_world(slot); D.ints.push({ kind: 'shelf', slot, item: it, pos: slot.wpos, aim: true, range: 2.6 }); }
  });
  function h_world(slot) { slot.holder.updateMatrixWorld(true); slot.wpos = slot.holder.getWorldPosition(new THREE.Vector3()); slot.wpos.y += 0.3; }
}
function shelfPrompt(it) {
  const st = it.item.state(), E = glyph('interact');
  if (st === 'SOLD OUT' || st === 'MAXED') return `${shopItemName(it.item)} — <b>${st === 'MAXED' ? 'maxed out' : 'sold out'}</b>`;
  return `${E} Look at <b>${shopItemName(it.item)}</b> ${st === 'ok' ? `— $${it.item.price()}` : `<small>(${st.toLowerCase()})</small>`}`;
}
function openItemDialog(slot) {
  const it = slot.item; if (!it) return;
  const st = it.state(), price = it.price();
  const why = { 'NEED WEAPON': 'You need to own the weapon first.', 'NEXT PLANET': 'This upgrade is sold on a later planet.', FULL: `You can only carry ${BOMB.max} bombs.` }[st];
  const m = UI.open(`<div class="split"><div><div class="preview small" id="iprev"></div><p class="dim hint">Drag to rotate</p></div><div>
    <h2>${shopItemName(it)}</h2><p>${it.desc}</p><p class="gold">$${price}</p>${why ? `<p class="bad">${why}</p>` : ''}
    ${st === 'ok' ? btn(`Buy for $${price}`, () => { if (S.money < price) return toast('Not enough money!'); S.money -= price; it.buy(); sfx.coin(); save(); UI.close(); requestLock(); stockShelves(); }, S.money < price ? 'disabled' : '') : ''}${btn('Back', () => { UI.close(); requestLock(); })}</div></div>`, { onBack: () => { UI.close(); requestLock(); } });
  setTimeout(() => makePreview(m.el.querySelector('#iprev'), () => { const g = new THREE.Group(); const md = it.model(); if (md.userData && md.userData.muzzle) md.rotation.y = Math.PI / 2; fitModel(md, 2.2); md.position.y += 0.6; g.add(md); return g; }), 0);
}

// ---------- Homes ----------
function registerHome(h, town, i, race, rnd) {
  const rot = h.rotation.y, out = (h.userData.box ? h.userData.box.hd : h.userData.radius + 0.3) + 0.9;
  const door = new THREE.Vector3(h.position.x + Math.sin(rot) * out, h.position.y, h.position.z + Math.cos(rot) * out);
  const home = { key: town.def.id + '_' + i, town, race, door, rot, chest: rnd() < 0.3, resident: rnd() < 0.35, seed: Math.floor(rnd() * 1e6) };
  (W.homes = W.homes || []).push(home); return home;
}
function enterHome(home) {
  enterBuilding(() => {
    const rnd = mulberry32(home.seed);
    D = newInteriorState('house', { pos: home.door.clone(), yaw: home.rot }, `A ${W.p.raceName.replace(/s$/, '')} home`);
    const room = buildHouseInterior(D.group, home.race, D.walls, rnd);
    D.ints.push({ kind: 'exit', pos: room.door, label: 'Leave the house', range: 2.2 });
    const ps = planetState(W.p.id); ps.cleared = ps.cleared || {};
    if (home.chest) {
      const c = buildChest(false); c.position.copy(room.chestSpot); c.rotation.y = room.chestSpot.x < 0 ? Math.PI / 2 : -Math.PI / 2; D.group.add(c);
      const opened = !!ps.cleared['hc_' + home.key]; if (opened) c.userData.lid.rotation.x = -1.9;
      D.walls.push({ x1: c.position.x - 0.8, x2: c.position.x + 0.8, z1: c.position.z - 0.8, z2: c.position.z + 0.8, on: true });
      D.ints.push({ kind: 'housechest', pos: c.position, obj: c, home, label: 'Open the chest', range: 2.4, opened });
    }
    if (home.resident) {
      const lines = RESIDENT_LINES[home.race] || ['Hello!'];
      const n = interiorNPC(home.race, room.residentSpot, pick(LOCAL_NAMES[home.race] || ['Resident']), 'resident', 0);
      D.ints.push({ kind: 'resident', pos: room.residentSpot, label: `Talk to ${n.name}`, range: 2.6, npc: n, line: pick(lines) });
    }
    P.pos.copy(room.spawn); P.yaw = 0; P.pitch = 0;
  });
}

// ---------- interior interaction ----------
function findInteriorInteract() {
  const cam = camera.getWorldPosition(new THREE.Vector3()), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  let best = null, bs = -1e9;
  for (const it of D.ints) {
    if (it.opened) continue;
    const dx = it.pos.x - P.pos.x, dz = it.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d > it.range) continue;
    let score;
    if (it.aim) { const v = it.pos.clone().sub(cam); const dist = v.length(); const dot = v.normalize().dot(fwd); if (dot < 0.9) continue; score = dot * 10 - dist * 0.3; }
    else { const dot = d < 0.8 ? 1 : (dx * fwd.x + dz * fwd.z) / d; if (dot < 0.3) continue; score = 5 + dot - d * 0.5; }
    if (score > bs) { bs = score; best = { type: 'dungeon', it }; }
  }
  return best;
}
function interiorPrompt(it) {
  if (it.kind === 'shelf') return shelfPrompt(it);
  return `${glyph('interact')} ${it.label}`;
}
function interiorInteract(it) {
  if (it.kind === 'exit') return exitDungeon(false);
  if (it.kind === 'shelf') return openItemDialog(it.slot);
  if (it.kind === 'keeper') return UI.open(`<h2>${it.npc.name}</h2><p class="speech">“Welcome to the ${D.shop.town.def.name} General Store! Have a look around the shelves — walk up to anything that catches your eye. Or I can read you the whole catalog.”</p>${btn('📜 Show me the catalog', () => { UI.close(); openTownShop(D.shop.town); })}${btn('Just browsing', () => { UI.close(); requestLock(); })}`);
  if (it.kind === 'resident') return UI.open(`<h2>${it.npc.name}</h2><p class="speech">“${it.line}”</p>${btn('Bye', () => { UI.close(); requestLock(); })}`);
  if (it.kind === 'housechest') {
    it.opened = true; it.obj.userData.lid.rotation.x = -1.9; const ps = planetState(W.p.id); ps.cleared = ps.cleared || {}; ps.cleared['hc_' + it.home.key] = 1;
    const got = rollLoot('chest'); toast(`📦 Hidden chest: ${got}`); floatText('📦 ' + got, it.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), '#ffe082');
  }
}
function updateInterior(dt) {
  for (const n of D.npcs) {
    if (n.hop > 0) n.hop = Math.max(0, n.hop - dt * 1.6);
    n.pos.y = (n.baseY || 0) + (n.obj.userData.bobY || 0) + (n.hop > 0 ? Math.sin(n.hop / 0.35 * Math.PI) * 0.5 : 0);
    const dp = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z); if (dp < 7) n.obj.rotation.y = Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z);
    animateModel(n.obj, GAME.t, false);
  }
  if (D.sub === 'shop') { D.restockT = (D.restockT || 0) - dt; if (D.restockT <= 0) { D.restockT = 0.5; stockShelves(); } }
}

// ---------- UFO: land tilted to match the slope ----------
function ufoFit(x, z, yaw) {
  const pts = [[0, 0]]; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pts.push([Math.cos(a) * 4.5, Math.sin(a) * 4.5], [Math.cos(a) * 7.0, Math.sin(a) * 7.0]); }
  let sxx = 0, szz = 0, sxz = 0, sxy = 0, szy = 0, sy = 0; const ys = pts.map(([dx, dz]) => W.H(x + dx, z + dz));
  pts.forEach(([dx, dz], i) => { sxx += dx * dx; szz += dz * dz; sxz += dx * dz; sxy += dx * ys[i]; szy += dz * ys[i]; sy += ys[i]; });
  const n = pts.length, c0 = sy / n, det = sxx * szz - sxz * sxz;
  let gx = det ? (sxy * szz - szy * sxz) / det : 0, gz = det ? (szy * sxx - sxy * sxz) / det : 0;
  const maxS = Math.tan(0.3), mag = Math.hypot(gx, gz); if (mag > maxS) { gx *= maxS / mag; gz *= maxS / mag; } // at most ~17°
  let lift = 0; pts.forEach(([dx, dz], i) => { lift = Math.max(lift, ys[i] - (c0 + gx * dx + gz * dz)); }); // never sink into bumps
  const c = Math.cos(yaw), s = Math.sin(yaw), la = gx * c - gz * s, lb = gx * s + gz * c; // slope in the saucer's own frame
  return { y: c0 + lift + UFO_DIM.landH, tiltX: -Math.atan(lb), tiltZ: Math.atan(la) };
}
function ufoFloorY(x, z) { // height of the (possibly tilted) kitchen floor under a world point
  U.obj.updateMatrixWorld(true);
  const p0 = U.obj.localToWorld(new THREE.Vector3(0, UFO_DIM.floor, 0)), n = new THREE.Vector3(0, 1, 0).applyQuaternion(U.obj.quaternion);
  return p0.y - (n.x * (x - p0.x) + n.z * (z - p0.z)) / n.y;
}
function placePlayerInUFO(lx, lz, faceWindow = true) {
  const p = ufoWorld(new THREE.Vector3(lx, 0, lz)); P.pos.set(p.x, ufoFloorY(p.x, p.z), p.z); P.vy = 0; P.mode = 'foot';
  if (faceWindow) P.yaw = U.yaw + Math.PI; P.pitch = -0.05;
}

// ---------- Reset UFO to the nearest town's landing pad ----------
function resetUFO() {
  if (D) return toast('Head outside first!');
  if (service && service.mode === 'feast') return toast('Not during the feast!');
  if (service) closeShop('manual');
  UI.closeAll();
  let pad, name;
  if (W.p.home) { pad = { x: 0, z: 30 }; name = 'the home pad'; }
  else { const t = W.towns.slice().sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; pad = { x: t.x, z: t.z + 40 }; name = t.def.name + '\'s landing pad'; }
  if (P.mode === 'pilot') { const ls = localSeat(); if (ls >= 0) leaveSeat(ls); }
  placeUFO(pad.x, pad.z, Math.PI);
  setRamp(true);
  const out = ufoWorld(polarPt(UFO_DIM.doorPhi, UFO_DIM.rFloor + UFO_DIM.rampLen + 2, 0));
  P.mode = 'foot'; gunRig.visible = true; P.pos.set(out.x, W.H(out.x, out.z), out.z); P.vy = 0; P.yaw = Math.atan2(-(U.pos.x - out.x), -(U.pos.z - out.z)); P.pitch = 0;
  toast(`🛸 Tractor-beamed your UFO to ${name}.`, 3000); requestLock(); save();
}

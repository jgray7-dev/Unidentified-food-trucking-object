// ===================== REVISION 1: DUNGEONS, ENEMIES, CHESTS, MONEY MUNCHER, TOWN SERVICES =====================
let D = null; // the dungeon you're currently inside (null = overworld)
const ROOM = 22, HALL = 6, WALL_H = 6;

function planetState(pid) { const p = S.planets[pid] || (S.planets[pid] = { towns: {} }); p.chests = p.chests || {}; p.dungeons = p.dungeons || {}; return p; }
const tier = id => (S.tiers && S.tiers[id]) || 0;
const planetCap = () => (typeof W.index === 'number' ? W.index : 3) + 1;

// ---------- Overworld placement (called from buildWorld) ----------
function pickDungeonSpots(p, rnd) {
  if (p.home) return [];
  const spots = [], start = { x: p.towns[0].pos[0], z: p.towns[0].pos[1] + 40 };
  for (let tries = 0; tries < 400 && spots.length < 3; tries++) {
    const x = (rnd() - 0.5) * (WORLD - 70) * 2, z = (rnd() - 0.5) * (WORLD - 70) * 2;
    if (p.towns.some(t => Math.hypot(x - t.pos[0], z - t.pos[1]) < 110)) continue;
    if (spots.some(s => Math.hypot(x - s.x, z - s.z) < 140)) continue;
    if (Math.hypot(x - start.x, z - start.z) < 60) continue;
    spots.push({ x, z });
  }
  return spots;
}
function placeOverworldExtras(rnd, spots) {
  const ps = planetState(W.p.id);
  W.dungeons = []; W.chests = []; W.services = W.services || [];
  spots.forEach((s, i) => {
    const y = W.H(s.x, s.z), theta = Math.atan2(-s.x, -s.z);
    const done = !!ps.dungeons[i];
    const obj = buildDungeonEntrance(done); obj.position.set(s.x, y - 0.4, s.z); obj.rotation.y = theta; W.group.add(obj);
    const door = new THREE.Vector3(s.x + Math.sin(theta) * 4.7, y, s.z + Math.cos(theta) * 4.7);
    const dg = { type: 'dungeon', i, x: s.x, z: s.z, obj, door, theta, done };
    W.dungeons.push(dg);
    if (i === 2 && !done) addBlocker('rubble', 'd' + i, s.x + Math.sin(theta) * 7.2, s.z + Math.cos(theta) * 7.2, dg); // one dungeon per planet is buried
  });
  let made = 0;
  for (let tries = 0; tries < 300 && made < 14; tries++) {
    const x = (rnd() - 0.5) * WORLD * 1.8, z = (rnd() - 0.5) * WORLD * 1.8;
    if (nearTown(x, z, 50) || W.H(x, z) < W.waterY + 0.5 || W.dungeons.some(d => Math.hypot(x - d.x, z - d.z) < 18)) continue;
    const i = made++, opened = !!ps.chests[i];
    const obj = buildChest(false); obj.position.set(x, W.H(x, z), z); obj.rotation.y = rnd() * 6.28; W.group.add(obj);
    if (opened) obj.userData.lid.rotation.x = -1.9;
    const ch = { type: 'chest', i, obj, pos: obj.position, opened };
    W.chests.push(ch);
    if (!opened && i % 5 === 3) addBlocker('rubble', 'c' + i, x, z, ch);
    if (!opened && i % 5 === 1) addBlocker('vines', 'c' + i, x, z, ch);
  }
}
function addTownServices(town, rnd) {
  const defs = [['shop', Math.PI / 2 + 0.8], ['medic', Math.PI / 2 - 0.8]];
  for (const [kind, a] of defs) {
    const r = 25, x = town.x + Math.cos(a) * r, z = town.z + Math.sin(a) * r;
    const obj = kind === 'shop' ? buildShopBuilding() : buildClinicV2(W.p.race);
    const th = Math.atan2(-Math.cos(a), -Math.sin(a));
    obj.position.set(x, W.H(x, z), z); obj.rotation.y = th; W.group.add(obj);
    W.houses.push({ x, z, box: { hw: 3.55, hd: kind === 'shop' ? 3.1 : 3.5 }, rot: th });
    const door = new THREE.Vector3(x + Math.sin(th) * 4.7, W.H(x, z), z + Math.cos(th) * 4.7);
    const svc = { kind, town, door, obj };
    if (kind === 'medic') { // a local works the counter
      const nx = x + Math.sin(th) * 1.3, nz = z + Math.cos(th) * 1.3;
      svc.npc = spawnNPC(W.p.race, nx, nz, { kind: 'medic', name: MEDIC_NAMES[W.p.race] || 'Doctor', town, face: th, fixed: true });
      svc.npc.pos.y = W.H(x, z);
    }
    W.services.push(svc);
  }
}
const SERVICE_ANGLES = [Math.PI / 2 + 0.8, Math.PI / 2 - 0.8];

// ---------- Loot ----------
function planetIngredients() { return W.p.home ? [] : Object.keys(ITEMS).filter(k => W.p.towns.some(t => DISHES[t.dish].needs[k])); }
function rollLoot(kind) {
  const big = kind === 'dungeon';
  const out = []; const pi = typeof W.index === 'number' ? W.index : 0;
  const money = Math.round((big ? 90 + Math.random() * 70 : 18 + Math.random() * 40) * (1 + pi * 0.3));
  S.money += money; out.push(`$${money}`);
  const ings = planetIngredients();
  if (ings.length && Math.random() < (big ? 1 : 0.5)) { const it = pick(ings); const n = 1 + Math.floor(Math.random() * (big ? 3 : 2)); addItem(it, n); out.push(`${n}× ${ITEMS[it].name}`); }
  const pool = COSMETICS.filter(c => c.price === -2 && !S.owned[c.id]);
  if (pool.length && Math.random() < (big ? 0.45 : 0.12)) { const c = pick(pool); S.owned[c.id] = 1; out.push(`✨ ${c.name}`); }
  sfx.coin(); save();
  return out.join(' + ');
}
function openChest(c) {
  c.opened = true; planetState(W.p.id).chests[c.i] = true; c.obj.userData.lid.rotation.x = -1.9;
  const got = rollLoot('chest');
  floatText('📦 ' + got, c.pos.clone().add(new THREE.Vector3(0, 2, 0)), '#ffe082'); toast(`📦 Chest: ${got}`);
}

// ---------- Town services ----------
function useService(s) {
  if (s.kind === 'medic') {
    const name = s.npc ? s.npc.name : 'Doctor', hurt = P.hp < maxHP();
    const line = { splashiest: 'Blub! Sprung a leak, have we?', flingling: 'Hmm, you look a bit… bent out of shape.', robonian: 'SCANNING… ORGANIC DAMAGE DETECTED.', camflon: 'Ah, a patient. Do try to keep your corners intact.' }[W.p.race] || 'How are you feeling?';
    return UI.open(`<h2>✚ ${name} <small>${s.town.def.name} Medic</small></h2><p class="speech">“${hurt ? line : 'You look perfectly healthy to me! Come back if anything bites you.'}”</p><p>Health: <b>${Math.ceil(P.hp)} / ${maxHP()}</b></p>
      ${btn('✚ Heal me (free)', () => { P.hp = maxHP(); sfx.good(); UI.close(); requestLock(); toast('✚ All patched up — good as new!'); }, hurt ? '' : 'disabled')}${btn('Bye', () => { UI.close(); requestLock(); })}`);
  }
  enterShop(s);
}
function openTownShop(town) {
  const cap = planetCap(); const tIdx = W.towns.indexOf(town);
  let m;
  const buy = (price, fn) => { if (S.money < price) return; S.money -= price; fn(); sfx.coin(); save(); m.refresh(); };
  const priceBtn = (price, fn, extraDisabled = false) => btn('$' + price, () => buy(price, fn), S.money < price || extraDisabled ? 'disabled' : '');
  const upgradeRow = l => {
    if (l.anyPlanet && tier(l.id) >= l.tiers.length) return `<div class="row"><div><b>${l.tiers[0][0]}</b> <small class="dim">${l.cat}</small><br><small>${l.desc}</small></div><span class="good">Owned</span></div>`;
    const lv = tier(l.id), next = l.tiers[lv];
    let right;
    if (!next) right = '<span class="good">MAXED</span>';
    else if (lv >= cap && !l.anyPlanet) right = `<span class="dim">Lv${lv + 1} on a later planet</span>`;
    else right = priceBtn(next[1], () => { S.tiers[l.id] = lv + 1; if (l.weapon) rebuildGun(); toast(`Bought ${next[0]}!`); });
    return `<div class="row"><div><b>⬆️ ${next ? next[0] : l.tiers[l.tiers.length - 1][0]}</b> <small class="dim">Upgrade · Lv ${lv}/${l.tiers.length}</small><br><small>${l.desc}</small></div>${right}</div>`;
  };
  // Everything for one weapon in one place: the weapon itself, its upgrades and its skins
  const weaponBlock = (w, heading) => {
    const def = WEAPONS[w], owned = !!S.weapons[w];
    let rows = '';
    if (w === 'bomb') {
      rows += `<div class="row"><div><b>💣 ${def.name}</b> <small class="dim">you have ${S.bombs}/${BOMB.max}</small><br><small>${def.desc}</small></div><div class="chips">${btn('×1 $' + def.price, () => buy(def.price, () => giveBombs(1)), S.money < def.price || S.bombs >= BOMB.max ? 'disabled' : '')}${btn('×3 $' + BOMB.packPrice, () => buy(BOMB.packPrice, () => giveBombs(3)), S.money < BOMB.packPrice || S.bombs > BOMB.max - 3 ? 'disabled' : '')}</div></div>`;
    } else if (w !== 'raygun') {
      rows += `<div class="row"><div><b>🔫 ${def.name}</b><br><small>${def.desc}</small></div>${owned ? '<span class="good">Owned</span>' : priceBtn(def.price, () => { S.weapons[w] = 1; if (!S.loadout[1]) S.loadout[1] = w; rebuildGun(); toast(`🔫 Bought the ${def.name}! ${S.loadout.includes(w) ? 'It\'s in your second slot — swap with ' + glyph('swap') + '.' : 'Equip it at the Armory in your UFO.'}`, 5000); })}</div>`;
    }
    const line = UPGRADE_LINES.find(l => l.weapon === w);
    if (line) rows += owned ? upgradeRow(line) : `<div class="row dim"><div><b>⬆️ ${def.name} upgrades</b><br><small>Buy the ${def.name} first.</small></div></div>`;
    if (SKINNABLE.includes(w)) {
      const skins = WEAPON_SKINS.filter(s => s.price > 0).map(sk => { const key = 'wskin_' + w + '_' + sk.id;
        return `<div class="row"><div><span class="sw" style="background:${hex(sk.body)}"></span><b>${sk.name}</b> <small class="dim">${def.name} skin</small></div>${S.owned[key] ? '<span class="good">Owned</span>' : owned ? priceBtn(sk.price, () => { S.owned[key] = 1; toast(`Bought ${sk.name}! Apply it at the Armory in your UFO.`); }) : '<span class="dim">Needs weapon</span>'}</div>`; }).join('');
      rows += skins;
    }
    return `<div class="shopblock"><h3>${heading}</h3>${rows}</div>`;
  };
  const giveBombs = n => { S.weapons.bomb = 1; S.bombs = Math.min(BOMB.max, S.bombs + n); if (!S.loadout[1]) S.loadout[1] = 'bomb'; rebuildGun(); tip('bombbuy', `Bombs go in a weapon slot — ${S.loadout.includes('bomb') ? 'they\'re in your second slot now. Swap with ' + glyph('swap') + '.' : 'equip them at the Armory in your UFO.'}`); };
  const render = () => {
    ensureWeaponSave();
    const pi = typeof W.index === 'number' ? W.index : 0;
    const featured = WEAPON_ORDER.find(w => WEAPONS[w].planet === pi);
    const earlier = WEAPON_ORDER.filter(w => w !== 'raygun' && WEAPONS[w].planet < pi);
    let html = featured ? weaponBlock(featured, `⭐ New on ${W.p.name}: ${WEAPONS[featured].name}`) : '';
    html += weaponBlock('raygun', '🔫 Ray Gun');
    if (earlier.length) html += earlier.map(w => weaponBlock(w, WEAPONS[w].name + ' <small class="dim">(from an earlier planet)</small>')).join('');
    // non-weapon gear is still split between the two towns
    const gear = UPGRADE_LINES.filter(l => !l.weapon && l.stock === tIdx).map(upgradeRow).join('');
    const cos = COSMETICS.filter(c => c.price > 0 && c.planet === W.index).map(c => `<div class="row"><div><b>${c.slot === 'ufo' ? `<span class="sw" style="background:${hex(c.color)}"></span>` : '🎩 '}${c.name}</b> <small class="dim">${c.slot === 'hat' ? 'Hat' : 'UFO paint'}</small></div>${S.owned[c.id] ? '<span class="good">Owned</span>' : priceBtn(c.price, () => { S.owned[c.id] = 1; toast(`Bought ${c.name}! Equip it in your UFO's Wardrobe.`); })}</div>`).join('');
    const other = W.towns.find((t, i) => i !== tIdx);
    return `<h2>🛒 ${town.def.name} General Store <small>$${S.money}</small></h2>
      <p class="dim">Upgrades on ${W.p.name} go up to <b>Lv ${cap}</b>. Every store sells weapons, weapon upgrades and weapon skins.${other ? ` ${other.def.name}'s store has the ${tIdx === 0 ? 'armor & gadgets' : 'kitchen gear & vehicles'}.` : ''}</p>
      ${html}<div class="shopblock"><h3>${tIdx === 0 ? '🍳 Kitchen & vehicles' : '🛡️ Armor & gadgets'}</h3>${gear}</div>${cos ? '<div class="shopblock"><h3>🎩 Cosmetics</h3>' + cos + '</div>' : ''}${btn('Leave', () => UI.close())}`;
  };
  m = UI.view(render);
}

// ---------- Money Muncher (rare overworld spawn) ----------
function updateMuncherSpawner(dt) {
  if (W.p.home) return;
  if (W.muncher) return updateMuncher(W.muncher, dt);
  W.muncherT = (W.muncherT ?? MUNCHER.rollEvery) - dt;
  if (W.muncherT > 0) return;
  W.muncherT = MUNCHER.rollEvery;
  if (Math.random() < MUNCHER.chancePerRoll) spawnMuncher();
}
function spawnMuncher() {
  let x, z, tries = 0;
  do { const a = Math.random() * 6.28, r = 90 + Math.random() * 90; x = clamp(P.pos.x + Math.cos(a) * r, -WORLD + 30, WORLD - 30); z = clamp(P.pos.z + Math.sin(a) * r, -WORLD + 30, WORLD - 30); tries++; }
  while (tries < 30 && (nearTown(x, z, 60) || W.H(x, z) < W.waterY));
  const obj = buildMuncher(); obj.position.set(x, W.H(x, z), z); W.group.add(obj);
  const m = { obj, pos: obj.position, hp: MUNCHER.hp, state: 'calm', t: 0, life: MUNCHER.lifetime, yaw: Math.random() * 6, target: null, flash: 0 };
  m.onHit = (dmg, pt) => {
    m.hp -= dmg; m.flash = 0.15; m.state = 'flee'; m.t = 5; sfx.hit(); floatText('-' + dmg, pt, '#ff8a80');
    if (m.hp <= 0) killMuncher(m); else if (Math.random() < 0.3) floatText(pick(['“Not my money!”', '“Yoink!”', '“Catch me if you can!”']), m.pos.clone().add(new THREE.Vector3(0, 5.5, 0)), '#fff');
  };
  obj.traverse(o => o.userData.ent = m);
  W.muncher = m;
  if (tier('radar')) toast('📡 <b>Money Munch Radar:</b> a Money Muncher just appeared on this planet! It\'s on your map.', 6000);
  return m;
}
function updateMuncher(m, dt) {
  m.life -= dt; m.t -= dt;
  const d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z);
  if (m.life <= 0 && d > 80) { W.group.remove(m.obj); W.muncher = null; if (tier('radar')) toast('📡 The Money Muncher slipped away with its loot…'); return; }
  let speed = 0, want = m.yaw;
  if (m.state === 'flee') {
    if (m.t > 0) { speed = MUNCHER.fleeSpeed; want = Math.atan2(m.pos.x - P.pos.x, m.pos.z - P.pos.z) + Math.sin(GAME.t * 2) * 0.4; }
    else { m.state = 'tired'; m.t = 3; floatText('*huff huff*', m.pos.clone().add(new THREE.Vector3(0, 5, 0)), '#fff'); }
  } else if (m.state === 'tired') { if (m.t <= 0) { m.state = 'calm'; } }
  else {
    if (!m.target || m.t <= 0) { m.target = new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 40, 0, m.pos.z + (Math.random() - 0.5) * 40); m.t = 4 + Math.random() * 4; }
    if (Math.hypot(m.target.x - m.pos.x, m.target.z - m.pos.z) > 2) { speed = MUNCHER.calmSpeed; want = Math.atan2(m.target.x - m.pos.x, m.target.z - m.pos.z); }
  }
  if (speed) {
    let dd = want - m.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); m.yaw += dd * Math.min(1, dt * 5);
    let nx = m.pos.x + Math.sin(m.yaw) * speed * dt, nz = m.pos.z + Math.cos(m.yaw) * speed * dt;
    if (Math.abs(nx) > WORLD - 25 || Math.abs(nz) > WORLD - 25) { m.yaw += Math.PI * 0.6; nx = m.pos.x; nz = m.pos.z; }
    if (nearTown(nx, nz, 45)) { m.yaw += Math.PI * 0.5; } else { m.pos.x = nx; m.pos.z = nz; }
  }
  m.pos.y = W.H(m.pos.x, m.pos.z);
  m.obj.rotation.y = m.yaw; animateModel(m.obj, GAME.t * (speed > 5 ? 1.8 : 1), speed > 0);
  if (m.obj.userData.bag) m.obj.userData.bag.rotation.z = Math.sin(GAME.t * (speed > 5 ? 14 : 4)) * 0.12;
  m.flash -= dt; m.obj.userData.body.material = m.flash > 0 ? mat(0xffffff, { emissive: 0xffffff }) : mat(0x6e6e78);
}
function killMuncher(m) {
  deathBurst(m.obj, W.group); W.group.remove(m.obj); W.muncher = null; recordKill('muncher');
  const pi = typeof W.index === 'number' ? W.index : 0;
  const value = Math.round(120 + Math.random() * 60 + pi * 40);
  const bag = buildCoin(true); bag.position.set(m.pos.x, W.H(m.pos.x, m.pos.z), m.pos.z); W.group.add(bag);
  W.drops.push({ obj: bag, money: value });
  toast(`💰 You toppled the Money Muncher! Grab the bag of <b>$${value}</b>.`);
}

// ---------- Dungeon interior ----------
function enterDungeon(dg) {
  if (dg.done) return toast('🏳️ You already conquered this dungeon.');
  if (U.open) return toast('Close your shop before heading into a dungeon!');
  $('fade').classList.add('on');
  setTimeout(() => {
    buildDungeon(dg);
    $('fade').classList.remove('on'); requestLock();
    tip('dungeon', `You crept into the dungeon… ${glyph('interact')} at the entrance door to leave (when it isn't sealed).`);
  }, 600);
}
function buildDungeon(dg) {
  const seed = 9001 + (typeof W.index === 'number' ? W.index : 7) * 131 + dg.i * 17;
  const rnd = mulberry32(seed);
  const pi = typeof W.index === 'number' ? W.index : 0;
  const types = ['combat', rnd() < 0.5 ? 'trap' : 'puzzle', rnd() < 0.5 ? 'combat' : (rnd() < 0.5 ? 'puzzle' : 'trap'), 'treasure'];
  if (types[1] === types[2]) types[2] = 'combat';
  const g = new THREE.Group(); scene.add(g);
  D = { dg, group: g, rnd, rooms: [], walls: [], enemies: [], shots: [], doors: [], spikes: [], crystals: [], targets: [], coins: [], ints: [], lights: [], scale: { hp: 1 + pi * 0.35, dmg: 1 + pi * 0.25 }, hurtSpikeT: 0, ret: { pos: dg.door.clone(), yaw: dg.theta } };
  W.group.visible = false;
  D.savedFog = scene.fog; D.savedBg = scene.background;
  scene.fog = new THREE.Fog(0x0b0812, 8, 55); scene.background = new THREE.Color(0x0b0812); hemi.intensity = 0.45;
  const floorM = 0x4d4a5a, wallM = 0x6f6b80;
  types.forEach((type, i) => {
    const cz = -i * (ROOM + HALL);
    const room = { i, type, cz, z1: cz - ROOM / 2, z2: cz + ROOM / 2, entered: false, cleared: type === 'trap' || type === 'treasure' };
    D.rooms.push(room);
    const fl = mesh(G.box(ROOM, 0.4, ROOM), floorM); fl.position.set(0, -0.2, cz); g.add(fl);
    const ce = mesh(G.box(ROOM + 2, 0.5, ROOM + 2), 0x2a2733); ce.position.set(0, WALL_H + 0.25, cz); g.add(ce);
    // walls: south (door gap unless first room), north (gap unless last), east, west
    const h = ROOM / 2;
    addWall(-h - 0.5, -h + 0.5, room.z1, room.z2, wallM);
    addWall(h - 0.5, h + 0.5, room.z1, room.z2, wallM);
    const hasN = i < types.length - 1, hasS = i > 0;
    if (hasN) { addWall(-h, -2, room.z1 - 0.5, room.z1 + 0.5, wallM); addWall(2, h, room.z1 - 0.5, room.z1 + 0.5, wallM); } else addWall(-h, h, room.z1 - 0.5, room.z1 + 0.5, wallM);
    if (hasS) { addWall(-h, -2, room.z2 - 0.5, room.z2 + 0.5, wallM); addWall(2, h, room.z2 - 0.5, room.z2 + 0.5, wallM); } else addWall(-h, h, room.z2 - 0.5, room.z2 + 0.5, wallM);
    if (hasN) { // hallway to next room
      const hz1 = room.z1 - HALL, hz2 = room.z1;
      addWall(-2.5, -2, hz1, hz2, wallM); addWall(2, 2.5, hz1, hz2, wallM);
      const hf = mesh(G.box(4, 0.4, HALL), floorM); hf.position.set(0, -0.2, (hz1 + hz2) / 2); g.add(hf);
      const hc = mesh(G.box(5, 0.5, HALL), 0x2a2733); hc.position.set(0, WALL_H + 0.25, (hz1 + hz2) / 2); g.add(hc);
      if (type !== 'trap' && type !== 'treasure') { // locked door at the north gap
        const dm = mesh(G.box(4.2, WALL_H, 0.8), 0x4e342e); dm.position.set(0, WALL_H / 2, room.z1); g.add(dm);
        for (const y of [1.2, 3, 4.8]) { const band = mesh(G.box(4.3, 0.2, 0.85), 0x9e9e9e); band.position.set(0, y - WALL_H / 2, 0); dm.add(band); }
        const w = { x1: -2, x2: 2, z1: room.z1 - 0.4, z2: room.z1 + 0.4, on: true };
        D.walls.push(w); D.doors.push({ room, obj: dm, wall: w, open: false, y: WALL_H / 2 });
      }
    }
    // light + torches
    const L = new THREE.PointLight(type === 'treasure' ? 0xffd54f : 0xffa860, 1.3, 34, 1.2); L.position.set(0, WALL_H - 1, cz); g.add(L); D.lights.push(L);
    for (const sx of [-1, 1]) { const t = mesh(G.cone(0.25, 0.55, 6), 0xff7a1a, { emissive: 0xff5500 }); t.position.set(sx * (h - 0.6), 3.6, cz); g.add(t); const st = mesh(G.box(0.15, 0.8, 0.15), 0x5d4037); st.position.set(sx * (h - 0.6), 3, cz); g.add(st); }
    // room contents
    if (type === 'combat') {
      const n = 3 + Math.min(pi, 2) + (i > 0 ? 1 : 0);
      room.spawns = [];
      for (let k = 0; k < n; k++) {
        const kind = k === 0 && i > 0 ? 'scowl' : pick(['flii', 'flii', 'bewmer', 'bewmer', i > 0 ? 'scowl' : 'flii'], rnd);
        room.spawns.push([kind, (rnd() - 0.5) * (ROOM - 6), cz - 2 - rnd() * (ROOM / 2 - 4)]);
      }
      if (hasS) { // a gate behind you that slams shut once you're in
        const gm = mesh(G.box(4.2, WALL_H, 0.8), 0x4e342e); gm.position.set(0, -WALL_H / 2, room.z2); g.add(gm);
        for (const y of [1.2, 3, 4.8]) { const band = mesh(G.box(4.3, 0.2, 0.85), 0x9e9e9e); band.position.set(0, y - WALL_H / 2, 0); gm.add(band); }
        const w = { x1: -2, x2: 2, z1: room.z2 - 0.4, z2: room.z2 + 0.4, on: false };
        D.walls.push(w); room.backGate = { obj: gm, wall: w, shut: false };
      }
      roomSign(room, 'Defeat every monster to unlock the door');
    } else if (type === 'trap') buildSpikes(room);
    else if (type === 'puzzle') (rnd() < 0.5 ? buildCrystalPuzzle : buildTargetPuzzle)(room);
    else if (type === 'treasure') {
      const c = buildChest(true); c.position.set(0, 0, room.z1 + 5); g.add(c);
      D.ints.push({ kind: 'bigchest', pos: c.position, obj: c, label: 'Open the treasure chest', range: 4 });
      for (let k = 0; k < 8; k++) { const coin = buildCoin(false); coin.position.set((rnd() - 0.5) * 10, 0, room.z1 + 4 + rnd() * 8); g.add(coin); D.coins.push({ obj: coin, v: 3 }); }
    }
  });
  // exit door in the first room's south wall
  const r0 = D.rooms[0];
  const ex = mesh(G.box(2.6, 3.4, 0.3), 0x3e2723); ex.position.set(0, 1.7, r0.z2 - 0.6); g.add(ex);
  const exSign = textSprite('EXIT', '#69f0ae', 'rgba(0,0,0,.6)', 0.9); exSign.position.set(0, 4, r0.z2 - 0.8); g.add(exSign);
  D.ints.push({ kind: 'exit', pos: new THREE.Vector3(0, 0, r0.z2 - 1), label: 'Leave dungeon', range: 3.5 });
  P.pos.set(0, 0, r0.z2 - 2.2); P.vy = 0; P.yaw = 0; P.pitch = 0; P.mode = 'foot'; gunRig.visible = true;

  function addWall(x1, x2, z1, z2, color) {
    const m = mesh(G.box(x2 - x1, WALL_H, z2 - z1), color); m.position.set((x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2); g.add(m);
    D.walls.push({ x1, x2, z1, z2, on: true });
  }
}
function roomSign(room, text) { const s = textSprite(text, '#ffe082', 'rgba(0,0,0,.55)', 0.7); s.material.depthTest = true; s.position.set(0, 4.6, room.z2 - 1.5); D.group.add(s); }

function spawnEnemy(kind, x, z, room) {
  const def = ENEMIES[kind];
  const obj = kind === 'flii' ? buildFlii() : kind === 'scowl' ? buildScowl() : buildBewmer();
  obj.position.set(x, kind === 'flii' ? 3 : 0, z); D.group.add(obj);
  const e = { kind, def, obj, pos: obj.position, room, hp: def.hp * D.scale.hp, yaw: Math.PI, state: 'idle', t: Math.random(), cd: 1 + Math.random(), flash: 0, baseMat: obj.userData.body.material };
  e.onHit = (dmg, pt) => {
    e.hp -= dmg; e.flash = 0.12; sfx.hit(); floatText('-' + dmg, pt, '#ff8a80');
    if (e.state === 'idle') e.state = 'active';
    if (e.hp <= 0) killEnemy(e);
  };
  obj.traverse(o => o.userData.ent = e);
  D.enemies.push(e);
}
function killEnemy(e) {
  e.dead = true; deathBurst(e.obj, D.group); D.group.remove(e.obj); recordKill(e.kind);
  const [a, b] = e.def.gold; const v = Math.round((a + Math.random() * (b - a)) * (1 + (D.scale.hp - 1) * 0.5));
  const coin = buildCoin(false); coin.position.set(e.pos.x, 0, e.pos.z); D.group.add(coin); D.coins.push({ obj: coin, v });
  beep(300, 0.15, 'square', 0.05, -200);
}

// --- Trap room: alternating spike tiles
function buildSpikes(room) {
  const n = 5, s = ROOM / n;
  for (let ix = 0; ix < n; ix++) for (let iz = 0; iz < n; iz++) {
    if (iz === n - 1 && ix === 2) continue; // safe landing tile at the entrance
    const x = -ROOM / 2 + s * (ix + 0.5), z = room.z1 + s * (iz + 0.5);
    const plate = mesh(G.box(s - 0.3, 0.05, s - 0.3), 0x3a3746); plate.position.set(x, 0.03, z); D.group.add(plate);
    const sp = new THREE.Group();
    for (let k = 0; k < 4; k++) { const c = mesh(G.cone(0.3, 1.3, 4), 0xcfd8dc); c.position.set((k % 2 - 0.5) * 1.6, 0.65, (Math.floor(k / 2) - 0.5) * 1.6); sp.add(c); }
    sp.position.set(x, -1.4, z); D.group.add(sp);
    D.spikes.push({ obj: sp, plate, x, z, half: s / 2, phase: (ix + iz) % 2, up: false });
  }
  for (let k = 0; k < 6; k++) { const coin = buildCoin(false); coin.position.set((D.rnd() - 0.5) * 16, 0, room.z1 + 2 + D.rnd() * 16); D.group.add(coin); D.coins.push({ obj: coin, v: 4 }); }
  roomSign(room, 'Watch your step!');
}
// --- Puzzle A: lights-out crystals (touching one flips it and its neighbours)
function buildCrystalPuzzle(room) {
  room.puzzle = 'crystals';
  const states = [true, true, true, true];
  const presses = [0, 1, 2, 3].sort(() => D.rnd() - 0.5).slice(0, 2);
  for (const p of presses) for (const j of [p - 1, p, p + 1]) if (j >= 0 && j < 4) states[j] = !states[j];
  [-6, -2, 2, 6].forEach((x, i) => {
    const ped = mesh(G.cyl(0.6, 0.8, 1.2, 8), 0x8a8799); ped.position.set(x, 0.6, room.z1 + 6); D.group.add(ped);
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), mat(0x263238)); cr.position.set(x, 1.8, room.z1 + 6); D.group.add(cr);
    const c = { i, on: states[i], obj: cr, room };
    D.crystals.push(c); D.walls.push({ x1: x - 0.7, x2: x + 0.7, z1: room.z1 + 5.3, z2: room.z1 + 6.7, on: true });
    D.ints.push({ kind: 'crystal', c, pos: new THREE.Vector3(x, 0, room.z1 + 6), label: 'Touch the crystal', range: 2.6 });
  });
  paintCrystals();
  roomSign(room, 'Light every crystal (each touch flips its neighbours too)');
}
function paintCrystals() { for (const c of D.crystals) c.obj.material = c.on ? mat(0x64ffda, { emissive: 0x1de9b6 }) : mat(0x263238); }
function touchCrystal(c) {
  for (const k of D.crystals) if (k.room === c.room && Math.abs(k.i - c.i) <= 1) k.on = !k.on;
  paintCrystals(); beep(500 + c.i * 120, 0.12, 'sine', 0.08);
  if (D.crystals.filter(k => k.room === c.room).every(k => k.on)) solveRoom(c.room);
}
// --- Puzzle B: hidden targets to shoot
function buildTargetPuzzle(room) {
  room.puzzle = 'targets';
  const PH = 3.5;
  for (const x of [-5, 0, 5]) { const pl = mesh(G.box(2, PH, 2), 0x5a5668); pl.position.set(x, PH / 2, room.cz - 1); D.group.add(pl); D.walls.push({ x1: x - 1, x2: x + 1, z1: room.cz - 2, z2: room.cz, on: true }); }
  const X = 'x', Z = 'z';
  const spots = [
    [-ROOM / 2 + 0.55, 3.5, room.cz + 4, Z],  // west wall
    [ROOM / 2 - 0.55, 2.0, room.cz - 6, Z],   // east wall
    [6, 4.2, room.z1 + 0.55, X],              // north wall, high up
    [0, 1.5, room.cz - 2.06, X],              // hidden behind the middle pillar
    [-5, PH + 0.75, room.cz - 1, X],          // perched on top of a pillar
  ];
  spots.sort(() => D.rnd() - 0.5).slice(0, 4).forEach(([x, y, z, axis]) => {
    const t = new THREE.Group();
    [[0.7, 0xffffff], [0.5, 0xe53935], [0.3, 0xffffff], [0.12, 0xe53935]].forEach(([rad, col], k) => t.add(mesh(G.cyl(rad, rad, 0.06 + k * 0.02, 16), col)));
    if (axis === Z) t.rotation.z = Math.PI / 2; else t.rotation.x = Math.PI / 2;
    t.position.set(x, y, z); D.group.add(t);
    const tgt = { obj: t, room, hit: false };
    tgt.onHit = () => {
      if (tgt.hit) return; tgt.hit = true; t.traverse(o => { if (o.material) o.material = mat(0x69f0ae, { emissive: 0x00c853 }); }); sfx.good();
      const left = D.targets.filter(k => k.room === room && !k.hit).length;
      if (!left) solveRoom(room); else toast(`🎯 ${left} target${left > 1 ? 's' : ''} left`, 1800);
    };
    t.traverse(o => o.userData.ent = tgt);
    D.targets.push(tgt);
  });
  roomSign(room, 'Shoot all 4 hidden targets');
}
function solveRoom(room) { room.cleared = true; }

function dungeonCollide(pos, r) {
  for (const w of D.walls) {
    if (!w.on) continue;
    const cx = clamp(pos.x, w.x1, w.x2), cz = clamp(pos.z, w.z1, w.z2);
    const dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz);
    if (d < r) {
      if (d > 1e-4) { pos.x = cx + dx / d * r; pos.z = cz + dz / d * r; }
      else { // inside the box: push out along the shortest axis
        const o = [[pos.x - w.x1 + r, -1, 0], [w.x2 - pos.x + r, 1, 0], [pos.z - w.z1 + r, 0, -1], [w.z2 - pos.z + r, 0, 1]].sort((a, b) => a[0] - b[0])[0];
        pos.x += o[1] * o[0]; pos.z += o[2] * o[0];
      }
    }
  }
}
function currentRoom() { return D.rooms.find(r => P.pos.z >= r.z1 - 0.5 && P.pos.z <= r.z2 + 0.5) || null; }

function updateDungeon(dt) {
  const room = currentRoom();
  // combat rooms wake up only once you're properly inside (no cheesing from the doorway)
  if (room && !room.entered && (room.type !== 'combat' || P.pos.z < room.z2 - (room.i === 0 ? 4.5 : 3))) {
    room.entered = true;
    if (room.type === 'combat') {
      for (const [kind, x, z] of room.spawns) { spawnEnemy(kind, x, z, room); const e = D.enemies[D.enemies.length - 1]; e.state = 'active'; floatText('💥', e.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), '#fff'); }
      if (room.backGate) { room.backGate.shut = true; room.backGate.wall.on = true; }
      if (room.i === 0) D.exitLocked = true;
      beep(100, 0.5, 'sawtooth', 0.07, -40); toast('🚪 The door slams shut behind you!', 1800);
    }
  }
  for (const r of D.rooms) if (r.backGate) { const want = r.backGate.shut && !r.cleared ? WALL_H / 2 : -WALL_H / 2; r.backGate.obj.position.y = lerp(r.backGate.obj.position.y, want, 1 - Math.exp(-dt * 10)); if (r.cleared) { r.backGate.wall.on = false; } }
  if (D.exitLocked && D.rooms[0].cleared) D.exitLocked = false;
  D.room = room;
  // enemies
  for (const e of D.enemies) {
    if (e.dead) continue;
    e.t += dt; e.cd -= dt;
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    const face = Math.atan2(dx, dz);
    if (e.state !== 'active' || GAME.dead) { animateEnemy(e, dt, false); continue; }
    let move = 0, dir = face;
    if (e.kind === 'flii') {
      if (!e.swoop) {
        e.pos.y = lerp(e.pos.y, 3 + Math.sin(e.t * 3) * 0.4, dt * 3);
        if (d > 5) move = e.def.speed; else if (e.cd <= 0) { e.swoop = 0.7; e.hitDone = false; }
        else { move = e.def.speed * 0.6; dir = face + Math.PI / 2; }
      } else {
        e.swoop -= dt; move = 14; e.pos.y = lerp(e.pos.y, 1.4, dt * 8);
        if (!e.hitDone && Math.hypot(dx, dz) < 1.4 && Math.abs(P.pos.y + 1.2 - e.pos.y) < 1.6) { e.hitDone = true; hurtPlayer(Math.round(e.def.dmg * D.scale.dmg), 'Flii'); }
        if (e.swoop <= 0) { e.swoop = 0; e.cd = 1.4 + Math.random(); }
      }
    } else if (e.kind === 'scowl') {
      if (e.windup) {
        e.windup -= dt; e.obj.userData.head.position.y = 1.6 + (0.6 - Math.max(0, e.windup)) * 0.8;
        if (e.windup <= 0) { e.windup = 0; e.obj.userData.head.position.y = 1.6; e.cd = 1.6; beep(90, 0.25, 'sawtooth', 0.09, -40); if (d < 3.4) hurtPlayer(Math.round(e.def.dmg * D.scale.dmg), 'Scowl'); }
      } else if (d < 2.8 && e.cd <= 0) e.windup = 0.6;
      else if (d > 2.2) move = e.def.speed;
    } else if (e.kind === 'bewmer') {
      if (d < 8) { move = e.def.speed; dir = face + Math.PI; } else if (d > 14) move = e.def.speed;
      if (e.cd <= 0 && d < 24) { e.cd = 2.2; fireShot(e); }
      const kick = Math.max(0, e.recoil || 0); e.recoil = kick - dt * 3; e.obj.userData.body.position.z = -kick * 0.4;
    }
    let dy = dir - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * Math.min(1, dt * 6);
    if (move) {
      const mvYaw = e.kind === 'bewmer' && d < 8 ? face + Math.PI : (e.kind === 'flii' ? dir : e.yaw);
      e.pos.x += Math.sin(mvYaw) * move * dt; e.pos.z += Math.cos(mvYaw) * move * dt;
      e.pos.x = clamp(e.pos.x, -ROOM / 2 + 1.5, ROOM / 2 - 1.5); e.pos.z = clamp(e.pos.z, e.room.z1 + 1.5, e.room.z2 - 1.5);
    }
    e.obj.rotation.y = e.kind === 'flii' || e.kind === 'bewmer' || e.kind === 'scowl' ? face : e.yaw;
    animateEnemy(e, dt, move > 0);
  }
  // combat rooms clear when their monsters are gone
  for (const r of D.rooms) if (r.type === 'combat' && !r.cleared && r.entered && D.enemies.filter(e => e.room === r).length && D.enemies.every(e => e.room !== r || e.dead)) r.cleared = true;
  for (const door of D.doors) {
    if (!door.open && door.room.cleared) { door.open = true; door.wall.on = false; toast('🔓 A door grinds open somewhere ahead…', 2200); beep(110, 0.5, 'sawtooth', 0.06, 60); }
    if (door.open && door.obj.position.y > -WALL_H / 2) door.obj.position.y -= dt * 4;
  }
  // cannonballs
  for (let i = D.shots.length - 1; i >= 0; i--) {
    const s = D.shots[i]; s.ttl -= dt; s.obj.position.addScaledVector(s.v, dt);
    const p = s.obj.position;
    if (p.distanceTo(new THREE.Vector3(P.pos.x, P.pos.y + 1.1, P.pos.z)) < 0.95) { hurtPlayer(s.dmg, 'Bewmer'); s.ttl = 0; }
    if (s.ttl <= 0 || p.y < 0 || D.walls.some(w => w.on && p.x > w.x1 && p.x < w.x2 && p.z > w.z1 && p.z < w.z2)) { D.group.remove(s.obj); D.shots.splice(i, 1); }
  }
  // spikes: phase A and B alternate every 1.6s with a warning flash
  const cyc = (GAME.t % 3.2), active = cyc < 1.6 ? 0 : 1, local = cyc % 1.6;
  for (const sp of D.spikes) {
    const mine = sp.phase === active, up = mine && local > 0.45;
    const warn = mine && local <= 0.45;
    sp.obj.position.y = lerp(sp.obj.position.y, up ? 0 : -1.4, dt * 18);
    sp.plate.material = warn ? mat(0xb71c1c) : mat(0x3a3746);
    sp.up = up;
  }
  D.hurtSpikeT -= dt;
  if (D.hurtSpikeT <= 0 && P.pos.y < 0.6) for (const sp of D.spikes) if (sp.up && Math.abs(P.pos.x - sp.x) < sp.half && Math.abs(P.pos.z - sp.z) < sp.half) { hurtPlayer(Math.round(14 * D.scale.dmg), 'spike trap'); D.hurtSpikeT = 0.9; break; }
  // coins
  for (let i = D.coins.length - 1; i >= 0; i--) {
    const c = D.coins[i]; c.obj.rotation.y += dt * 3;
    if (Math.hypot(P.pos.x - c.obj.position.x, P.pos.z - c.obj.position.z) < 1.6) { S.money += c.v; floatText('+$' + c.v, c.obj.position.clone().add(new THREE.Vector3(0, 1.4, 0)), '#ffeb3b'); beep(1200, 0.05, 'square', 0.03); D.group.remove(c.obj); D.coins.splice(i, 1); }
  }
  D.lights.forEach((l, i) => l.intensity = 1.2 + Math.sin(GAME.t * 9 + i) * 0.08);
}
function animateEnemy(e, dt, moving) {
  const u = e.obj.userData;
  if (e.kind === 'flii') { const f = Math.sin(e.t * 18) * 0.6; u.wl.rotation.y = f; u.wr.rotation.y = -f; u.pupil.position.x = Math.sin(e.t * 1.3) * 0.15; }
  if (e.kind === 'scowl') { animateModel(e.obj, e.t, moving); u.flame.scale.y = 1 + Math.sin(e.t * 12) * 0.2 + (e.windup ? 0.6 : 0); }
  if (e.kind === 'bewmer') { u.spark.visible = Math.sin(e.t * 25) > -0.3; u.spark.scale.setScalar(e.cd < 0.5 ? 1.8 : 1); if (moving) { u.fl.position.y = 0.12 + Math.max(0, Math.sin(e.t * 10)) * 0.2; u.fr.position.y = 0.12 + Math.max(0, -Math.sin(e.t * 10)) * 0.2; } }
  e.flash -= dt; u.body.material = e.flash > 0 ? mat(0xffffff, { emissive: 0xffffff }) : e.baseMat;
}
function fireShot(e) {
  const fwd = new THREE.Vector3(Math.sin(e.obj.rotation.y), 0, Math.cos(e.obj.rotation.y));
  const from = e.pos.clone().add(new THREE.Vector3(0, 1.0, 0)).addScaledVector(fwd, 1.4);
  const to = new THREE.Vector3(P.pos.x, P.pos.y + 1.1, P.pos.z);
  const v = to.sub(from).normalize().multiplyScalar(15);
  const ball = mesh(G.sph(0.28, 8), 0x1a1a1a); ball.position.copy(from); D.group.add(ball);
  D.shots.push({ obj: ball, v, ttl: 3, dmg: Math.round(e.def.dmg * D.scale.dmg) });
  e.recoil = 0.5; beep(140, 0.12, 'square', 0.07, -60);
}
function dungeonInteract(it) {
  if (it.kind === 'exit') { if (D.exitLocked && it.label === 'Leave dungeon') return toast('🔒 The exit is sealed until the monsters are defeated!', 2000); return exitDungeon(false); }
  if (it.kind === 'crystal') return touchCrystal(it.c);
  if (it.kind === 'bigchest') {
    if (it.opened) return;
    it.opened = true; it.obj.userData.lid.rotation.x = -1.9;
    const got = rollLoot('dungeon');
    D.dg.done = true; planetState(W.p.id).dungeons[D.dg.i] = true; save();
    UI.open(`<h2>🏆 Dungeon conquered!</h2><p>The treasure chest held: <b>${got}</b></p><p class="dim">A white flag now flies over this dungeon's entrance. A portal home has opened.</p>${btn('Sweet!', () => UI.close())}`);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 8, 24), mat(0x69f0ae, { emissive: 0x00e676 }));
    ring.position.set(0, 1.9, it.pos.z + 5); D.group.add(ring); D.portal = ring;
    D.ints.push({ kind: 'exit', pos: new THREE.Vector3(0, 0, it.pos.z + 5), label: 'Step through the portal', range: 3 });
  }
}
function exitDungeon(died) {
  if (!D) return;
  scene.remove(D.group);
  D.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  scene.fog = D.savedFog; scene.background = D.savedBg; hemi.intensity = 0.9; W.group.visible = true;
  const dg = D.dg, ret = D.ret; D = null;
  if (dg.interior) { if (!died) { const out = ret.pos.clone().add(new THREE.Vector3(Math.sin(ret.yaw) * 1.2, 0, Math.cos(ret.yaw) * 1.2)); P.pos.set(out.x, W.H(out.x, out.z), out.z); P.yaw = ret.yaw + Math.PI; P.pitch = 0; P.vy = 0; } return; }
  if (dg.done) setDungeonDone(dg.obj, true);
  if (!died) {
    const out = ret.pos.clone().add(new THREE.Vector3(Math.sin(ret.yaw) * 2.5, 0, Math.cos(ret.yaw) * 2.5));
    P.pos.set(out.x, W.H(out.x, out.z), out.z); P.yaw = ret.yaw + Math.PI; P.pitch = 0; P.vy = 0;
    if (dg.done) toast('🏳️ The flag of victory flies over the dungeon!');
  }
}
function findDungeonInteract() {
  let best = null, bd = 1e9;
  for (const it of D.ints) { if (it.opened) continue; const d = Math.hypot(it.pos.x - P.pos.x, it.pos.z - P.pos.z); if (d < it.range && d < bd) { bd = d; best = { type: 'dungeon', it }; } }
  return best;
}

// ---------- Shootables: everything the ray gun can hit right now ----------
function shootables() {
  if (D) return [...D.enemies.filter(e => !e.dead).map(e => e.obj), ...D.targets.filter(t => !t.hit).map(t => t.obj), ...(D.npcs || []).map(n => n.obj)];
  const list = W.animals.filter(a => !a.dead && a.obj.visible).map(a => a.obj);
  if (W.muncher) list.push(W.muncher.obj);
  for (const n of W.npcs) if (n.onHit) list.push(n.obj);
  return list;
}

// ---------- UFO seats (4 max; whoever boards first pilots) ----------
const SEAT_POS = [[0, 3.0, 0.95], [-1.0, 3.0, -0.2], [1.0, 3.0, -0.2], [0, 3.0, -1.2]]; // up in the glass dome
function setupSeats() {
  U.seats = [null, null, null, null];
  U.seatModels = [];
  SEAT_POS.forEach(([x, y, z], i) => {
    const chair = mesh(G.box(0.7, 0.3, 0.7), i === 0 ? 0xe53935 : 0x455a64); chair.position.set(x, y + 0.05, z); U.obj.add(chair);
    const back = mesh(G.box(0.7, 0.6, 0.15), i === 0 ? 0xe53935 : 0x455a64); back.position.set(x, y + 0.45, z - 0.35); U.obj.add(back);
  });
  if (S.testCrew) for (let i = 1; i < 4; i++) seatPlayer(i, { name: 'Crewmate ' + i, skin: pick(SKIN_COLORS), eyes: pick(EYE_STYLES), antennae: Math.floor(Math.random() * 3), hat: pick(['hat_none', 'hat_chef', 'hat_propeller']) });
}
// Board the UFO: returns the seat index. Seat 0 = pilot.
function boardUFO(profile) {
  const free = U.seats.findIndex(s => !s);
  if (free < 0) return -1;
  seatPlayer(free, profile); return free;
}
function seatPlayer(i, profile) {
  const m = buildShefusian(profile); if (profile.local) decoratePlayer(m); m.scale.setScalar(0.58); const [x, y, z] = SEAT_POS[i]; m.position.set(x, y + 0.1, z); putHat(m, profile.hat || 'hat_none'); U.obj.add(m);
  U.seats[i] = { profile, model: m, local: !!profile.local };
}
function leaveSeat(i) { const s = U.seats[i]; if (!s) return; U.obj.remove(s.model); U.seats[i] = null; }
function localSeat() { return U.seats.findIndex(s => s && s.local); }

// ---------- Drag-to-rotate preview (mouse, finger, right stick) ----------
function attachPreviewControls(el) {
  el.style.touchAction = 'none'; el.style.cursor = 'grab';
  let last = null;
  el.addEventListener('pointerdown', e => { last = e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', e => { if (last === null) return; preview.rotY += (e.clientX - last) * 0.012; last = e.clientX; });
  const end = () => { last = null; el.style.cursor = 'grab'; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

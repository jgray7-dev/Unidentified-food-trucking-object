// ===================== REVISION 3: WEAPONS, LOADOUT, ARMORY, BOMBS, RUBBLE & VINES, NPC REACTIONS =====================
const WEAPON_ORDER = ['raygun', 'bomb', 'blunder', 'machete', 'sniper'];
const wTier = id => id === 'raygun' ? tier('gun') : tier(id);
function ensureWeaponSave() {
  S.weapons = S.weapons || { raygun: 1 }; S.weapons.raygun = 1;
  S.loadout = S.loadout || ['raygun', null]; S.active = S.active || 0; S.bombs = S.bombs || 0; S.wskin = S.wskin || {};
  if (!S.loadout.some(Boolean)) S.loadout[0] = 'raygun';
}
function activeWeapon() { ensureWeaponSave(); return S.loadout[S.active] || S.loadout.find(Boolean) || 'raygun'; }
const weaponSkin = id => S.wskin[id] || 'classic';
const ownsSkin = (w, s) => s === 'classic' || !!S.owned['wskin_' + w + '_' + s];

// ---------- first-person viewmodel ----------
rebuildGun = function () {
  ensureWeaponSave();
  while (gunRig.children.length) gunRig.remove(gunRig.children[0]);
  const skin = S.profile ? S.profile.skin : 0x9ccc65, w = activeWeapon(), at = tier('armor');
  const arm = mesh(G.cyl(at ? 0.075 : 0.06, at ? 0.085 : 0.07, 0.6), at ? TIER_COLORS[at] : skin, at >= 4 ? { emissive: 0x4a148c } : undefined); arm.rotation.x = Math.PI / 2; arm.position.set(0.05, -0.12, 0.3); gunRig.add(arm);
  if (w === 'bomb' && S.bombs <= 0) { const hand = mesh(G.sph(0.09, 8), skin); hand.position.set(0, -0.08, 0); gunRig.add(hand); gunRig.userData.model = null; return; }
  const m = buildWeaponModel(w, weaponSkin(w), wTier(w));
  if (w === 'machete') { m.rotation.set(0.5, 0, 0.35); m.position.set(0.05, 0, 0.05); }
  if (w === 'bomb') m.position.set(0, -0.02, -0.12);
  if (w === 'sniper') m.position.z = 0.2;
  gunRig.add(m); gunRig.userData.model = m;
};
function swapWeapon() {
  ensureWeaponSave();
  const other = 1 - S.active; if (!S.loadout[other]) return toast('Only one weapon equipped — set up two at the <b>Armory</b> in your UFO.', 2200);
  S.active = other; P.scoped = false; touch.scope = false; $('t-scope').classList.remove('on'); P.swapT = 0.25; rebuildGun(); beep(400, 0.06, 'square', 0.04, 200);
  toast(`🔁 ${WEAPONS[activeWeapon()].name}${activeWeapon() === 'bomb' ? ` (×${S.bombs})` : ''}`, 1100);
}

// ---------- firing ----------
P.reload = {}; P.scoped = false; P.swingT = 0; P.swapT = 0;
const wray = new THREE.Raycaster();
function hitscan(dir, range, extra = []) {
  wray.set(camera.getWorldPosition(new THREE.Vector3()), dir); wray.far = range; wray.camera = camera;
  const hits = wray.intersectObjects(shootables().concat(extra), true);
  for (const h of hits) { const ent = h.object.userData.ent; if (ent && ent.onHit) return { ent, point: h.point, dist: h.distance }; }
  return null;
}
function camDir(spread = 0) {
  const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  if (spread) { d.x += (Math.random() - 0.5) * spread * 2; d.y += (Math.random() - 0.5) * spread * 2; d.z += (Math.random() - 0.5) * spread * 2; d.normalize(); }
  return d;
}
function muzzleWorld() { const m = gunRig.userData.model; const p = m && m.userData.muzzle ? m.userData.muzzle.clone() : new THREE.Vector3(0, 0, -0.6); return (m || gunRig).localToWorld(p); }
function beamFX(from, to, color, life = 0.09) {
  const g = new THREE.BufferGeometry().setFromPoints([from, to]);
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color })); (D ? D.group : W.group).add(l); (D ? D.beamsD || (D.beamsD = []) : W.beams).push({ l, t: life });
}
function updateWeapons(inp, dt) {
  ensureWeaponSave();
  const w = activeWeapon(), lv = wTier(w);
  if (inp.pressed.has('swap') && !P.inUFO) swapWeapon();
  // cooldowns for every weapon (they keep cooling while holstered)
  P.heat = Math.max(0, (P.heat || 0) - GUN_COOL[tier('gun')] * dt); if (P.overheat && P.heat < 0.35) P.overheat = false;
  for (const k in P.reload) P.reload[k] = Math.max(0, P.reload[k] - dt);
  P.fireT += dt; P.swapT = Math.max(0, P.swapT - dt);
  // sniper scope
  const wantScope = w === 'sniper' && !P.inUFO && (inp.scope || touch.scope);
  if (wantScope && !P.scoped) tip('scope', 'Scoped in — the Ray Sniper hits exactly where the crosshair is, at any distance.');
  P.scoped = wantScope;
  const fov = P.scoped ? SNIPER.fov : 72; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = lerp(camera.fov, fov, 1 - Math.exp(-dt * 14)); camera.updateProjectionMatrix(); }
  $('scope').style.display = P.scoped ? 'block' : 'none';
  gunRig.visible = !P.inUFO && !P.scoped;
  // machete swing animation
  if (P.swingT > 0) { P.swingT -= dt; const k = Math.sin(clamp(1 - P.swingT / MACHETE.swing[lv], 0, 1) * Math.PI); gunRig.rotation.set(-k * 0.9, 0, -k * 0.6); } else gunRig.rotation.set(0, 0, 0);
  if (P.inUFO || P.swapT > 0) return;
  const pressed = inp.pressed.has('fire'), held = inp.fire;
  if (!pressed && !held) return;
  switch (w) {
    case 'raygun': {
      if (P.fireT < 0.25) return;
      if (P.overheat) { if (pressed) beep(110, 0.08, 'square', 0.04); return; }
      P.fireT = 0; sfx.shoot();
      const range = GUN_RANGE[lv], h = hitscan(camDir(), range);
      const to = h ? h.point : camera.position.clone().addScaledVector(camDir(), range);
      if (h) h.ent.onHit(GUN_DMG[lv], h.point, 'raygun');
      beamFX(muzzleWorld(), to, GUN_COLORS[lv]);
      P.heat += GUN_HEAT[lv]; if (P.heat >= 1) { P.heat = 1; P.overheat = true; beep(90, 0.4, 'sawtooth', 0.06, -40); tip('heat', 'Your ray gun <b>overheated</b>! Let it cool down — upgrades at the General Store help.'); }
      return;
    }
    case 'blunder': {
      if (P.reload.blunder > 0) { if (pressed) beep(110, 0.08, 'square', 0.04); return; }
      P.reload.blunder = BLUNDER.reload[lv]; P.fireT = 0; beep(70, 0.35, 'sawtooth', 0.1, -40); beep(500, 0.15, 'square', 0.05, -400);
      const per = BLUNDER.dmg[lv] / BLUNDER.pellets, from = muzzleWorld(), tally = new Map();
      for (let i = 0; i < BLUNDER.pellets; i++) {
        const d = camDir(BLUNDER.spread), h = hitscan(d, BLUNDER.range);
        const to = h ? h.point : camera.position.clone().addScaledVector(d, BLUNDER.range);
        beamFX(from, to, GUN_COLORS[lv], 0.07);
        if (h) { const fall = h.dist <= BLUNDER.full ? 1 : lerp(1, 0.25, (h.dist - BLUNDER.full) / (BLUNDER.range - BLUNDER.full)); const t = tally.get(h.ent) || { dmg: 0, pt: h.point }; t.dmg += per * fall; tally.set(h.ent, t); }
      }
      tally.forEach((t, ent) => ent.onHit(Math.round(t.dmg), t.pt, 'blunder'));
      P.hurtT = Math.min(P.hurtT, 0.2); // little screen kick
      tip('blunder', 'The Blunderbuss overheats after every blast — get close, make it count.');
      return;
    }
    case 'sniper': {
      if (P.reload.sniper > 0) { if (pressed) beep(110, 0.08, 'square', 0.04); return; }
      P.reload.sniper = SNIPER.reload[lv]; P.fireT = 0; beep(1400, 0.25, 'sawtooth', 0.06, -1200);
      const d = camDir(), h = hitscan(d, SNIPER.range);
      const to = h ? h.point : camera.position.clone().addScaledVector(d, 300);
      if (h) h.ent.onHit(SNIPER.dmg[lv], h.point, 'sniper');
      beamFX(P.scoped ? camera.position.clone().add(new THREE.Vector3(0, -0.3, 0)) : muzzleWorld(), to, 0xffffff, 0.18);
      return;
    }
    case 'machete': {
      if (P.fireT < MACHETE.swing[lv]) return;
      P.fireT = 0; P.swingT = MACHETE.swing[lv]; beep(300, 0.12, 'triangle', 0.05, 500);
      // vines first
      const fwd = camDir();
      for (const b of W.blockers || []) if (b.kind === 'vines' && !b.cleared && !D) { const dx = b.pos.x - P.pos.x, dz = b.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < MACHETE.reach + 1.2 && (dx * fwd.x + dz * fwd.z) / Math.max(d, 0.01) > 0.4) { clearBlocker(b); return; } }
      let h = hitscan(fwd, MACHETE.reach);
      if (!h) h = meleeCone(MACHETE.reach, fwd);
      if (h) { h.ent.onHit(MACHETE.dmg[lv], h.point, 'machete'); beep(160, 0.08, 'square', 0.06); }
      return;
    }
    case 'bomb': {
      if (!pressed || P.fireT < 0.6) return;
      if (S.bombs <= 0) return toast('Out of bombs! Buy more at a weapon store.', 1600);
      P.fireT = 0; S.bombs--; throwBomb(); if (S.bombs <= 0) rebuildGun(); save();
      return;
    }
  }
}
function meleeCone(reach, fwd) { // forgiving melee: nearest target inside a cone in front of you
  const cands = D ? [...D.enemies.filter(e => !e.dead), ...(D.npcs || [])] : [...W.animals.filter(a => !a.dead && a.obj.visible), ...(W.muncher ? [W.muncher] : []), ...W.npcs.filter(n => n.onHit)];
  let best = null, bd = 1e9;
  for (const e of cands) { const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d > reach + 1) continue; if ((dx * fwd.x + dz * fwd.z) / Math.max(d, 0.01) < 0.55) continue; if (d < bd) { bd = d; best = e; } }
  return best ? { ent: best, point: best.pos.clone().add(new THREE.Vector3(0, 1, 0)), dist: bd } : null;
}

// ---------- bombs ----------
const bombs = [], scorches = [];
function throwBomb() {
  const m = buildWeaponModel('bomb'); m.scale.setScalar(1.6);
  const from = camera.getWorldPosition(new THREE.Vector3()).addScaledVector(camDir(), 0.8); m.position.copy(from);
  (D ? D.group : W.group).add(m);
  const v = camDir().multiplyScalar(17); v.y += 5;
  bombs.push({ obj: m, v, fuse: BOMB.fuse, inDungeon: !!D });
  beep(300, 0.15, 'triangle', 0.05, -150);
  tip('bomb', 'Bombs blow up everything nearby — including <b>rubble</b> that blocks some chests and dungeons.');
}
function groundAtPoint(x, z) { return D ? 0 : W.H(x, z); }
function updateBombs(dt) {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i]; if (b.inDungeon !== !!D) { b.obj.parent && b.obj.parent.remove(b.obj); bombs.splice(i, 1); continue; }
    b.v.y -= 22 * dt; b.obj.position.addScaledVector(b.v, dt); b.obj.rotation.x += dt * 4;
    const g = groundAtPoint(b.obj.position.x, b.obj.position.z) + 0.25;
    if (b.obj.position.y < g) { b.obj.position.y = g; b.v.multiplyScalar(0.3); b.v.y = Math.abs(b.v.y) * 0.3; }
    if (D) dungeonCollide(b.obj.position, 0.3);
    b.fuse -= dt; const sp = b.obj.children.find(c => c.userData && c.material && c.material.type === 'MeshBasicMaterial'); if (sp) sp.visible = Math.sin(b.fuse * 40) > 0;
    if (b.fuse <= 0) { explode(b.obj.position.clone()); b.obj.parent && b.obj.parent.remove(b.obj); bombs.splice(i, 1); }
  }
  for (let i = scorches.length - 1; i >= 0; i--) {
    const s = scorches[i]; s.t += dt; s.m.material.opacity = 0.85 * (1 - s.t / s.life);
    if (s.t < s.life * 0.5 && Math.random() < dt * 3) { const p = s.m.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 0.3, (Math.random() - 0.5) * 2.5)); floatText('💨', p, '#9e9e9e'); }
    if (s.t >= s.life) { s.m.parent && s.m.parent.remove(s.m); scorches.splice(i, 1); }
  }
}
function explode(pos) {
  // flash + sound
  const ball = new THREE.Mesh(G.sph(1, 14), new THREE.MeshBasicMaterial({ color: 0xffa000, transparent: true, opacity: 0.85 }));
  ball.position.copy(pos); (D ? D.group : W.group).add(ball);
  const start = performance.now();
  (function grow() { const t = (performance.now() - start) / 450; if (t >= 1 || !ball.parent) { ball.parent && ball.parent.remove(ball); return; } ball.scale.setScalar(1 + t * BOMB.radius); ball.material.opacity = 0.85 * (1 - t); requestAnimationFrame(grow); })();
  beep(55, 0.8, 'sawtooth', 0.14, -30); beep(90, 0.5, 'square', 0.09, -60);
  if (Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z) < BOMB.radius * 2) P.hurtT = Math.min(P.hurtT, 0.1); // camera shake
  // damage everything in range
  const cands = D ? [...D.enemies.filter(e => !e.dead), ...(D.npcs || [])] : [...W.animals.filter(a => !a.dead && a.obj.visible), ...(W.muncher ? [W.muncher] : []), ...W.npcs.filter(n => n.onHit)];
  // your own bomb hurts you too (revision 4)
  const selfD = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z).distanceTo(pos);
  if (P.mode === 'foot' && selfD < BOMB.radius) { hurtPlayer(Math.round(BOMB_SELF_DMG * lerp(1, 0.3, selfD / BOMB.radius)), 'your own bomb'); tip('selfbomb', 'Ouch — bombs hurt you too if you\'re inside the blast. Throw them further away!'); }
  for (const e of cands) { const d = e.pos.distanceTo(pos); if (d < BOMB.radius) e.onHit(Math.round(BOMB.dmg * lerp(1, 0.5, d / BOMB.radius)), e.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 'bomb'); }
  // rubble
  if (!D) for (const b of W.blockers || []) if (b.kind === 'rubble' && !b.cleared && Math.hypot(b.pos.x - pos.x, b.pos.z - pos.z) < BOMB.radius + 2.5) clearBlocker(b);
  // scorch mark that fades away
  const sc = buildScorch(); sc.position.set(pos.x, groundAtPoint(pos.x, pos.z) + 0.04, pos.z); (D ? D.group : W.group).add(sc);
  scorches.push({ m: sc, t: 0, life: 45 });
}

// ---------- rubble & vines blocking chests / dungeons ----------
function addBlocker(kind, key, x, z, target) {
  const ps = planetState(W.p.id); ps.cleared = ps.cleared || {};
  if (ps.cleared[key]) return null;
  const obj = kind === 'rubble' ? buildRubble(mulberry32(key.length * 97 + Math.round(x))) : buildVines();
  obj.position.set(x, W.H(x, z), z); if (kind === 'rubble') obj.scale.setScalar(target.type === 'dungeon' ? 1.5 : 1.1); W.group.add(obj);
  const b = { kind, key, obj, pos: obj.position, target, cleared: false, r: kind === 'rubble' ? (target.type === 'dungeon' ? 3.2 : 2.3) : 1.3 };
  (W.blockers = W.blockers || []).push(b); target.blocker = b;
  return b;
}
function clearBlocker(b) {
  b.cleared = true; W.group.remove(b.obj); if (b.target) b.target.blocker = null;
  const ps = planetState(W.p.id); ps.cleared = ps.cleared || {}; ps.cleared[b.key] = 1; save();
  if (b.kind === 'vines') { sfx.pick(); floatText('✂️ Vines cut!', b.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), '#b9f6ca'); }
  else toast(b.target && b.target.type === 'dungeon' ? '💥 Rubble cleared — the dungeon entrance is open!' : '💥 Rubble cleared — there\'s a chest underneath!', 2500);
}
const blockedMsg = b => b.kind === 'rubble' ? '🪨 Buried under rubble — blast it with a <b>bomb</b>' : '🌿 Tangled in vines — cut them with a <b>machete</b>';

// ---------- townsfolk react when you hit them ----------
function npcOuch(n) {
  const now = performance.now(); if (n.ouchT && now - n.ouchT < 700) return; n.ouchT = now;
  floatText(pick(NPC_OUCH), n.pos.clone().add(new THREE.Vector3(0, 3.1, 0)), '#ffffff'); beep(500 + Math.random() * 300, 0.1, 'square', 0.04, 200);
  n.hop = 0.35;
  if (n.kind === 'local') { const a = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z); n.target = new THREE.Vector3(n.pos.x + Math.sin(a) * 10, 0, n.pos.z + Math.cos(a) * 10); n.t = 3; }
}

// ---------- Armory (in the UFO) ----------
function openArmory() {
  ensureWeaponSave();
  const owned = WEAPON_ORDER.filter(w => S.weapons[w]);
  let sel = activeWeapon(); let rebuildPrev = () => { };
  const back = () => { UI.close(); rebuildGun(); requestLock(); };
  const m = UI.open(`<h2>🔫 Armory</h2><div class="split"><div><div class="preview small" id="aprev"></div><p class="dim hint">Drag to rotate</p></div><div id="aopts"></div></div>`, { onBack: back });
  const fill = () => {
    const slotRow = i => `<div class="row"><span><b>Slot ${i + 1}</b>${S.active === i ? ' (in hand)' : ''}</span><div class="chips">${owned.map(w => btn(WEAPONS[w].name + (w === 'bomb' ? ` ×${S.bombs}` : '') + (S.loadout[i] === w ? ' ✓' : ''), () => { const o = 1 - i; if (S.loadout[o] === w) S.loadout[o] = S.loadout[i]; S.loadout[i] = w; sel = w; save(); fill(); rebuildPrev(); })).join('')}${i === 1 ? btn('Empty' + (!S.loadout[1] ? ' ✓' : ''), () => { S.loadout[1] = null; S.active = 0; save(); fill(); }) : ''}</div></div>`;
    const skins = SKINNABLE.includes(sel) && S.weapons[sel] ? `<h3>${WEAPONS[sel].name} skins</h3><div class="chips">${WEAPON_SKINS.filter(s => ownsSkin(sel, s.id)).map(s => btn(`<span class="sw" style="background:${hex(s.body)}"></span>${s.name}${weaponSkin(sel) === s.id ? ' ✓' : ''}`, () => { S.wskin[sel] = s.id; save(); fill(); rebuildPrev(); })).join('')}</div><p class="dim">More skins at planet weapon stores.</p>` : '';
    m.el.querySelector('#aopts').innerHTML = `<p class="dim">Carry two weapons. Swap with ${glyph('swap')}.</p>${slotRow(0)}${slotRow(1)}
      <h3>Inspect</h3><div class="chips">${owned.map(w => btn(WEAPONS[w].name + (sel === w ? ' 👁' : ''), () => { sel = w; fill(); rebuildPrev(); })).join('')}</div>
      <p><small>${WEAPONS[sel].desc}</small></p>${skins}${btn('Done', back)}`;
    setTimeout(() => UI.refocus(m), 0);
  };
  fill();
  setTimeout(() => { rebuildPrev = makePreview(m.el.querySelector('#aprev'), () => { const g = new THREE.Group(); const w = buildWeaponModel(sel, weaponSkin(sel), wTier(sel)); w.rotation.y = Math.PI / 2; const s = sel === 'sniper' ? 3.2 : sel === 'machete' ? 3.4 : 4.2; w.scale.setScalar(s); w.position.y = 1.4; g.add(w); return g; }); }, 0);
}

// ---------- HUD ----------
function updateWeaponHUD() {
  ensureWeaponSave();
  const w = activeWeapon();
  $('weapons').innerHTML = S.loadout.map((x, i) => `<div class="wslot ${i === S.active ? 'on' : ''}">${x ? WEAPONS[x].name + (x === 'bomb' ? ` ×${S.bombs}` : '') : '<span class="dim">empty</span>'}</div>`).join('') + `<small class="dim">${glyph('swap')} swap</small>`;
  let frac = 0, over = false;
  if (w === 'raygun') { frac = P.heat || 0; over = !!P.overheat; }
  else if (w === 'blunder' && P.reload.blunder > 0) { frac = P.reload.blunder / BLUNDER.reload[wTier(w)]; over = true; }
  else if (w === 'sniper' && P.reload.sniper > 0) { frac = P.reload.sniper / SNIPER.reload[wTier(w)]; over = true; }
  $('heat').style.display = P.mode === 'foot' && !P.inUFO && frac > 0.02 ? 'block' : 'none';
  $('heatfill').style.width = (frac * 100) + '%'; $('heat').classList.toggle('over', over);
  document.body.classList.toggle('sniper', w === 'sniper' && P.mode === 'foot' && !P.inUFO);
  $('crosshair').classList.toggle('melee', w === 'machete');
}

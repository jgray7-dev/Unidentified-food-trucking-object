// ===================== REVISION 4: CREATURE VARIETY =====================
// lurker (Snapjaw)   — hides in deep water, only eyes showing, lunges when you get close
// burrower (Hopplet) — lives in burrows; place fruit as bait, it pops out to eat
// flyer (Bolt Beetle) — circles overhead; falls when shot down
// mimic (Cubeling)   — sits disguised as a stone cube, bolts when you get close
function initBehavior(a) {
  const b = a.def.behavior; if (!b) return;
  if (b === 'lurker') {
    for (let i = 0; i < 80; i++) {
      const x = (Math.random() - 0.5) * WORLD * 1.8, z = (Math.random() - 0.5) * WORLD * 1.8;
      if (W.H(x, z) < W.waterY - 1.6 && !nearTown(x, z, 70)) { a.pos.set(x, W.waterY - 1, z); a.home.set(x, 0, z); a.lurk = true; return; }
    }
  } else if (b === 'burrower') {
    W.burrows = W.burrows || [];
    let hole = W.burrows.find(h => !h.animal);
    if (!hole) { const obj = buildBurrow(); obj.position.set(a.pos.x, W.H(a.pos.x, a.pos.z), a.pos.z); obj.rotation.y = Math.random() * 6.28; W.group.add(obj); hole = { obj, pos: obj.position, animal: null, bait: false, waitT: 0 }; W.burrows.push(hole); }
    hole.animal = a; a.hole = hole; a.state = 'hidden'; a.obj.visible = false; a.pos.copy(hole.pos);
  } else if (b === 'flyer') {
    a.alt = 9 + Math.random() * 7; a.circ = Math.random() * 6.28; a.circR = 10 + Math.random() * 16; a.pos.y = W.H(a.pos.x, a.pos.z) + a.alt;
  } else if (b === 'mimic') { a.state = 'rock'; mimicLook(a, true); }
}
function mimicLook(a, rock) { a.rock = rock; a.obj.traverse(o => { if (o.userData.eye) o.visible = !rock; }); }
function moveToward(a, tx, tz, speed, dt) {
  const want = Math.atan2(tx - a.pos.x, tz - a.pos.z); let dd = want - a.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); a.yaw += dd * Math.min(1, dt * 5);
  a.pos.x = clamp(a.pos.x + Math.sin(a.yaw) * speed * dt, -WORLD + 10, WORLD - 10); a.pos.z = clamp(a.pos.z + Math.cos(a.yaw) * speed * dt, -WORLD + 10, WORLD - 10);
}
// Returns true when the behaviour fully handled this creature for the frame.
function updateBehavior(a, dt, d) {
  const b = a.def.behavior, body = a.obj.userData.body;
  const flashMat = () => { a.flash -= dt; body.material = a.flash > 0 ? mat(0xffffff, { emissive: 0xffffff }) : a.rock ? mat(0x8d8a85) : mat(a.def.color); };
  if (b === 'lurker') {
    if (!a.lurk) return false;
    if (a.state === 'chase' || (P.mode === 'foot' && !GAME.dead && d < 11)) { // LUNGE
      a.lurk = false; a.state = 'chase'; floatText('SPLASH!', a.pos.clone().add(new THREE.Vector3(0, 2, 0)), '#b3e5fc'); beep(160, 0.3, 'sawtooth', 0.07, -80); return false;
    }
    a.pos.y = W.waterY - 0.95 * a.def.size + Math.sin(GAME.t * 2 + a.home.x) * 0.08;
    a.yaw += (Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z) - a.yaw) * dt * 0.5; a.obj.rotation.y = a.yaw; flashMat(); return true;
  }
  if (b === 'burrower') {
    const h = a.hole; if (!h) return false;
    if (a.state === 'hidden') {
      a.obj.visible = false;
      if (h.bait) { h.waitT -= dt; if (h.waitT <= 0) { a.state = 'out'; a.outT = 7; a.obj.visible = true; floatText('!', h.pos.clone().add(new THREE.Vector3(0, 2, 0)), '#ffeb3b'); beep(880, 0.08, 'triangle', 0.05, 200); } }
      return true;
    }
    if (a.state === 'out' || a.state === 'flee') {
      a.outT -= dt; const bait = h.obj.userData.bait.getWorldPosition(new THREE.Vector3());
      const tx = lerp(h.pos.x, bait.x, 0.55), tz = lerp(h.pos.z, bait.z, 0.55);
      if (Math.hypot(tx - a.pos.x, tz - a.pos.z) > 0.2) moveToward(a, tx, tz, 3, dt); else a.yaw = Math.atan2(bait.x - a.pos.x, bait.z - a.pos.z);
      a.pos.y = W.H(a.pos.x, a.pos.z) + Math.abs(Math.sin(GAME.t * 10)) * 0.12; // nibbling
      a.obj.rotation.y = a.yaw; animateModel(a.obj, GAME.t, false); flashMat();
      if (a.outT <= 0) { a.state = 'hidden'; a.pos.copy(h.pos); h.bait = false; h.obj.userData.bait.visible = false; a.obj.visible = false; floatText('*munch* (bait eaten)', h.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), '#fff'); }
      return true;
    }
    a.state = 'hidden'; return true;
  }
  if (b === 'flyer') {
    let speed = a.def.speed * 1.4, tx, tz;
    if (a.state === 'flee' && a.fleeT > 0) { a.alt = Math.min(a.alt + dt * 3, 22); speed *= 1.6; tx = a.pos.x + (a.pos.x - P.pos.x); tz = a.pos.z + (a.pos.z - P.pos.z); }
    else { a.circ += dt * speed / a.circR; tx = a.home.x + Math.cos(a.circ) * a.circR; tz = a.home.z + Math.sin(a.circ) * a.circR; if (a.alt > 16) a.alt -= dt; }
    moveToward(a, tx, tz, speed, dt);
    a.pos.y = W.H(a.pos.x, a.pos.z) + a.alt + Math.sin(GAME.t * 2 + a.home.x) * 0.8;
    a.obj.rotation.y = a.yaw; const f = Math.sin(GAME.t * 30) * 0.7; if (a.obj.userData.wl) { a.obj.userData.wl.rotation.z = f; a.obj.userData.wr.rotation.z = -f; }
    flashMat(); return true;
  }
  if (b === 'mimic') {
    if (a.state === 'rock') {
      a.pos.y = W.H(a.pos.x, a.pos.z); flashMat();
      if ((P.mode === 'foot' && !GAME.dead && d < 10) || a.flash > 0) { a.state = 'flee'; a.fleeT = 5; mimicLook(a, false); floatText('!!', a.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), '#ffeb3b'); beep(1200, 0.1, 'square', 0.04, 300); }
      return true;
    }
    if (a.state === 'flee' && a.fleeT > 0) {
      moveToward(a, a.pos.x + (a.pos.x - P.pos.x), a.pos.z + (a.pos.z - P.pos.z), 11, dt);
      a.pos.y = W.H(a.pos.x, a.pos.z) + Math.abs(Math.sin(GAME.t * 12 + a.home.x)) * 0.9;
      a.obj.rotation.y = a.yaw; flashMat(); return true;
    }
    a.state = 'rock'; a.home.set(a.pos.x, 0, a.pos.z); mimicLook(a, true); return true;
  }
  return false;
}
// Burrows as interactables
function burrowPrompt(h) {
  if (!h.animal) return '🕳️ Empty burrow';
  if (h.bait) return h.animal.state === 'out' ? '🎯 It\'s out — shoot it!' : '🕳️ Bait placed… wait for it…';
  const f = baitFruit();
  return f ? `${glyph('interact')} Place bait (1× ${ITEMS[f].name})` : '🕳️ Something lives here… bring fruit as bait';
}
function baitFruit() { const fr = Object.keys(S.inv).filter(k => S.inv[k] > 0 && ITEMS[k].kind === 'fruit'); return fr.sort((a, b) => (planetIngredients().includes(b) ? 0 : 1) - (planetIngredients().includes(a) ? 0 : 1))[0] || null; }
function placeBait(h) {
  if (!h.animal || h.bait) return;
  const f = baitFruit(); if (!f) return toast('You need a fruit to use as bait!', 1800);
  S.inv[f]--; h.bait = true; h.waitT = 2.2;
  const bg = h.obj.userData.bait; while (bg.children.length) bg.remove(bg.children[0]);
  const m = buildFoodMesh({ kind: 'ing', id: f, steps: [], si: 0 }); m.scale.setScalar(1.6); bg.add(m); bg.visible = true;
  sfx.pick(); tip('bait', 'Bait placed! Back off a little — the Hopplet pops out to eat for a few seconds. Shoot it before it ducks back in.');
}

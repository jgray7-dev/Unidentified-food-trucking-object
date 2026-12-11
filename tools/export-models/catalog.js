// Every model to export: [folder, name, builder]
window.CATALOG = () => {
  const L = [];
  const add = (folder, name, fn) => L.push([folder, name, fn]);
  // races
  add('characters', 'shefusian_player', () => buildShefusian({ skin: 0x9ccc65, eyes: 'oval', antennae: 2 }));
  add('characters', 'splashiest', () => buildSplashiest());
  add('characters', 'flingling', () => buildFlingling());
  add('characters', 'robonian', () => buildRobonian());
  add('characters', 'camflon', () => buildCamflon());
  add('characters', 'money_muncher', () => buildMuncher());
  add('characters', 'great_squid_chef', () => buildSquid());
  // creatures
  for (const [k, d] of Object.entries(ANIMALS)) add('creatures', k, () => buildAnimal(d));
  add('creatures', 'flii', () => buildFlii());
  add('creatures', 'scowl', () => buildScowl());
  add('creatures', 'bewmer', () => buildBewmer());
  // plants
  for (const [k, d] of Object.entries(PLANTS)) add('plants', k, () => buildPlant(d));
  // buildings
  for (const r of ['splashiest', 'flingling', 'robonian', 'camflon', 'shefusian']) add('buildings', 'house_' + r, () => buildHouse(r, (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })()));
  add('buildings', 'general_store', () => buildShopBuilding());
  for (const r of ['splashiest', 'flingling', 'robonian', 'camflon']) add('buildings', 'medic_' + r, () => buildClinicV2(r));
  add('buildings', 'dungeon_entrance', () => buildDungeonEntrance(false));
  add('buildings', 'dungeon_entrance_conquered', () => buildDungeonEntrance(true));
  // ufo
  add('ufo', 'ufo_with_kitchen', () => { const u = buildUFO(0xb0bec5); u.userData.ramp.rotation.x = 0.2; return u; });
  // props
  add('props', 'chest', () => buildChest(false));
  add('props', 'chest_big', () => buildChest(true));
  add('props', 'money_bag', () => buildCoin(true));
  add('props', 'coin', () => buildCoin(false));
  add('props', 'rubble', () => buildRubble((() => { let s = 3; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })()));
  add('props', 'vines', () => buildVines());
  add('props', 'burrow', () => buildBurrow());
  // weapons, every upgrade tier
  for (const w of ['raygun', 'blunder', 'sniper', 'machete']) { const max = w === 'raygun' ? 4 : 3; for (let lv = 0; lv <= max; lv++) add('weapons', `${w}_tier${lv}`, () => buildWeaponModel(w, 'classic', lv)); }
  add('weapons', 'bomb', () => buildWeaponModel('bomb'));
  // hats
  for (const h of ['hat_chef', 'hat_propeller', 'hat_cowboy', 'hat_captain', 'hat_cone', 'hat_antenna', 'hat_crown', 'hat_pirate', 'hat_halo', 'hat_viking', 'top_hat']) add('hats', h, () => buildHat(h));
  // upgrade gear
  for (const id of ['grill', 'sign', 'boots', 'thrust', 'armor']) for (let lv = 1; lv <= 4; lv++) add('upgrades', `${id}_tier${lv}`, () => buildUpgradeModel(id, lv));
  add('upgrades', 'radar', () => buildUpgradeModel('radar', 1));
  return L;
};
window.exportOne = (i) => new Promise((res) => {
  const [folder, name, fn] = window.CATALOG()[i];
  const root = new THREE.Group(); root.name = name; const m = fn(); m.name = name; root.add(m);
  root.traverse(o => { if (o.isSprite) o.visible = false; });
  // bake the game's flat-shaded (faceted) look into the mesh normals so Godot shows it the same way
  root.traverse(o => { if (o.isMesh && o.geometry) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.deleteAttribute('normal'); g.computeVertexNormals(); o.geometry = g; } });
  // name parts so they're easy to find/animate in Godot
  let k = 0; m.traverse(o => { if (o !== m && !o.name) o.name = (o.isMesh ? 'part' : 'joint') + '_' + (k++); });
  new GLTFExporter().parse(root, buf => {
    const b = new Uint8Array(buf); let s = ''; for (let j = 0; j < b.length; j += 0x8000) s += String.fromCharCode.apply(null, b.subarray(j, j + 0x8000));
    res({ folder, name, b64: btoa(s) });
  }, e => res({ folder, name, error: String(e) }), { binary: true, onlyVisible: true });
});

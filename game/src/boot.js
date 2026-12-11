// ---------- Boot ----------
scene.background = new THREE.Color(0x120c24);
camera.position.set(0, 0, 5);
requestAnimationFrame(frame);
if (S.profile) {
  UI.open(`<h1 class="title">UNIDENTIFIED<br>FOOD-TRUCKING OBJECT</h1><p>Welcome back, <b>${S.profile.name}</b>.</p>${btn('Continue ▶', () => { UI.close(); startGame(); }, 'class="primary"')}${btn('New game', () => { try { Platform.storage.remove(SAVE_KEY); } catch (e) { } S = defaultSave(); UI.close(); openCreator(false); })}`, { onBack: false, cls: 'creator' });
} else openCreator(false);
window.__ufo = { S: () => S, P, U, W: () => W, D: () => D, GAME, UI, K, travel, openTerminal, openShop, closeShop, startFeast, setRamp, ufoWorld, openCookbook, spawnCustomer, openArmory, explode, swapWeapon, useService, ufoGround, enterShop, enterHome, resetUFO, placeBait, stockShelves, enterDungeon, buildDungeon, spawnMuncher, openTownShop, exitDungeon };

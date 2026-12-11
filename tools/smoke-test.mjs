// Quick automated playtest: boots the game in a headless browser, makes an alien, and pokes the main systems.
// Setup once: npx playwright install chromium     Run: npm run test:smoke
import { chromium } from 'playwright'; import path from 'node:path'; import fs from 'node:fs';
const root = path.resolve(import.meta.dirname, '..'), shots = path.join(root, 'dist', 'smoke');
fs.mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto('file://' + path.join(root, 'game', 'index.html'));
await page.waitForTimeout(800);
await page.click('text=Start ▶'); await page.click('text=Blast off'); await page.waitForTimeout(1500);
const E = s => page.evaluate(s);
const check = async (name, expr) => { try { const v = await E(expr); console.log(v ? '✅' : '❌', name); if (!v) errors.push('check failed: ' + name); } catch (e) { console.log('❌', name, e.message); errors.push(name + ': ' + e.message); } };
await check('world built', '!!__ufo.W() && __ufo.W().animals.length > 0');
await page.screenshot({ path: path.join(shots, '1_start.png') });
await E("(()=>{const S=__ufo.S();S.known.puddle_pie=true;S.inv.bubbleberry=4;S.inv.gulpfin_fillet=2;__ufo.openShop(__ufo.W().towns[0])})()"); await page.waitForTimeout(500);
await check('shop opens, player in kitchen', '__ufo.P.inUFO === true');
await E("__ufo.UI.closeAll(); __ufo.closeShop('manual'); __ufo.UI.closeAll()");
await E("__ufo.enterShop(__ufo.W().services.find(s=>s.kind==='shop'))"); await page.waitForTimeout(1200);
await check('walk-in store has shelves', "__ufo.D() && __ufo.D().ints.some(i=>i.kind==='shelf')");
await page.screenshot({ path: path.join(shots, '2_store.png') });
await E('__ufo.exitDungeon(false)');
await E('__ufo.enterDungeon(__ufo.W().dungeons[0])'); await page.waitForTimeout(1200);
await check('dungeon builds', "__ufo.D() && __ufo.D().rooms.length >= 4");
await E('__ufo.exitDungeon(false)');
for (const i of [1, 2, 3, "'home'"]) { await E(`__ufo.travel(${i})`); await page.waitForTimeout(1800); }
await check('all planets load', "__ufo.W().p.home === true");
await check('save round-trips', "(()=>{save();return JSON.parse(Platform.storage.get(SAVE_KEY)).v === __ufo.S().v})()");
await browser.close();
console.log(errors.length ? `\n${errors.length} problem(s):\n` + errors.join('\n') : '\nAll good. Screenshots in dist/smoke/');
process.exit(errors.length ? 1 : 0);

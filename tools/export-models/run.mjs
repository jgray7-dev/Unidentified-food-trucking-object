// Exports every game model to glTF binary (.glb) for Godot/Blender/etc.
// Setup once: npx playwright install chromium     Run: npm run export:models  → tools/export-models/out/
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, out = path.join(here, 'out');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error('page error:', e.message));
await page.goto('file://' + path.join(here, 'index.html'));
await page.waitForFunction('window.READY === true', null, { timeout: 30000 });
const n = await page.evaluate('CATALOG().length'); let ok = 0;
for (let i = 0; i < n; i++) {
  const r = await page.evaluate(`exportOne(${i})`);
  if (r.error) { console.error('FAILED', r.name, r.error); continue; }
  fs.mkdirSync(path.join(out, r.folder), { recursive: true });
  fs.writeFileSync(path.join(out, r.folder, r.name + '.glb'), Buffer.from(r.b64, 'base64')); ok++;
}
fs.copyFileSync(path.join(here, 'MODELS_README.md'), path.join(out, 'README.md'));
console.log(`exported ${ok}/${n} models → ${out}`); await browser.close();

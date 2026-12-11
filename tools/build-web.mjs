// Bundles the game into ONE self-contained HTML file (dist-web/ufto.html) — used for the shareable web prototype.
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
let html = read('game/index.html');
html = html.replace(/<link rel="stylesheet" href="\.\.\/node_modules\/@fontsource[^>]*>\n?/g, '');
html = html.replace('<link rel="stylesheet" href="style.css">',
  '<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Fredoka:wght@400;600;700&display=swap" rel="stylesheet">\n<style>\n' + read('game/style.css') + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  const p = src.startsWith('../') ? src.slice(3) : 'game/' + src;
  return '<script>\n' + read(p).replace(/<\/script/g, '<\\/script') + '\n</script>';
});
fs.mkdirSync(path.join(root, 'dist-web'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist-web', 'ufto.html'), html);
console.log('built dist-web/ufto.html', Math.round(html.length / 1024), 'KB');

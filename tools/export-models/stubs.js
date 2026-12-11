// minimal helpers the model files expect from game.js
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (arr) => arr[0];
const hex = c => '#' + c.toString(16).padStart(6, '0');
function textSprite() { const g = new THREE.Group(); g.material = {}; g.scale.set(1,1,1); return g; } // text labels are UI, not models

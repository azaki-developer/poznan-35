// Sweep of difficulty and starting coins. node tests/tune.mjs level hard1,hard2,... coins1,coins2,... [games]
import { play } from './bots.mjs'; import { LEVELS } from '../docs/js/sim.js';
const lv = +process.argv[2], H = process.argv[3].split(',').map(Number), C = (process.argv[4] || '').split(',').filter(Boolean).map(Number), N = +process.argv[5] || 12, L = LEVELS[lv - 1], coins = C.length ? C : [L.coins], B = ['random', 'bigs', 'casual', 'beginner', 'good'];
console.log(`L${lv} ${L.name}: won % / mean hearts left   ` + B.join('   '));
for (const c of coins) for (const h of H) { L.coins = c; L.hard = h; const o = B.map(b => { let w = 0, s = 0; for (let i = 1; i <= N; i++) { const g = play(lv, b, i, .08); if (g.over === 'won') { w++; s += g.hearts; } } return `${String(Math.round(w / N * 100)).padStart(3)}% ${(s / N).toFixed(1)}`; }); console.log(`coins ${c} hard ${h.toFixed(2)}   ` + o.join('   ')); }

// Puts the computer players into the browser, for screenshots. node tests/make_auto.mjs writes docs/auto.js (delete it afterwards).
// In the browser console: A = await import('/auto.js'); p35.begin(1); A.auto('good', 30)
import fs from 'fs'; const u = p => new URL(p, import.meta.url), t = fs.readFileSync(u('bots.mjs'), 'utf8').split('\n'), a = t.findIndex(l => l.startsWith('const rnd')), b = t.findIndex(l => l.startsWith('export function play'));
fs.writeFileSync(u('../docs/auto.js'), `import { sun, crownHit } from './js/field.js'; import { TOOLS, RULE, sailHit, isTree } from './js/sim.js';
const F = window.p35.F, R = window.p35.routes;
${t.slice(a, b).join('\n')}
let bot, on;
/** let a computer player play for some seconds of game time, without drawing */
export function auto(name, sec, seed = 5, stop) {
  const p = window.p35, G = p.game; if (on !== G || !bot) { on = G; bot = BOTS[name](seed * 7919 + 13); } if (p.state === 'plan') { for (let i = 0; i < 16; i++) bot(G); p.go(); } const r = p.R.render; p.R.render = () => { }; const end = G.t + sec;
  try { while (G.t < end && !G.over) { if (G.offer) { if (stop === 'half') break; const id = bot.pick ? bot.pick(G, [...G.offer]) : G.offer[0]; document.querySelector('#card [data-a="' + G.offer.indexOf(id) + '"]').click(); } bot(G); p.step(.05); if (stop && stop !== 'half' && stop(G)) break; } } finally { p.R.render = r; } p.R.shadowMap.needsUpdate = true; p.step(.001); return [p.state, +G.t.toFixed(1), G.hearts, G.coins, G.items.map(i => i.t[0]).join(''), G.done, G.lost];
}
`);

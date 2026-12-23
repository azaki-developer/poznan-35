// Computer players. node tests/bots.mjs [level] [games] [player]  -> how each way of playing ends
import fs from 'fs'; import { makeField, unpack, sun } from '../docs/js/field.js'; import { crownHit } from '../docs/js/field.js'; import { Game, LEVELS, TOOLS, RULE, routesOf, sailHit, isTree } from '../docs/js/sim.js';
const D = new URL('../docs/data/', import.meta.url), W = JSON.parse(fs.readFileSync(new URL('world.json', D))), heat = JSON.parse(fs.readFileSync(new URL('heat.json', D)));
export const F = makeField(W, unpack(JSON.parse(fs.readFileSync(new URL('ground.json', D))).b64)), R = routesOf(W);
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
/** all spots near the walks where a thing can stand at the start of the round (made once per level and thing) */
const SPOT = {}; function spots(g, t) {
  const key = g.L.id + t; if (SPOT[key]) return SPOT[key]; const out = [], seen = new Set(), off = t === 'sail' || t === 'mist' ? [0] : t === 'big' ? [-9, -7.5, -6, -4.5, -3.2, 3.2, 4.5, 6, 7.5, 9] : [-6, -4.5, -3.2, -2.1, 2.1, 3.2, 4.5, 6], items = g.items, coins = g.coins, st = g.stock; g.items = []; g.coins = 99; g.stock = { fountain: 1, sail: 1, mist: 1 };
  for (const [k, r] of Object.entries(g.routes)) for (let i = 2; i < r.n - 1; i += 2) for (const o of off) { const p = r.at(r.s[i], o), x = Math.round(p.x * 2) / 2, z = Math.round(p.z * 2) / 2, id = x + ',' + z; if (seen.has(id)) continue; seen.add(id); if (!g.why(t, x, z)) out.push({ x, z, k, i }); }
  g.items = items; g.coins = coins; g.stock = st; return SPOT[key] = out;
}
/** sunny metres of walk that a tree or sail turns into shade, averaged over some moments from now on */
function gain(g, t, q, look) {
  const T = TOOLS[t], it = { t, x: q.x, z: q.z, y: F.y(q.x, q.z), h: T.h, r: T.r, dir: g.routes[q.k].at(g.routes[q.k].s[q.i]).dir }, hit = t === 'sail' ? sailHit : crownHit; let v = 0; const save = g.t;
  for (const dt of look) { g.t = Math.min(g.L.len, save + dt); const s = sun(g.hour()); for (const [k, r] of Object.entries(g.routes)) for (let i = 0; i < r.n; i++) { const x = r.a[i * 4], z = r.a[i * 4 + 1], y = r.a[i * 4 + 2] + RULE.eye; if (Math.abs(x - q.x) > 30 || Math.abs(z - q.z) > 30 || !hit(it, x, y, z, s) || g.city(k, i, 0) < .5) continue; v += (g.built(x, y, z, s) < .5 ? .08 : 1) * (g.hot[k][i] ? 1.4 : 1); } } g.t = save; return v / look.length;
}
/** steer the cloud: go for the group with the most heat, follow it, let go when nobody there needs it */
function steer(g, st, from, react) {
  if (g.plan || !g.L.tools.includes('cloud')) return; const T = TOOLS.cloud, hot = g.people.filter(p => p.st === 'walk' || p.st === 'line'), pos = p => g.routes[p.r].at(p.d + 2, p.o);
  if (g.cloud) { const near = hot.filter(p => { const q = pos(p); return Math.hypot(q.x - g.cloud.tx, q.z - g.cloud.tz) < g.cloudR * 1.3 && p.heat > 12; }); if (!near.length) { g.drop(); st.next = g.t + react; return true; } let x = 0, z = 0, w = 0; for (const p of near) { const q = pos(p), k = p.heat ** 1.5; x += q.x * k; z += q.z * k; w += k; } g.steer(x / w, z / w); return true; }
  if (g.t < (st.next || 0) || g.puff < T.min + .5) return; let b = null, bv = 0; for (const p of hot) { if (p.sun < .5 || p.heat < from) continue; const q = pos(p); let v = 0; for (const o of hot) { const s = pos(o); if (o.sun > .5 && Math.hypot(s.x - q.x, s.z - q.z) < g.cloudR) v += o.heat; } if (v > bv) { bv = v; b = q; } } if (b) { g.steer(b.x, b.z); return true; }
}
const best = (list, r, tries, f) => { let b = null, bv = 0; for (let i = 0; i < tries && list.length; i++) { const q = list[Math.floor(r() * list.length)], v = f(q); if (v > bv) { bv = v; b = q; } } return b && { ...b, v: bv }; };
const shady = (g, q, looks) => looks.reduce((n, dt) => { const s = sun(g.hour(g.t + dt)), y = F.y(q.x, q.z) + 1.8; return n + (F.open(q.x, y, q.z, s) < .5 || g.built(q.x, y, q.z, s) < .5); }, 0) / looks.length, part = (g, q) => g.routes[q.k].s[q.i] / g.routes[q.k].len;
/** the limited things and benches: care 0 = anywhere, 1 = with sense */
function gifts(g, r, care) {
  for (const t of ['fountain', 'mist', 'sail']) if (g.stock[t] > 0) {
    const free = q => !g.why(t, q.x, q.z), S = spots(g, t), q = !care ? best(S, r, 6, q => free(q) ? r() + .01 : 0) : t === 'fountain' ? best(S, r, 90, q => free(q) ? (1 - Math.abs(part(g, q) - .3)) * (.4 + shady(g, q, [2, 25, 50])) : 0) : t === 'mist' ? best(S, r, 60, q => free(q) ? (1 - Math.abs(part(g, q) - .62)) * (g.sunAt(q.k, g.routes[q.k].s[q.i]) > .5 ? 1 : .2) : 0) : best(S, r, 50, q => free(q) ? gain(g, t, q, [2, 25, 50]) : 0);
    if (q) { g.put(t, q.x, q.z); return true; }
  }
  if (g.L.tools.includes('bench') && !g.lack('bench')) {
    const B = g.items.filter(i => i.t === 'bench'), sit = g.ahead().sit, want = care ? sit > 5 ? 3 : sit > 1 ? 2 : sit : 2, aim = care ? [.2, .32, .6][B.length] : .5; if (g.free || B.length < want) {
      const many = k => care ? .3 + g.queue.filter(p => p.r === k && ['marek', 'halina'].includes(p.k)).length / (1 + 2 * B.filter(b => g.routes[k].near(b.x, b.z).d < 7).length) : 1, W = Object.fromEntries(Object.keys(g.routes).map(k => [k, many(k)]));
      const q = best(spots(g, 'bench'), r, care ? 90 : 8, q => { if (g.why('bench', q.x, q.z)) return 0; const s = shady(g, q, care ? [4, 20, 40] : [0]); return s < (care ? .6 : .5) ? 0 : s * W[q.k] * (1.1 - Math.abs(part(g, q) - (aim ?? .5))); }); if (q) { g.put('bench', q.x, q.z); return true; } }
  }
}
const planter = (seed, o) => { const r = rnd(seed); let next = 2, st = {}, n = 0; const f = g => { if (steer(g, st, ...o.cloud)) { next = Math.max(next, g.t + 1); return; } if (!g.plan) { if (g.t < next) return; next = g.t + o.wait + o.more * r(); } if (n++ % 3 === 1 && gifts(g, r, o.care)) return;
  const ts = (o.only || (g.L.tools.includes('big') && r() < o.big ? ['big'] : ['tree'])).filter(t => g.L.tools.includes(t)); for (const t of ts) { if (g.lack(t)) { if (o.only && t === 'big' && spots(g, 'big').length > 20) return; continue; } const q = best(spots(g, t), r, o.tries, q => g.why(t, q.x, q.z) ? 0 : gain(g, t, q, [2])); if (q && q.v > (t === 'big' ? 3 : 1.5)) { g.put(t, q.x, q.z); return; } } }; f.pick = (g, ids) => ids[Math.floor(r() * 3)]; return f; };
export const BOTS = {
  nothing: () => () => { },
  random: seed => { const r = rnd(seed); let st = {}; return g => { if (!g.plan) { if (g.cloud) { if (g.t > st.end) { g.drop(); st.next = g.t + 6 + 8 * r(); } } else if (g.t > (st.next ??= 4 + 6 * r()) && g.people.length) { const p = g.people[Math.floor(r() * g.people.length)], q = g.routes[p.r].at(p.d); g.steer(q.x, q.z); st.end = g.t + 2; } } if (!g.plan && g.t % 1 > .06) return; const ts = g.L.tools.filter(t => t !== 'cloud' && !g.lack(t)), t = ts[Math.floor(r() * ts.length)]; if (!t) return; const s = spots(g, t); for (let i = 0; i < 6; i++) { const q = s[Math.floor(r() * s.length)]; if (q && !g.put(t, q.x, q.z)) return; } }; },
  // the plan that always won in version 2: a big tree in every free place, then benches, hardly any small trees
  bigs: seed => planter(seed, { tries: 14, wait: 2.5, more: 2, cloud: [72, 3], care: 0, only: ['big', 'tree'] }),
  // first-time player: slow, takes a spot that looks fine, uses the cloud late
  casual: seed => planter(seed, { tries: 5, wait: 4, more: 3, cloud: [82, 5], care: 0, big: .35 }),
  // puts shade where it is best right now, never thinks ahead
  beginner: seed => planter(seed, { tries: 16, wait: 2.5, more: 2, cloud: [72, 3], care: 0, big: .3 }),
  // looks for the best spot, thinks about where the shade goes, builds avenues, picks the card that fits
  good: seed => { const r = rnd(seed); let next = 0, st = {}; const f = g => {
    if (steer(g, st, 45, .8)) { next = Math.max(next, g.t + .6); return; } if (!g.plan) { if (g.t < next) return; next = g.t + 1.2 + r(); } if (g.items.length >= 3 && gifts(g, r, 1)) return; if (g.coins < 5 || g.L.len - g.t < 8) return; let b = null;
    for (const t of ['tree', 'big']) { if (g.lack(t) || !g.L.tools.includes(t)) continue; const q = best(spots(g, t), r, 45, q => { if (g.why(t, q.x, q.z)) return 0; let v = gain(g, t, q, [2, 20, 40]); if (t === 'tree') { const n = g.items.filter(i => i.t === 'tree' && Math.hypot(i.x - q.x, i.z - q.z) < RULE.near).length; v *= n >= 2 ? 1.5 : n ? 1.2 : 1; } return v / TOOLS[t].cost; }); if (q && (!b || q.v > b.v)) b = { t, ...q }; } if (b) g.put(b.t, b.x, b.z); };
    f.pick = (g, ids) => { const a = g.ahead(), w = { fountain: a.dry * 1.2 - 2 * g.items.filter(i => i.t === 'fountain').length, sail: 2.4, mist: 3.2, benches: a.sit * .7, coins: 3, brolly: a.all * .22, bigcloud: 2.2, fastcloud: 2.6, icecream: g.people.filter(p => p.heat > 40).length * .9 }; return ids.sort((x, y) => w[y] - w[x])[0]; }; return f; },
};
export function play(level, bot, seed, dt = .05, watch) { const g = new Game(LEVELS[level - 1], F, R, heat, seed + 11), b = BOTS[bot](seed * 7919 + 13), r = rnd(seed + 5); let n = 0; for (let i = 0; i < 16; i++) b(g); g.go(); while (!g.over && n++ < 9000) { if (g.offer) g.pick(b.pick ? b.pick(g, [...g.offer]) : g.offer[Math.floor(r() * 3)]); b(g); g.tick(dt); watch?.(g); g.ev.length = 0; } return g; }
if (process.argv[1].endsWith('bots.mjs')) {
  const lv = +process.argv[2] || 1, N = +process.argv[3] || 6;
  for (const bot of process.argv[4] ? process.argv[4].split(',') : Object.keys(BOTS)) { const n = bot === 'nothing' ? 1 : N, r = []; for (let s = 1; s <= n; s++) r.push(play(lv, bot, s)); const st = [3, 2, 1].map(k => r.filter(g => g.stars() === k).length).join('/'), won = r.filter(g => g.over === 'won').length, S = {}; for (const g of r) for (const [k, v] of g.shares()) S[k] = (S[k] || 0) + v / n;
    console.log(`L${lv} ${bot.padEnd(9)} won ${String(won).padStart(2)}/${n} stars ${st.padEnd(8)} home ${(r.reduce((a, g) => a + g.done, 0) / n).toFixed(1)}/${r[0].total} end ${(r.reduce((a, g) => a + g.t, 0) / n).toFixed(0)}s things ${(r.reduce((a, g) => a + g.items.length, 0) / n).toFixed(0)} coins ${(r.reduce((a, g) => a + g.coins, 0) / n).toFixed(0)} cool ${(r.reduce((a, g) => a + g.coolSum / Math.max(1, g.done), 0) / n * 100).toFixed(0)}% | ${Object.entries(S).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v * 100).toFixed(0)).join(', ')}`); }
}

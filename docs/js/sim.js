// The rules of the game. Pure numbers: the screen only shows what happens in here.
import { sun, crownHit, LEAF } from './field.js?v=a69e586d';

/** cost: coins. Things without a cost come in a fixed number per level (stock) or as a card at half-time. move: can be moved while people walk */
export const TOOLS = {
  tree: { cost: 5, h: 8.6, r: 3.7, gap: 3.6 },
  big: { cost: 9, h: 13.2, r: 6.3, gap: 7 },
  bench: { cost: 3 },
  fountain: { cost: 0, time: 1.5, cool: 22, line: 4 },
  sail: { cost: 0, w: 14, d: 9, h: 5.6, move: 1 },
  mist: { cost: 0, r: 3.5, load: 8, fill: 1.6, cool: 28, weak: 9, move: 1 },
  cloud: { cost: 0, r: 15, time: 6, fill: 20, min: 1.5 },     // seconds it lasts, seconds to fill up again, least it needs to start
};
export const isTree = t => t === 'tree' || t === 'big';
// v: metres per second on the map, sens: how fast the heat adds up, sit: uses benches
export const WHO = {
  kuba: { v: 7.2, sens: 1 }, student: { v: 6.9, sens: 1 }, office: { v: 6.5, sens: 1.05 }, kid: { v: 7.3, sens: 1.12 },
  ola: { v: 5.9, sens: 1.35 }, marek: { v: 5.1, sens: 1, sit: 1 }, halina: { v: 4.6, sens: 1.05, sit: 1 },
};
export const RULE = {
  hearts: 3, heatK: .5, heatFrom: 29.8, tired: 55, danger: 78, eye: 2, pays: 3, bonus: 3, early: .7, late: 1.5,       // early, late: a round gets harder toward its end
  cool: 9, avenue: 18, sail: 2, bench: 26, thirst: 1.45, tire: 1.5, need: .35, hot: 1.4, brolly: .7,       // cooling per second; thirst, tire, hot, brolly: how much faster or slower the heat adds up; need: how well people cool down before they drank or sat down
  near: 9.6, row: 3,                                                                          // trees this close together form an avenue, from three on
};
const CAST = { S: 'student', K: 'kuba', O: 'office', C: 'kid', A: 'ola', M: 'marek', H: 'halina' }, ANY = ['student', 'office', 'student', 'kuba', 'kid', 'office'];
/** cards to pick from at half-time */
export const PICKS = ['fountain', 'sail', 'mist', 'benches', 'coins', 'brolly', 'bigcloud', 'fastcloud', 'icecream'];
/** waves: [second, route, people in order, seconds between them, T = a tram brings them]. x: anybody, *: the person before is thirsty */
export const LEVELS = [
  { id: 1, name: 'The bus stop', from: 9.75, to: 11.5, len: 62, coins: 15, hard: 1.8, tools: ['tree', 'cloud'], stock: {}, routes: ['bus'], end: { bus: 'bus' },
    waves: [[1, 'bus', 'K', 1], [7, 'bus', 'xx', 1.4], [15, 'bus', 'A', 1], [20, 'bus', 'xxx', 1.2], [29, 'bus', 'Ax', 1.8], [36, 'bus', 'xxx', 1.2], [44, 'bus', 'xAx', 1.4], [52, 'bus', 'xxxx', 1.1]] },
  { id: 2, name: 'Behind the dorms', from: 10, to: 12.25, len: 80, half: 34, coins: 26, hard: 1.25, tools: ['tree', 'big', 'bench', 'cloud'], stock: {}, routes: ['lawn'], end: { lawn: 'tram' },
    waves: [[1, 'lawn', 'xx', 1.3], [8, 'lawn', 'H', 1], [14, 'lawn', 'xxx', 1.2], [23, 'lawn', 'Mx', 1.8], [30, 'lawn', 'xxx', 1.1], [40, 'lawn', 'HM', 2.2], [49, 'lawn', 'xxxx', 1.1], [58, 'lawn', 'Hxx', 1.5], [66, 'lawn', 'MxH', 1.8], [74, 'lawn', 'xxxxx', 1]] },
  { id: 3, name: 'The long pavement', from: 13, to: 15.25, len: 84, half: 36, coins: 22, hard: 1.2, tools: ['tree', 'bench', 'fountain', 'sail', 'cloud'], stock: { fountain: 1, sail: 1 }, routes: ['street', 'shop'], end: { street: 'bus', shop: 'shop' },
    waves: [[1, 'street', 'x*x', 1.4], [8, 'shop', 'xx*', 1.4], [16, 'street', 'Hx*', 1.8], [24, 'shop', 'xxx*', 1.2], [31, 'street', 'x*Mx', 1.5], [40, 'shop', 'Hx*x', 1.7], [48, 'street', 'x*xxx*', 1.1], [57, 'shop', 'Mx*x', 1.5], [65, 'street', 'Hxx*x', 1.5], [75, 'shop', 'x*xx*xx', 1]] },
  { id: 4, name: 'Under the road', from: 14, to: 16.25, len: 86, half: 38, coins: 24, hard: 0.98, tools: ['tree', 'big', 'bench', 'fountain', 'mist', 'cloud'], stock: { fountain: 1, mist: 1 }, routes: ['under', 'tunnel'], end: { under: 'home', tunnel: 'home' },
    waves: [[1, 'under', 'xx', 1.3], [8, 'tunnel', 'Ax*', 1.5], [17, 'under', 'Hx', 1.8], [25, 'tunnel', 'x*xx', 1.1], [33, 'under', 'AM', 1.8], [42, 'tunnel', 'xx*xx', 1], [50, 'under', 'Hx*A', 1.6], [59, 'tunnel', 'Mxx*', 1.4], [67, 'under', 'xAx*x', 1.2], [77, 'tunnel', 'Hxx*xx', 1.1]] },
  { id: 5, name: 'Rush hour', from: 15.5, to: 17.75, len: 104, half: 48, coins: 26, hard: 0.74, tools: ['tree', 'big', 'bench', 'fountain', 'sail', 'mist', 'cloud'], stock: { fountain: 1, sail: 1, mist: 1 }, routes: ['work', 'dorm'], end: { work: 'tram', dorm: 'home' },
    waves: [[1, 'work', 'xx*', 1.3], [7, 'dorm', 'xxx', .9, 'T'], [15, 'work', 'Hxx', 1.6], [23, 'dorm', 'x*xAx', .9, 'T'], [31, 'work', 'x*Mxx*', 1.2], [40, 'dorm', 'Hxx*xx', .9, 'T'], [51, 'work', 'Axx*x', 1.2], [59, 'dorm', 'xx*xMx', .9, 'T'], [68, 'work', 'x*Hxx*x', 1.1], [78, 'dorm', 'Ax*xxHx', .9, 'T'], [88, 'work', 'xx*Mxx*', 1.1], [97, 'dorm', 'x*xxHx*xA', .8, 'T']] },
];
/** felt temperature (UTCI) from the real 27 June run: [shade, sun] at an hour */
export function felt(heat, hour) { const a = Math.max(8, Math.min(19, Math.floor(hour))), b = Math.min(19, a + 1), t = Math.max(0, Math.min(1, hour - a)); return ['shade', 'sun'].map(k => heat[a][k] * (1 - t) + heat[b][k] * t); }
export class Route {
  constructor(a, name) { this.name = name; this.n = a.length / 4; this.a = a; const s = this.s = new Float32Array(this.n); for (let i = 1; i < this.n; i++) s[i] = s[i - 1] + Math.hypot(a[i * 4] - a[i * 4 - 4], a[i * 4 + 1] - a[i * 4 - 3]); this.len = s[this.n - 1]; }
  idx(d) { let i = Math.min(this.n - 2, Math.max(0, Math.floor(d / this.len * (this.n - 1)))); while (i > 0 && this.s[i] > d) i--; while (i < this.n - 2 && this.s[i + 1] < d) i++; return i; }
  at(d, o = 0) { const i = this.idx(d), a = this.a, k = i * 4, t = Math.max(0, Math.min(1, (d - this.s[i]) / (this.s[i + 1] - this.s[i] || 1))), dx = a[k + 4] - a[k], dz = a[k + 5] - a[k + 1], l = Math.hypot(dx, dz) || 1; return { x: a[k] + dx * t - dz / l * o, z: a[k + 1] + dz * t + dx / l * o, y: a[k + 2] + (a[k + 6] - a[k + 2]) * t, dir: Math.atan2(dx, dz), kind: a[k + 3], i, t }; }
  /** closest distance from a point to the walk, and where */
  near(x, z) { let b = 1e9, r = 0; for (let i = 0; i < this.n; i++) { const d = (this.a[i * 4] - x) ** 2 + (this.a[i * 4 + 1] - z) ** 2; if (d < b) { b = d; r = i; } } return { d: Math.sqrt(b), s: this.s[r], i: r }; }
  /** every place where the walk comes within R of a point (a winding walk can pass twice) */
  passes(x, z, R) { const o = []; let c = null; for (let i = 0; i < this.n; i++) { const d = Math.hypot(this.a[i * 4] - x, this.a[i * 4 + 1] - z); if (d < R) { if (!c || i - c.last > 4) o.push(c = { d, i, last: i }); else { c.last = i; if (d < c.d) { c.d = d; c.i = i; } } } } return o.map(q => ({ d: q.d, i: q.i, s: this.s[q.i] })); }
}
const back = a => { const o = []; for (let i = a.length - 4; i >= 0; i -= 4) o.push(a[i], a[i + 1], a[i + 2], a[i + 3]); return o; };
export function routesOf(W) { const o = {}; for (const [k, v] of Object.entries(W.walk)) o[k] = new Route(v, k); o.shop = new Route(back(W.walk.street), 'shop'); return o; }
/** wide paving and asphalt: at least 70 % hard ground within 5 m. It gets hotter than a path through grass */
function hotGround(F, r) { const o = new Uint8Array(r.n); for (let i = 0; i < r.n; i++) { if (r.a[i * 4 + 3]) continue; let n = 0, h = 0; for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++) if (u * u + v * v < 26) { const c = F.cls(r.a[i * 4] + u, r.a[i * 4 + 1] + v); if (c === 255) continue; n++; if (c >= 4 && c <= 7 || c === 254 || c === 15) h++; } o[i] = n && h / n > .7 ? 1 : 0; } return o; }
const ringOf = (n, r) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r]), FOUR = ringOf(4, 1), ROOM = [...ringOf(12, 5.5), ...ringOf(8, 2.5)], SOIL = new Set([0, 1, 2, 3, 10, 14]);
export function sailHit(t, x, y, z, s) { const T = TOOLS.sail, k = (t.y + T.h - y) / s.y, a = x + s.x * k - t.x, b = z + s.z * k - t.z, S = Math.sin(t.dir), C = Math.cos(t.dir); return Math.abs(a * S + b * C) < T.w / 2 && Math.abs(a * C - b * S) < T.d / 2; }

export class Game {
  constructor(level, F, routes, heat, seed = 1) {
    this.L = level; this.F = F; this.heat = heat; this.routes = Object.fromEntries(level.routes.map(r => [r, routes[r]])); this.seed = seed * 7919 % 2147483647 || 1; this.t = 0; this.T = 0; this.plan = true; this.coins = level.coins; this.hearts = RULE.hearts; this.people = []; this.items = []; this.cloud = null; this.puff = TOOLS.cloud.time; this.ev = []; this.score = 0; this.row = 0; this.done = 0; this.lost = 0; this.id = 0; this.over = null; this.coolSum = 0; this.best = 0;
    this.tools = [...level.tools]; this.stock = { fountain: 0, sail: 0, mist: 0, ...level.stock }; this.free = 0; this.brolly = 0; this.cloudR = TOOLS.cloud.r; this.cloudFill = TOOLS.cloud.fill; this.offer = null; this.halfDone = !level.half; this.avenues = 0;
    this.saved = {}; this.n = { rest: 0, drink: 0, mist: 0, cloud: 0, trees: 0, big: 0, things: 0 };      // saved: heat kept away, by whom. n: counters for the badges
    this.queue = []; this.trams = []; let w = 0; for (const [t, r, who, gap, veh] of level.waves) { let i = 0, last = null; const shift = w ? (this.rnd() - .5) * 2 : 0; if (veh) this.trams.push({ r, at: t + shift - .4, go: t + shift + who.replace(/\*/g, '').length * gap + 2.2 }); for (const c of who) { if (c === '*') { last.dry = 1; continue; } this.queue.push(last = { t: t + shift + i * gap, r, k: CAST[c] || ANY[Math.floor(this.rnd() * ANY.length)], w, veh: veh && i === 0 }); i++; } w++; } this.queue.sort((a, b) => a.t - b.t); this.total = this.queue.length;
    this.hot = Object.fromEntries(Object.entries(this.routes).map(([k, r]) => [k, r.hot ??= hotGround(F, r)])); this.bake(); this.clock();
  }
  /** the planning moment ends: people start to come */
  go() { if (!this.plan) return; this.plan = false; this.ev.push({ e: 'go' }); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  hour(t = this.t) { const L = this.L; return L.from + (L.to - L.from) * Math.min(1.12, t / L.len); }
  clock() { this.h = this.hour(); this.s = sun(this.h); [this.uShade, this.uSun] = felt(this.heat, this.h); }
  /** sun or shade of the city itself along every walk, for the whole round (the sun moves, the houses do not) */
  bake() {
    const N = 24; this.N = N; this.lit = {}; for (const [k, r] of Object.entries(this.routes)) {
      const g = new Float32Array((N + 1) * r.n); for (let q = 0; q <= N; q++) { const s = sun(this.hour(q / N * this.L.len * 1.12)); for (let i = 0; i < r.n; i++) { const kind = r.a[i * 4 + 3]; g[q * r.n + i] = kind === 1 || kind === 3 ? 0 : this.F.open(r.a[i * 4], r.a[i * 4 + 2] + RULE.eye, r.a[i * 4 + 1], s); } } this.lit[k] = g;
    }
  }
  city(k, i, f) { const g = this.lit[k], n = this.routes[k].n, u = Math.min(this.N - .001, this.t / (this.L.len * 1.12) * this.N), q = u | 0, w = u - q, j = Math.min(n - 1, i + 1), A = g[q * n + i] * (1 - f) + g[q * n + j] * f, B = g[q * n + n + i] * (1 - f) + g[q * n + n + j] * f; return A * (1 - w) + B * w; }
  /** shade from what the player put there, and from the cloud. this.by says who gives it */
  built(x, y, z, s = this.s) {
    this.by = null; if (this.cloud && Math.hypot(x - this.cloud.x, z - this.cloud.z) < this.cloudR) { this.by = 'cloud'; return .1; } let sail = null;
    for (const it of this.items) { if (Math.abs(it.x - x) > 45 || Math.abs(it.z - z) > 45) continue; if (it.r) { if (crownHit(it, x, y, z, s)) { if (!this.by || it.av && !this.by.av) this.by = it; if (it.av) break; } } else if (it.t === 'sail' && !sail && sailHit(it, x, y, z, s)) sail = it; }
    if (this.by) return LEAF; if (sail) { this.by = sail; return .08; } return 1;
  }
  /** share of direct sun at a place on a walk. Sets this.by: an item, 'cloud', 'trees' (already here), 'houses', 'roof' (tunnel, station) or null */
  sunAt(k, d, o = 0) { const r = this.routes[k], p = r.at(d, o), c = this.city(k, p.i, p.t), b = this.built(p.x, p.y + RULE.eye, p.z); this.at = p; if (c < .5 && !(b < .5 && this.by?.av)) { this.by = p.kind === 1 || p.kind === 3 ? 'roof' : c < LEAF * .6 ? 'houses' : 'trees'; return c; } return b < .5 ? b : c; }
  price(t) { return t === 'bench' && this.free > 0 ? 0 : TOOLS[t].cost; }
  /** can the player take one from the tray? '' or the reason why not */
  lack(t) { if (t === 'cloud') return this.plan ? 'wait' : this.cloud || this.puff >= TOOLS.cloud.min ? '' : 'none'; if (t in this.stock) return this.stock[t] > 0 ? '' : 'stock'; return this.coins < this.price(t) ? 'coins' : ''; }
  /** why something cannot go here, or '' */
  why(t, x, z) {
    const T = TOOLS[t], no = this.lack(t); if (no) return no; const c = this.F.cls(x, z), F = this.F; if (c === 253) return 'far'; if (c === 255) return 'house'; if (c === 254 || c === 8 || c === 9) return 'tram'; if (c === 4 || c === 6) return 'road';
    let nr = 1e9; for (const r of Object.values(this.routes)) { const q = r.near(x, z); if (Math.abs(r.a[q.i * 4 + 2] - F.y(x, z)) < 2.5) nr = Math.min(nr, q.d); } const y = F.y(x, z), steep = Math.max(...FOUR.map(([u, v]) => Math.abs(F.y(x + u, z + v) - y))), Q = F.trunks, trunk = d => { for (let i = 0; i < Q.length; i += 3) if ((Q[i] - x) ** 2 + (Q[i + 1] - z) ** 2 < d * d) return true; return false; };
    if (isTree(t)) {
      if (nr < (t === 'big' ? 2.6 : 1.7)) return 'path'; if (!SOIL.has(c)) return 'soil'; if (steep > 1.3) return 'steep'; if (FOUR.some(([u, v]) => F.cls(x + u, z + v) === 255)) return 'house'; if (trunk(t === 'big' ? 5.5 : 2.2)) return t === 'big' ? 'room' : 'tree';
      if (t === 'big' && ROOM.some(([u, v]) => { const k = F.cls(x + u, z + v); return k === 255 || Math.hypot(u, v) < 3 && !SOIL.has(k); })) return 'room';
    } else if (t === 'bench' || t === 'fountain') { if (nr < 1.5) return 'path'; if (nr > (t === 'bench' ? 6.5 : 5.5)) return 'nobody'; if (trunk(1.4)) return 'tree'; } else if (nr > (t === 'sail' ? 5 : 2)) return 'nobody';
    else if (steep > .9) return 'steep';
    for (const i of this.items) { const d = Math.hypot(i.x - x, i.z - z), a = isTree(t), b = isTree(i.t); if (a && b ? d < (t === 'big' || i.t === 'big' ? t === i.t ? 9 : 5.5 : T.gap) : t === 'sail' || i.t === 'sail' ? t === i.t && d < 9 : d < 1.9) return a && b && t === 'big' ? 'room' : 'tree'; }
    return '';
  }
  put(t, x, z, keep) {
    const w = keep ? '' : this.why(t, x, z); if (w) return w; const T = TOOLS[t], it = keep || { t, id: ++this.id, help: 0, sum: 0, who: 0 }; Object.assign(it, { x, z, y: this.F.y(x, z), h: T.h, r: T.r, born: this.T });
    if (!keep) { if (t in this.stock) this.stock[t]--; else { it.paid = this.price(t); if (t === 'bench' && this.free > 0) this.free--; this.coins -= it.paid; } this.n.things++; if (isTree(t)) this.n.trees++; if (t === 'big') this.n.big++; }
    if (!isTree(t)) { const q = Object.values(this.routes).map(r => ({ r, ...r.near(x, z) })).sort((a, b) => a.d - b.d)[0], p = q.r.at(q.s); it.dir = t === 'sail' || t === 'mist' ? p.dir : Math.atan2(p.x - x, p.z - z); if (t === 'mist') { it.x = p.x; it.z = p.z; it.y = p.y; it.load ??= T.load; } if (t === 'bench') it.seats = [0, 0]; if (t === 'fountain') it.q = []; it.pass = Object.fromEntries(Object.values(this.routes).map(r => [r.name, r.passes(it.x, it.z, t === 'mist' ? T.r : 7.5).filter(q => Math.abs(r.a[q.i * 4 + 2] - it.y) < 2.5)])); }
    this.items.push(it); this.ev.push({ e: 'put', it, again: !!keep }); if (t === 'tree') this.link(); return '';
  }
  /** how many small trees would stand together if one more came here */
  rowAt(x, z) { const A = this.items.filter(i => i.t === 'tree'), g = [{ x, z }], seen = new Set(); for (let i = 0; i < g.length; i++) for (const b of A) if (!seen.has(b) && Math.hypot(b.x - g[i].x, b.z - g[i].z) < RULE.near) { seen.add(b); g.push(b); } return g.length; }
  /** three or more small trees close together are an avenue */
  link() {
    const A = this.items.filter(i => i.t === 'tree'), seen = new Set(); let big = null; for (const a of A) { if (seen.has(a)) continue; const g = [a]; seen.add(a); for (let i = 0; i < g.length; i++) for (const b of A) if (!seen.has(b) && Math.hypot(b.x - g[i].x, b.z - g[i].z) < RULE.near) { seen.add(b); g.push(b); } const av = g.length >= RULE.row; if (av && g.some(i => !i.av)) big = g; for (const i of g) i.av = av; }
    if (big) { this.avenues = Math.max(this.avenues, big.length); this.ev.push({ e: 'avenue', its: big }); }
  }
  /** planning: take something back and get the coins back. While people walk: only what can be moved */
  take(it) { const i = this.items.indexOf(it); if (i < 0 || !this.plan && !TOOLS[it.t].move) return false; this.items.splice(i, 1); if (it.t in this.stock) this.stock[it.t]++; else { this.coins += it.paid; if (it.t === 'bench' && !it.paid) this.free++; } this.n.things--; if (isTree(it.t)) this.n.trees--; if (it.t === 'big') this.n.big--; if (it.t === 'tree') { it.av = false; this.link(); } return true; }
  /** metres of walk that a new tree or sail would keep out of the sun: [now, at the end of the round] */
  gain(t, x, z, dir) {
    const T = TOOLS[t], it = { t, x, z, y: this.F.y(x, z), h: T.h, r: T.r, dir }, e = Math.round(this.N / 1.12), hit = t === 'sail' ? sailHit : crownHit; if (t === 'sail' && dir == null) { const q = Object.values(this.routes).map(r => ({ r, ...r.near(x, z) })).sort((a, b) => a.d - b.d)[0]; it.dir = q.r.at(q.s).dir; }
    return [[this.s, Math.min(this.N, Math.round(this.t / (this.L.len * 1.12) * this.N))], [sun(this.L.to), e]].map(([s, q]) => { let best = 0; for (const [k, r] of Object.entries(this.routes)) { let m = 0; for (let i = 0; i < r.n; i++) if (this.lit[k][q * r.n + i] > .5 && hit(it, r.a[i * 4], r.a[i * 4 + 2] + RULE.eye, r.a[i * 4 + 1], s) && this.built(r.a[i * 4], r.a[i * 4 + 2] + RULE.eye, r.a[i * 4 + 1], s) > .5) m++; best = Math.max(best, m); } for (const b of this.items) if (b.t === 'bench' && t !== 'sail' && crownHit(it, b.x, b.y + 1.8, b.z, s)) best += 1; return Math.round(best * 1.5); });
  }
  /** hold the cloud over a place: it floats after the finger and runs out */
  steer(x, z) { const w = this.lack('cloud'); if (w) return w; if (this.cloud) { this.cloud.tx = x; this.cloud.tz = z; } else { this.cloud = { x, z, tx: x, tz: z }; this.n.cloud++; this.ev.push({ e: 'cloud' }); } return ''; }
  drop() { this.cloud = null; }
  sky(dt) { const T = TOOLS.cloud, c = this.cloud; if (c) { const k = Math.min(1, dt * 7); c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k; if ((this.puff -= dt) <= 0) { this.puff = 0; this.cloud = null; this.ev.push({ e: 'cloudout' }); } } else if (this.puff < T.time) { this.puff = Math.min(T.time, this.puff + dt * T.time / this.cloudFill); if (this.puff >= T.time) this.ev.push({ e: 'cloudfull' }); } }
  /** half-time: three cards, pick one. The first is always a thing, the second a boost. Only things that help somebody who is still to come: no fountain when nobody is thirsty */
  deal() { const some = this.ahead(), use = t => t === 'benches' ? some.sit > 0 && this.tools.includes('bench') : t !== 'fountain' || some.dry > 0, mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, things = mix(PICKS.slice(0, 4).filter(use)), boosts = mix(PICKS.slice(4)); return mix([things[0], boosts[0], mix([things[1], boosts[1]])[0]]); }
  pick(id) { if (!this.offer?.includes(id)) return false; this.offer = null; this.picked = id; if (id in this.stock) { this.stock[id]++; /* a thing this level did not have joins the others */ this.tools = Object.keys(TOOLS).filter(t => t === id || this.tools.includes(t)); } else if (id === 'benches') this.free += 2; else if (id === 'coins') this.coins += 12; else if (id === 'brolly') this.brolly = 1; else if (id === 'bigcloud') this.cloudR *= 1.35; else if (id === 'fastcloud') this.cloudFill *= .5; else if (id === 'icecream') for (const p of this.people) if (p.st !== 'down') { this.relieve(p, 'icecream', 45); p.dry = 0; } this.ev.push({ e: 'picked', id }); return true; }
  /** who is still to come: thirsty, wants to sit, with a baby, all */
  ahead() { const q = this.queue; return { dry: q.filter(p => p.dry).length, sit: q.filter(p => WHO[p.k].sit).length, baby: q.filter(p => p.k === 'ola').length, all: q.length }; }
  spawn(q) { const W = WHO[q.k], p = { id: ++this.id, k: q.k, r: q.r, d: 0, o: (this.rnd() - .5) * 1.5, v: W.v * (.95 + .1 * this.rnd()), heat: 4 + 5 * this.rnd(), dry: q.dry || 0, tire: W.sit || 0, brolly: this.brolly, st: 'walk', born: this.t, tried: {}, sun: 1, warn: 0, w: 0, pay: 0 }; this.people.push(p); this.ev.push({ e: 'in', p }); }
  /** book heat that was kept away from people */
  credit(by, v, p) { const it = typeof by === 'object' ? by : null, k = it ? it.t : by; this.saved[k] = (this.saved[k] || 0) + v; if (it) { it.help += v; it.sum += v; if (p && !p.tried['h' + it.id]) { p.tried['h' + it.id] = 1; it.who++; } if (it.sum >= 40 && (it.r || it.t === 'sail')) { this.ev.push({ e: 'help', it, v: Math.round(it.sum) }); it.sum = 0; } } }
  relieve(p, by, v) { const d = Math.min(p.heat, v); p.heat -= d; this.credit(by, d, p); return Math.round(d); }
  tick(dt) {
    if (this.over || this.offer) return; this.T += dt; if (this.plan) return; this.t += dt; this.clock(); this.sky(dt); const F = this.F;
    if (!this.halfDone && this.t >= this.L.half) { this.halfDone = true; this.offer = this.deal(); this.ev.push({ e: 'half' }); return; }
    while (this.queue.length && this.queue[0].t <= this.t) { const q = this.queue.shift(); if (q.veh) this.ev.push({ e: 'veh', r: q.r }); this.spawn(q); }
    for (const it of this.items) if (it.t === 'mist' && it.load < TOOLS.mist.load) it.load = Math.min(TOOLS.mist.load, it.load + dt / TOOLS.mist.fill);
    const base = RULE.heatK * this.L.hard * (RULE.early + (RULE.late - RULE.early) * Math.min(1, this.t / this.L.len)) * (this.uSun - RULE.heatFrom);
    for (const p of this.people) {
      const W = WHO[p.k], R = this.routes[p.r]; if (p.st === 'gone') continue; if (p.st === 'down') { p.w -= dt; if (p.w <= 0) p.st = 'gone'; continue; }
      const sit = p.st === 'sit', wait = p.st === 'line', q = sit ? p.seat : null, slot = wait ? p.tap.q.indexOf(p) : 0;
      if (sit) { p.sun = this.benchSun(q.it); this.by = p.sun < .5 ? q.it : null; } else p.sun = this.sunAt(p.r, p.d - slot * 1.7, p.o); const by = this.by, hot = !sit && this.hot[p.r][this.at.i], up = base * W.sens * (p.dry ? RULE.thirst : 1) * (p.tire ? RULE.tire : 1) * (hot ? RULE.hot : 1) * (p.brolly ? RULE.brolly : 1);
      if (p.brolly && p.sun > .5) this.credit('brolly', up / RULE.brolly * (1 - RULE.brolly) * dt);
      if (p.sun > .5) { p.heat += up * dt * p.sun; if (p.drank) this.credit(p.drank, up * (RULE.thirst - 1) * dt); if (p.sat) this.credit(p.sat, up * (RULE.tire - 1) * dt); } else { const rate = (sit ? RULE.bench : by?.t === 'sail' ? RULE.sail : by?.av ? RULE.avenue : RULE.cool) * (p.dry || p.tire ? RULE.need : 1), d = Math.min(p.heat, rate * dt); p.heat -= d; if (by) this.credit(by, up * dt + d, p); }
      if (p.heat >= 100) { p.heat = 100; p.st = 'down'; p.w = 5; if (q) q.it.seats[q.n] = 0; if (wait) p.tap.q.splice(slot, 1); this.hearts--; this.lost++; this.row = 0; this.ev.push({ e: 'down', p }); if (this.hearts <= 0) { this.over = 'lost'; this.ev.push({ e: 'end', win: false }); return; } continue; }
      if (p.heat > RULE.danger && !p.warn) { p.warn = 1; this.ev.push({ e: 'warn', p }); } if (p.heat < 60) p.warn = 0;
      if (sit) { p.w += dt; if (p.heat < 6 && p.w > 1.5 || p.w > 8 || p.sun > .5) { p.st = 'walk'; q.it.seats[q.n] = 0; } continue; }
      if (wait) { if (slot === 0 && (p.w += dt) >= TOOLS.fountain.time) { p.tap.q.shift(); p.st = 'walk'; const v = this.relieve(p, p.tap, TOOLS.fountain.cool); p.tap.sum = 0; this.n.drink++; this.ev.push({ e: 'drink', p, it: p.tap, v, dry: p.dry }); if (p.dry) p.drank = p.tap; p.dry = 0; } continue; }
      for (const it of this.items) {
        if (!it.pass) continue; for (const [j, n] of (it.pass[p.r] || []).entries()) {
          const key = it.id + '_' + j, gap = n.s - p.d; if (p.tried[key] || gap > .8 || gap < -4) continue;
          if (it.t === 'mist') { p.tried[key] = 1; if (it.load < 1) { this.ev.push({ e: 'empty', it, p }); continue; } it.load--; const v = this.relieve(p, it, p.sun > .5 ? TOOLS.mist.cool : TOOLS.mist.weak); it.sum = 0; this.n.mist++; this.ev.push({ e: 'mist', p, it, v, weak: p.sun <= .5 }); }
          else if (it.t === 'fountain') { if (!p.dry && p.heat < 50) continue; p.tried[key] = 1; if (it.q.length >= (p.dry ? TOOLS.fountain.line : 1)) { if (p.dry) this.ev.push({ e: 'longline', it, p }); continue; } it.q.push(p); p.st = 'line'; p.tap = it; p.w = 0; p.d = n.s; break; }
          else if (it.t === 'bench' && W.sit && (p.tire || p.heat > 35)) { p.tried[key] = 1; const s = it.seats[0] ? it.seats[1] ? -1 : 1 : 0; if (this.benchSun(it) > .5) { this.ev.push({ e: 'hotbench', it, p }); continue; } if (s < 0) { this.ev.push({ e: 'full', it, p }); continue; } it.seats[s] = p.id; p.st = 'sit'; p.seat = { it, n: s }; p.w = 0; if (p.tire) p.sat = it; p.tire = 0; this.n.rest++; this.ev.push({ e: 'sit', p, it }); break; }
        } if (p.st !== 'walk') break;
      }
      if (p.st !== 'walk') continue; p.d += p.v * (p.heat > RULE.danger ? .72 : p.heat > RULE.tired ? .88 : 1) * dt;
      // cool people pay a coin at every third of the walk, hot people do not
      const third = Math.min(RULE.pays, Math.floor(p.d / R.len * RULE.pays)), cool = p.heat < RULE.tired; if (third > p.pay && third < RULE.pays) { p.pay = third; if (cool) { this.coins++; this.ev.push({ e: 'pay', p }); } }
      if (p.d >= R.len) { const m = cool ? 0 : p.heat < RULE.danger ? 1 : 2; p.st = 'gone'; this.done++; this.row = cool ? this.row + 1 : 0; this.best = Math.max(this.best, this.row); const bonus = cool && this.row % 5 === 0, c = (cool ? 1 : 0) + (bonus ? RULE.bonus : 0); this.coins += c; this.coolSum += 1 - p.heat / 100; this.score += [100, 60, 30][m] + (cool ? Math.min(100, this.row * 10) : 0); this.ev.push({ e: 'home', p, c, m, bonus }); }
    }
    this.people = this.people.filter(p => p.st !== 'gone'); if (!this.queue.length && !this.people.some(p => p.st !== 'down') && !this.over) { this.over = 'won'; this.score += this.hearts * 300 + this.coins * 5; this.ev.push({ e: 'end', win: true }); }
  }
  benchSun(it) { const c = this.F.open(it.x, it.y + 1.8, it.z, this.s); return c < .5 ? c : Math.min(c, this.built(it.x, it.y + 1.8, it.z)); }
  stars() { return this.over === 'won' ? Math.max(1, this.hearts) : 0; }
  /** share of the heat that was kept away, by helper, biggest first: [[name, 0-1], ...] */
  shares() { const s = Object.values(this.saved).reduce((a, b) => a + b, 0) || 1; return Object.entries(this.saved).map(([k, v]) => [k, v / s]).sort((a, b) => b[1] - a[1]); }
  /** the item of the player that helped most */
  star() { return this.items.reduce((a, b) => !a || b.help > a.help ? b : a, null); }
}

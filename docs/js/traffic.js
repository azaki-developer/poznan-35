// Cars, buses, trams and passers-by. Nothing in here changes the game, it only makes the place alive.
import * as T from '../lib/three-game.js?v=88e8826e';
import { Fleet, longVehicle, placeLong, Path, CARS } from './vehicles.js?v=5c2f1185';
import { Crowd, SCALE } from './people.js?v=5c2f1185';
import { Geo, col, rng, clamp } from './geo.js?v=5c2f1185';

const CYC = 34, GREEN = [[0, 15], [18, 31], [17, 32], [1, 14]];           // seconds of green for the four signal groups
const lit = (g, t) => { const u = ((t % CYC) + CYC) % CYC, [a, b] = GREEN[g]; return u >= a && u < b ? 2 : u >= b && u < b + 2 ? 1 : 0; };
const V0 = 17, BR = 2.2, AC = 1.6;                                         // tram: metres per second, braking, starting

export class Traffic {
  constructor(scene, W, F, light) {
    const r = this.r = rng(7); this.F = F; this.t = 3; this.scene = scene;
    const L = this.lanes = Object.fromEntries(Object.entries(W.lanes).map(([k, a]) => [k, new Path(a)])), at = (k, x, z) => L[k].near(x, z);
    this.stop = { pS: [[at('pS', -121, 76), 0]], eN: [[at('eN', -121, 76), 0], [at('eN', 60, 110), 3]], pN: [[at('pN', -97, 128), 0]], eS: [[at('eS', -97, 128), 0], [at('eS', 60, 110), 3]], wN: [[at('wN', 124, 91), 3], [at('wN', -70, 93), 1]], wS: [[at('wS', 124, 91), 3], [at('wS', -70, 93), 1]], mS1: [[at('mS1', 96, 72), 2]], mS2: [[at('mS2', 99, 72), 2]], mN1: [[at('mN1', 108, 130), 2]], mN2: [[at('mN2', 104, 130), 2]] };
    this.busStop = { pN: [at('pN', -164, -70)], wN: [at('wN', 28, 91), at('wN', -164, -70)], eN: [at('eN', 48, 110)] };
    this.fleet = new Fleet(scene, W.parked); this.cars = []; let id = 1; const K = ['hatch', 'hatch', 'suv', 'hatch', 'van', 'suv'];
    const add = (lane, s, o) => this.cars.push({ id: id++, lane, s, v: 6, wait: 0, free: 0, max: (lane[0] === 'm' ? 13.5 : 9.5) * (.9 + .2 * r()), k: K[Math.floor(r() * 6)], c: new T.Color(CARS[Math.floor(r() * CARS.length)]), off: [1.2, 3.8], len: 5, ...o });
    const N = light ? { pS: 4, pN: 4, mS1: 4, mS2: 3, mN1: 4, mN2: 3, wN: 3, wS: 1, eS: 1, eN: 3 } : { pS: 6, pN: 6, mS1: 6, mS2: 5, mN1: 6, mN2: 5, wN: 4, wS: 2, eS: 2, eN: 4 };
    for (const [k, n] of Object.entries(N)) for (let i = 0; i < n; i++) add(k, (i + .3 + .5 * r()) / n * L[k].len);
    for (const [lane, line, f] of [['pN', '164', .3], ['wN', '171', .12], ['eN', '193', .45]]) add(lane, L[lane].len * f, { bus: longVehicle(scene, 'bus', line, ''), off: [1.5, 5.5, 9.5, 13.5, 17.5], len: 20, max: 9, done: {} });
    // trams: two vehicles for each direction
    this.rail = W.tram.map(a => new Path(a)); this.tramStop = [this.rail[0].near(35, 121), this.rail[1].near(48, 87)]; this.tram = [0, 1].map(d => [0, 1].map(i => longVehicle(scene, 'tram', [['12', '15'], ['14', '16']][d][i], d ? 'SOBIESKIEGO' : '')));
    this.plan = [null, null];
    // signal posts at the real positions
    const S = this.sig = [], g = new Geo(), pole = col('#4a5157'), box = col('#22272b'); 
    // the map stores a traffic light on the middle line of the road: put the pole on the nearest pavement or island
    const free = (x, z) => ![4, 6, 8, 9, 253, 254, 255].includes(F.cls(x, z)), side = (x, z) => { for (let r = 0; r < 15; r += .5) for (let k = 0; k < 24; k++) { const c = Math.cos(k * .2618 + .13), s = Math.sin(k * .2618 + .13), X = x + c * r, Z = z + s * r; if (free(X, Z) && free(X + c * .7, Z + s * .7) && !S.some(q => Math.hypot(q[0] - X, q[2] - Z) < 1.6)) return [X, Z]; } return [x, z]; };
    for (let i = 0; i < W.sig.length; i += 3) { const x0 = W.sig[i], z0 = W.sig[i + 1], [x, z] = side(x0, z0), y = F.y(x, z); g.box(x, y, z, .24, 4.6, .24, 0, pole); g.box(x, y + 4.5, z, .78, 2.1, .78, 0, box); S.push([x, y, z, z0 < -150 ? 2 : x0 < 0 ? (x0 > -90 ? 1 : 0) : (z0 > 118.9 && x0 > 90) || (z0 < 84 && x0 < 100) ? 2 : 3]); }
    const m = new T.Mesh(g.build(), new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; scene.add(m);
    this.lamp = new T.InstancedMesh(new T.CylinderGeometry(.44, .44, .5, 10), new T.MeshBasicMaterial(), S.length * 3); const M = new T.Matrix4(); S.forEach(([x, y, z], i) => [1.7, 1.05, .4].forEach((h, j) => this.lamp.setMatrixAt(i * 3 + j, M.makeTranslation(x, y + 4.5 + h, z)))); this.lamp.setColorAt(0, new T.Color(0)); this.lamp.frustumCulled = false; scene.add(this.lamp);
    this.lampC = [['#ff3b2e', '#3a1512'], ['#ffb62e', '#3a2c12'], ['#3fe06a', '#12331c']].map(a => a.map(c => new T.Color(c)));
    // passers-by
    this.crowd = new Crowd(scene, 34); const tri = a => { const o = []; for (let i = 0; i < a.length; i += 4) o.push(a[i], a[i + 1], a[i + 2]); return o; };
    this.ways = [...W.amb.map(a => ({ p: new Path(a), a })), ...Object.keys(W.side).map(k => { const a = tri(W.side[k]); return { p: new Path(a), a, k }; })]; this.rides = W.bike.map(a => new Path(a));
    const who = ['student', 'office', 'student', 'dog', 'office', 'student', 'runner', 'kid', 'student', 'office']; this.folk = []; const n = light ? 22 : 42;
    for (let i = 0; i < n; i++) { const w = this.ways[i % this.ways.length], k = who[Math.floor(r() * who.length)]; this.folk.push({ w, k, id: 500 + i, s: r() * w.p.len, v: k === 'runner' ? 6 : 2.5 + r() * .9, d: r() < .5 ? 1 : -1, o: (r() - .5) * 1.2 }); }
    for (let i = 0; i < 4; i++) { const p = this.rides[i % this.rides.length]; this.folk.push({ w: { p }, k: 'bike', id: 600 + i, s: r() * p.len, v: 7 + r(), d: i % 2 ? 1 : -1, o: (i % 2 ? 1 : -1) * .7 }); }
    this.use(null, []);
  }
  /** a level starts: trams follow its waves (trams: [{r: walk, at, go}]), passers-by and parked cars leave its walks free */
  use(level, routes, trams = []) {
    this.level = level; this.plan = [null, null]; this.fleet.clear(routes); if (level) for (const [d, k] of [[0, 'dorm'], [1, 'tunnel']]) { const t = trams.filter(w => w.r === k).map(w => ({ at: w.at, go: w.go })); if (t.length) { t[0].at = -1e6; let l = t.at(-1).go; for (let i = 0; i < 3; i++) t.push({ at: l + 17 + 26 * i, go: l + 23 + 26 * i }); this.plan[d] = t; } }
    for (const w of this.ways) { w.off = false; if (!level) continue; let n = 0; for (let i = 0; i < w.a.length; i += 9) if (routes.some(r => { const q = r.near(w.a[i], w.a[i + 1]); return q.d < 5 && Math.abs(r.a[q.i * 4 + 2] - w.a[i + 2]) < 3; })) n++; w.off = n * 9 / w.a.length > .1; }
  }
  tramAt(d, k, t) { const S = this.tramStop[d]; if (t < k.at) { const u = k.at - t, b = V0 / BR; return S - (u < b ? .5 * BR * u * u : .5 * BR * b * b + V0 * (u - b)); } if (t < k.go) return S; const u = t - k.go, a = V0 / AC; return S + (u < a ? .5 * AC * u * u : .5 * AC * a * a + V0 * (u - a)); }
  step(dt, clock, people, eye) {
    this.t += dt; const t = this.t, L = this.lanes, D = [], P = this.pp = []; for (const p of people) if (p.kind === 0) P.push(p.x, p.z, p.y);
    // passers-by first, because the cars look at them
    this.crowd.begin(); for (const f of this.folk) { const p = f.w.p; f.s += f.v * f.d * dt; if (f.s > p.len) f.s = 0; if (f.s < 0) f.s = p.len; if (f.w.off) continue; const a = p.at(f.s), b = p.at(f.s + .8), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, x = a[0] - dz / l * f.o, z = a[2] + dx / l * f.o; if (f.k !== 'bike') P.push(x, z, a[1]); if ((x - eye.x) ** 2 + (z - eye.z) ** 2 > eye.r * eye.r) continue; this.crowd.put(f.k, f.id, x, a[1], z, Math.atan2(dx * f.d, dz * f.d), f.s * (f.k === 'bike' ? 1.1 : 2.15), .85, f.k === 'bike' ? 3 : 0, 0, clamp(Math.min(f.s, p.len - f.s) / 2.5, .02, 1)); } this.crowd.end();
    for (const c of this.cars) { const p = L[c.lane]; c.b = c.off.map(o => p.at(c.s - o)); for (const q of c.b) D.push(q[0], q[2], c.id); }
    this.fleet.begin();
    for (const c of this.cars) {
      const p = L[c.lane]; let free = 60, held = false;
      for (const [s, g] of this.stop[c.lane] || []) { const d = s - c.s; if (d > -.5 && d < 60 && lit(g, t) !== 2 && !(lit(g, t) === 1 && d < 9)) { if (d < free) { free = d; held = true; } } }
      if (c.bus) for (const s of this.busStop[c.lane] || []) { const d = s - c.s; if (c.done[s]) continue; if (d > -2 && d < 50) { if (d < free) { free = Math.max(0, d); held = true; } if (d < .9) { c.dwell = (c.dwell || 0) + dt; c.here = true; if (c.dwell > 7) { c.done[s] = 1; c.dwell = 0; c.here = false; } } } }
      if (c.ghost > 0) c.ghost -= dt; else { for (const d of [2.5, 4.5, 6.5, 9, 12, 15.5, 20]) { if (d - 2 > free) break; const q = p.at(c.s + d); let hit = false; for (let i = 0; i < D.length; i += 3) if (D[i + 2] !== c.id && (D[i] - q[0]) ** 2 + (D[i + 1] - q[2]) ** 2 < 4) { hit = true; break; } if (!hit && d < 13) for (let i = 0; i < P.length; i += 3) if ((P[i] - q[0]) ** 2 + (P[i + 1] - q[2]) ** 2 < 4.4 && Math.abs(P[i + 2] - q[1]) < 3) { hit = true; held = true; break; } if (hit) { free = Math.min(free, d - 2.6); break; } } }
      const a = p.at(c.s), b = p.at(c.s - 3), e = p.at(c.s + 9), h = Math.atan2(a[0] - b[0], a[2] - b[2]); let turn = Math.abs(Math.atan2(e[0] - a[0], e[2] - a[2]) - h); if (turn > Math.PI) turn = 2 * Math.PI - turn;
      const want = Math.min(turn > .3 ? 5.5 : c.max, Math.sqrt(6 * Math.max(0, free))); c.v = clamp(want, c.v - 9 * dt, c.v + 2.8 * dt); c.s += c.v * dt; c.wait = c.v < .15 && !held ? c.wait + dt : 0; if (c.wait > 6) { c.ghost = 2.5; c.wait = 0; }
      if (c.s > p.len + c.len) { let clear = true; for (const o of this.cars) if (o !== c && L[o.lane].at(o.s)[0] && Math.hypot(L[o.lane].at(o.s)[0] - p.a[0], L[o.lane].at(o.s)[2] - p.a[1]) < 26) { clear = false; break; } if (clear) { c.s = 0; c.v = 7; if (c.done) c.done = {}; } }
      if (c.bus) { placeLong(c.bus, p, c.s); continue; } const m = p.at(c.s - 2.4), n = p.at(c.s - 4); this.fleet.put(c.k, c.c, m[0], m[1], m[2], Math.atan2(a[0] - n[0], a[2] - n[2]), Math.atan2(a[1] - n[1], 4));
    }
    this.fleet.end();
    let near = 0; for (const d of [0, 1]) { const lv = this.plan[d], tt = lv ? clock : t; [0, 1].forEach(i => { const v = this.tram[d][i]; let s = -1e3; if (lv) { for (let j = i; j < lv.length; j += 2) { const q = this.tramAt(d, lv[j], tt); if (q > -40 && q < this.rail[d].len + 40) { s = q; break; } } } else { const n = Math.floor((tt + 40) / 56) + i * .5; for (const k of [n - 1, n, n + 1]) { const at = k * 56 + d * 14, q = this.tramAt(d, { at, go: at + 6 }, tt); if (q > -40 && q < this.rail[d].len + 40) { s = q; break; } } } const on = s > -39; v.secs.forEach(q => q.g.visible = on); v.joints.forEach(j => j.visible = on); if (on) placeLong(v, this.rail[d], s); }); }
    if (((t * 4) | 0) !== this.lt) { this.lt = (t * 4) | 0; this.sig.forEach(([, , , g], i) => { const l = lit(g, t); [0, 1, 2].forEach(j => this.lamp.setColorAt(i * 3 + j, this.lampC[j][l === j ? 0 : 1])); }); this.lamp.instanceColor.needsUpdate = true; }
  }
  /** is a bus standing at the stop next to this point? */
  busAt(x, z) { for (const c of this.cars) if (c.bus && c.here) { const p = this.lanes[c.lane].at(c.s - 6); if (Math.hypot(p[0] - x, p[2] - z) < 24) return true; } return false; }
}

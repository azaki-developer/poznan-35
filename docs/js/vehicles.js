// Cars, city buses and trams in the green and yellow of the Poznań fleet.
import * as T from '../lib/three-game.js?v=88e8826e';
import { Geo, col, mul, paint, texture, clamp } from './geo.js?v=5c2f1185';

const DARK = col('#26313a'), TYRE = col('#1f2022'), RIM = col('#c3c7c9'), CHROME = col('#dfe2e2');
/** loft between cross-sections along z; every section is [z, halfWidth, yBottom, yTop, halfWidthTop] */
function loft(g, S, k, e) { for (let i = 1; i < S.length; i++) { const [za, wa, ba, ta, va] = S[i - 1], [zb, wb, bb, tb, vb] = S[i]; g.quad([wa, ba, za], [wb, bb, zb], [vb, tb, zb], [va, ta, za], k, 0, e); g.quad([-wb, bb, zb], [-wa, ba, za], [-va, ta, za], [-vb, tb, zb], k, 0, e); g.quad([va, ta, za], [vb, tb, zb], [-vb, tb, zb], [-va, ta, za], k, 0, e); } }
function capZ(g, [z, w, b, t, v], k, e, back) { back ? g.quad([w, b, z], [v, t, z], [-v, t, z], [-w, b, z], k, 0, e) : g.quad([-w, b, z], [-v, t, z], [v, t, z], [w, b, z], k, 0, e); }
function wheel(g, x, z, r, w = .22) { const n = 12, s = Math.sign(x); for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, p = (t, q, X) => [X, r + Math.sin(t) * q, z + Math.cos(t) * q], o = x + s * w / 2, i = x - s * w / 2; const A = p(a, r, i), B = p(b, r, i), C = p(b, r, o), D = p(a, r, o); s > 0 ? g.quad(B, A, D, C, TYRE) : g.quad(A, B, C, D, TYRE); s > 0 ? g.tri([o, r, z], p(b, r, o), p(a, r, o), TYRE) : g.tri([o, r, z], p(a, r, o), p(b, r, o), TYRE); const h = o + s * .012; s > 0 ? g.tri([h, r, z], p(b, r * .6, h), p(a, r * .6, h), RIM) : g.tri([h, r, z], p(a, r * .6, h), p(b, r * .6, h), RIM); } }
const flip = g => { for (let i = 0; i < g.i.length; i += 3) { const t = g.i[i + 1]; g.i[i + 1] = g.i[i + 2]; g.i[i + 2] = t; } for (let i = 0; i < g.n.length; i++) g.n[i] *= -1; return g; };
/** e = 1 marks painted metal, which takes the colour of each car */
function car(kind) {
  const g = new Geo(true), W = [1, 1, 1], L = kind === 'van' ? 5.2 : kind === 'suv' ? 4.6 : 4.2, h = L / 2, w = kind === 'van' ? .98 : .9, y0 = .28, belt = kind === 'van' ? 1.05 : kind === 'suv' ? 1.02 : .9, top = kind === 'van' ? 2.15 : kind === 'suv' ? 1.72 : 1.47;
  loft(g, [[-h, w * .84, y0 + .12, belt - .16, w * .8], [-h + .16, w * .96, y0, belt - .04, w * .9], [-h + .7, w, y0, belt, w * .94], [h - 1, w, y0, belt - .02, w * .94], [h - .3, w * .96, y0, belt - .14, w * .88], [h, w * .8, y0 + .1, belt - .32, w * .72]], W, 1);
  capZ(g, [-h, w * .84, y0 + .12, belt - .16, w * .8], W, 1, true); capZ(g, [h, w * .8, y0 + .1, belt - .32, w * .72], W, 1, false);
  const back = -h + (kind === 'hatch' ? .28 : .14), rt = kind === 'van' ? .12 : kind === 'suv' ? .3 : .52, fr = h - (kind === 'van' ? .75 : 1.12), rf = fr - (kind === 'van' ? .55 : .82), c = [[back, w * .92, belt - .03, belt, w * .92], [back + rt, w * .9, belt - .03, top - .02, w * .72], [rf, w * .9, belt - .03, top, w * .72], [fr, w * .92, belt - .05, belt - .03, w * .9]];
  // cabin: dark glass with painted roof and pillars
  for (let i = 1; i < 4; i++) { const [za, wa, ba, ta, va] = c[i - 1], [zb, wb, bb, tb, vb] = c[i], isTop = i === 2; g.quad([wa, ba, za], [wb, bb, zb], [vb, tb, zb], [va, ta, za], DARK); g.quad([-wb, bb, zb], [-wa, ba, za], [-va, ta, za], [-vb, tb, zb], DARK); g.quad([va, ta, za], [vb, tb, zb], [-vb, tb, zb], [-va, ta, za], isTop ? W : DARK, 0, isTop ? 1 : 0); }
  const pil = (z, d) => { for (const s of [-1, 1]) { const a = [s * w * .925, belt - .02, z], b = [s * w * .925, belt - .02, z + d], q = [s * w * .735, top, z + d - .04], r = [s * w * .735, top, z - .04]; s > 0 ? g.quad(a, b, q, r, W, 0, 1) : g.quad(b, a, r, q, W, 0, 1); } }; pil((rf + back + rt) / 2 - .06, .1); if (kind !== 'hatch') pil(back + rt + .02, .12); if (kind === 'van') { for (const s of [-1, 1]) { const z0 = back + rt, z1 = rf - 1.1, a = [s * w * .93, belt - .02, z0], b = [s * w * .93, belt - .02, z1], q = [s * w * .74, top + .005, z1], r = [s * w * .74, top + .005, z0]; s > 0 ? g.quad(a, b, q, r, W, 0, 1) : g.quad(b, a, r, q, W, 0, 1); } }
  const F = flip(g); for (const x of [-w + .02, w - .02]) for (const z of [-h + .82, h - .8]) wheel(F, x, z, .33); const z = h - .02, lt = col('#fff6d8'), rd = col('#c5282a');
  for (const s of [-1, 1]) { F.box(s * w * .62, belt - .42, z - .09, .34, .15, .16, 0, lt); F.box(s * w * .68, belt - .36, -h + .06, .3, .16, .12, 0, rd); F.box(s * (w + .07), belt + .02, fr - .3, .16, .13, .1, 0, DARK); } F.box(0, .42, h - .02, .5, .13, .06, 0, col('#f4f4f0')); F.box(0, .5, -h, .5, .13, .06, 0, col('#f4f4f0'));
  return F.build('paint');
}
export const CARS = ['#f2f2ee', '#c9ccce', '#4a4f55', '#23262a', '#a8312e', '#2d5d8c', '#d8b04a', '#6c8f7a', '#e8e4d8', '#7a8790', '#b85a32', '#dfe5e8'];
export const CS = 1.22;
function carMaterial() { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float paint;varying float vPt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt=paint;').replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=mix(color.rgb,instanceColor.rgb,paint);\n#endif'); }; return m; }
export class Fleet {
  constructor(scene, parked) {
    this.k = {}; this.still = []; const mat = carMaterial(), D = new T.Object3D(); this.D = D; this.kinds = ['hatch', 'suv', 'van'];
    const geo = { hatch: car('hatch'), suv: car('suv'), van: car('van') };
    for (const k of this.kinds) { const m = new T.InstancedMesh(geo[k], mat, 40); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color(1, 1, 1)); scene.add(m); this.k[k] = { m, n: 0 }; }
    const by = { hatch: [], suv: [], van: [] }; for (let i = 0; i < parked.length; i += 4) { const s = Math.abs(Math.round(parked[i] * 31 + parked[i + 1] * 17)); by[s % 9 === 0 ? 'van' : s % 3 ? 'hatch' : 'suv'].push([...parked.slice(i, i + 4), s]); }
    for (const k in by) { const m = new T.InstancedMesh(geo[k], mat, by[k].length); by[k].forEach(([x, z, y, r, s], i) => { D.position.set(x, y + .02, z); D.rotation.set(0, Math.PI / 2 - r * Math.PI / 180 + (s % 2 ? Math.PI : 0), 0); D.scale.setScalar(1.08); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, new T.Color(CARS[s % CARS.length])); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); m.userData = { by: by[k], at: m.instanceMatrix.array.slice() }; this.still.push(m); }
  }
  /** parked cars that stand on a walk of this level disappear */
  clear(routes) { for (const m of this.still) { const { by, at } = m.userData, A = m.instanceMatrix.array; A.set(at); by.forEach(([x, z, y], i) => { if (routes.some(r => { const q = r.near(x, z); return q.d < 3.3 && Math.abs(r.a[q.i * 4 + 2] - y) < 3; })) A.fill(0, i * 16, i * 16 + 15); }); m.instanceMatrix.needsUpdate = true; } }
  begin() { for (const k in this.k) this.k[k].n = 0; }
  put(k, color, x, y, z, dir, pitch) { const e = this.k[k]; if (e.n >= 40) return; const D = this.D; D.position.set(x, y + .02, z); D.rotation.set(-pitch, dir, 0, 'YXZ'); D.scale.setScalar(CS); D.updateMatrix(); e.m.setMatrixAt(e.n, D.matrix); e.m.setColorAt(e.n++, color); }
  end() { for (const k in this.k) { const e = this.k[k]; e.m.count = e.n; if (e.n) { e.m.instanceMatrix.needsUpdate = true; e.m.instanceColor.needsUpdate = true; } } }
}
// ---- buses and trams: boxy bodies with window bands, built once per section and cloned
const GREEN = col('#2f9e41'), DGREEN = col('#1f7a35'), YEL = col('#f3c21b'), BLACK = col('#1d2126'), GLASS = col('#3b4c57'), LIGHTG = col('#6d8794'), ROOF = col('#c9cfca');
function led(t, w = 128, h = 48, k = '#ffb21e') { return texture(paint(w, h, c => { c.fillStyle = '#14161a'; c.fillRect(0, 0, w, h); c.fillStyle = k; c.font = `700 ${h * .82}px "Barlow Semi Condensed",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * .54, w - 10); }), false); }
/** section from z0 to z1 (front = +z). nose: sloped front or back */
function section(o) {
  const g = new Geo(), w = o.w / 2, y0 = o.y, H = o.h, z0 = -o.l / 2, z1 = o.l / 2, B = o.base, wl = y0 + H * .36, wh = y0 + H * .84, f = o.front || 0, b = o.back || 0;
  const ring = (z, k) => [[w, y0, z], [w, wl, z], [w, wh, z], [w * .97, y0 + H * .95, z], [w * .84, y0 + H, z], [-w * .84, y0 + H, z], [-w * .97, y0 + H * .95, z], [-w, wh, z], [-w, wl, z], [-w, y0, z]].map(p => [p[0], p[1], p[2] - (k ? k * Math.max(0, (p[1] - wl) / H) : 0)]), cols = [B, GLASS, o.band || B, o.band || B, ROOF, o.band || B, o.band || B, GLASS, B];
  const Z = [z0, z1], R0 = ring(z0, b ? -b : 0), R1 = ring(z1, f ? f : 0); for (let i = 0; i < 9; i++) g.quad(R1[i], R0[i], R0[i + 1], R1[i + 1], cols[i]);
  // window posts, doors, stripe
  const n = Math.max(2, Math.round(o.l / 1.55)); for (const s of [-1, 1]) { const X = s * (w + .012); for (let i = 0; i <= n; i++) { const z = z0 + .25 + (o.l - .5) * i / n; if ((f && i === n) || (b && i === 0)) continue; const a = [X, wl, z - .07], q = [X, wl, z + .07], t = [X, wh, z + .07], u = [X, wh, z - .07]; s > 0 ? g.quad(q, a, u, t, BLACK) : g.quad(a, q, t, u, BLACK); }
    const st = (y1, y2, k) => { const a = [X, y1, z0 + .05], q = [X, y1, z1 - .05], t = [X, y2, z1 - .05], u = [X, y2, z0 + .05]; s > 0 ? g.quad(q, a, u, t, k) : g.quad(a, q, t, u, k); }; st(wh, wh + H * .055, YEL); st(y0, y0 + H * .07, DGREEN);
    for (const d of o.doors || []) if (s < 0 === !o.left || o.both) { const x2 = s * (w + .02), dz = d, a = [x2, y0 + .06, dz - .68], q = [x2, y0 + .06, dz + .68], t = [x2, wh + .02, dz + .68], u = [x2, wh + .02, dz - .68]; s > 0 ? g.quad(q, a, u, t, BLACK) : g.quad(a, q, t, u, BLACK); for (const e of [-.33, .33]) { const x3 = s * (w + .03), A = [x3, y0 + .22, dz + e - .27], C = [x3, y0 + .22, dz + e + .27], D = [x3, wh - .1, dz + e + .27], E = [x3, wh - .1, dz + e - .27]; s > 0 ? g.quad(C, A, E, D, LIGHTG) : g.quad(A, C, D, E, LIGHTG); } } }
  const end = (z, R, s, k) => { const q = (i, j, m, n2, c) => s > 0 ? g.quad(R[j], R[i], R[n2], R[m], c) : g.quad(R[i], R[j], R[m], R[n2], c); q(0, 9, 8, 1, k ? B : BLACK); q(1, 8, 7, 2, k ? DARK : BLACK); q(2, 7, 6, 3, BLACK); q(3, 6, 5, 4, k ? BLACK : BLACK); };
  end(z1, R1, 1, f); end(z0, R0, -1, b);
  if (f) { const lt = col('#fffbe6'); for (const s of [-1, 1]) g.box(s * w * .72, y0 + H * .2, z1 + .01, .3, .16, .06, 0, lt); g.box(0, y0 + H * .1, z1 + .02, w * 1.1, .24, .06, 0, BLACK); for (const s of [-1, 1]) g.box(s * (w + .22), y0 + H * .58, z1 - .25 - f * .25, .16, .5, .12, 0, BLACK, 0, false); }
  if (b) for (const s of [-1, 1]) g.box(s * w * .74, y0 + H * .22, z0 - .01, .22, .22, .06, 0, col('#c5282a'));
  if (o.roof) for (const [z, l, h] of o.roof) g.box(0, y0 + H, z, w * 1.3, h, l, 0, col('#aeb5b2')); if (o.wheels) for (const z of o.wheels) for (const s of [-1, 1]) wheel(g, s * (w - .1), z, .48, .28); if (o.skirt) for (const z of o.skirt) g.box(0, y0 - .55, z, w * 1.7, .7, 2, 0, BLACK);
  if (o.panto) { const z = o.panto; g.box(0, y0 + H + .1, z, 1.2, .16, 1.6, 0, BLACK); const bar = (a, b2) => { const L = Math.hypot(b2[1] - a[1], b2[2] - a[2]); for (const x of [-.4, .4]) g.quad([x - .04, a[1], a[2]], [x + .04, a[1], a[2]], [x * .6 + .04, b2[1], b2[2]], [x * .6 - .04, b2[1], b2[2]], BLACK).quad([x + .04, a[1], a[2]], [x - .04, a[1], a[2]], [x * .6 - .04, b2[1], b2[2]], [x * .6 + .04, b2[1], b2[2]], BLACK); }; bar([0, y0 + H + .2, z - .5], [0, y0 + H + .8, z + .7]); bar([0, y0 + H + .8, z + .7], [0, y0 + H + 1.2, z - .4]); g.box(0, y0 + H + 1.2, z - .4, 1.7, .09, .26, 0, BLACK, 0, false); }
  return g.build();
}
const LAM = new T.MeshLambertMaterial({ vertexColors: true });
const sign = (t, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: led(t) })); return m; };
let P = {};
/** kind bus | tram; returns sections with their distance behind the nose */
export function longVehicle(scene, kind, line, dest) {
  const S = 1.16, secs = []; const add = (o, at, extra) => { const k = kind + JSON.stringify(o), g = P[k] ??= section(o), G = new T.Group(), m = new T.Mesh(g, LAM); m.castShadow = m.receiveShadow = true; G.add(m); G.scale.setScalar(S); extra?.(G, o); scene.add(G); secs.push({ g: G, at: at * S, l: o.l * S }); };
  if (kind === 'bus') {
    const w = 2.5, y = .34, h = 2.75, side = (G, o) => { for (const s of [-1, 1]) { const q = sign(line, .95, .36); q.position.set(s * (w / 2 + .04), y + h * .78, o.l / 2 - 1.7); q.rotation.y = s * Math.PI / 2; G.add(q); } const f = sign(line + ' ' + dest, 2, .4); f.position.set(0, y + h * .885, o.l / 2 - .13); G.add(f); };
    add({ w, y, h, l: 10.4, base: GREEN, front: .22, doors: [3.9, -.6], wheels: [2.4, -3.6], roof: [[1, 3, .3]], band: GREEN }, 5.2, side); add({ w, y, h, l: 6.6, base: GREEN, back: .1, doors: [-.4], wheels: [.9], roof: [[-1.2, 2.2, .3]], band: GREEN }, 14.1);
    joint(scene, secs, w * .92, y + .1, h * .96, S);
  } else {
    const w = 2.4, y = .62, h = 2.85, num = (G, o) => { const f = sign(line + ' ' + dest, 1.9, .42); f.position.set(0, y + h * .885, o.l / 2 - .24); G.add(f); const b = new T.Mesh(new T.CircleGeometry(.52, 20), new T.MeshBasicMaterial({ map: led(line, 64, 64), side: T.DoubleSide })); b.position.set(0, y + h + .5, o.l / 2 - 1.2); G.add(b); for (const s of [-1, 1]) { const q = sign(line, .9, .34); q.position.set(s * (w / 2 + .04), y + h * .78, o.l / 2 - 2.3); q.rotation.y = s * Math.PI / 2; G.add(q); } };
    add({ w, y, h, l: 9.6, base: GREEN, front: .55, doors: [1.6, -2.6], skirt: [0], roof: [[-1, 4, .35]], band: GREEN }, 4.8, num); add({ w, y, h, l: 9.4, base: GREEN, doors: [2.2, -2.2], skirt: [0], roof: [[2.6, 2.4, .35]], panto: -1.4, band: GREEN }, 14.9); add({ w, y, h, l: 9.6, base: GREEN, back: .55, doors: [2.6, -1.6], skirt: [0], roof: [[1, 4, .35]], band: GREEN }, 25);
    joint(scene, secs, w * .9, y + .05, h * .94, S);
  }
  return { secs, len: (kind === 'bus' ? 17.4 : 29.8) * S, joints: secs.joints, kind, line };
}
/** black bellows between the sections */
function joint(scene, secs, w, y, h, S) { const g = P.j ??= (() => { const q = new Geo(); q.box(0, 0, 0, 1, 1, 1, 0, BLACK, 0, false); return q.build(); })(); secs.joints = []; for (let i = 1; i < secs.length; i++) { const m = new T.Mesh(g, LAM); m.scale.set(w * S, h * S, 1.5 * S); m.castShadow = true; m.userData.y = y * S; scene.add(m); secs.joints.push(m); } }
/** place a long vehicle so that its nose is at distance s on the path */
export function placeLong(v, path, s) {
  const pos = d => path.at(d), prev = []; v.secs.forEach((q, i) => { const a = pos(s - q.at + q.l * .36), b = pos(s - q.at - q.l * .36), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], L = Math.hypot(dx, dz) || 1; q.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); q.g.rotation.set(-Math.atan2(dy, L), Math.atan2(dx, dz), 0, 'YXZ'); });
  v.secs.joints.forEach((m, i) => { const d = s - (v.secs[i].at + v.secs[i].l / 2 + v.secs[i + 1].at - v.secs[i + 1].l / 2) / 2, a = pos(d + .6), b = pos(d - .6); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + m.userData.y, (a[2] + b[2]) / 2); m.rotation.set(0, Math.atan2(a[0] - b[0], a[2] - b[2]), 0); });
}
/** arc-length lookup on x,z,y triples */
export class Path {
  constructor(a) { this.a = a; const n = a.length / 3; this.s = new Float32Array(n); for (let i = 1; i < n; i++) this.s[i] = this.s[i - 1] + Math.hypot(a[i * 3] - a[i * 3 - 3], a[i * 3 + 1] - a[i * 3 - 2]); this.len = this.s[n - 1]; this.n = n; }
  at(d) { const { a, s, n } = this; if (d <= 0) { const l = s[1] || 1, t = d / l; return [a[0] + (a[3] - a[0]) * t, a[2], a[1] + (a[4] - a[1]) * t]; } if (d >= this.len) { const i = (n - 2) * 3, l = s[n - 1] - s[n - 2] || 1, t = (d - s[n - 2]) / l; return [a[i] + (a[i + 3] - a[i]) * t, a[i + 5], a[i + 1] + (a[i + 4] - a[i + 1]) * t]; } let lo = Math.min(n - 2, Math.floor(d / this.len * (n - 1))); while (s[lo] > d) lo--; while (s[lo + 1] < d) lo++; const t = (d - s[lo]) / (s[lo + 1] - s[lo] || 1), i = lo * 3; return [a[i] + (a[i + 3] - a[i]) * t, a[i + 2] + (a[i + 5] - a[i + 2]) * t, a[i + 1] + (a[i + 4] - a[i + 1]) * t]; }
  /** distance along the path closest to a point */
  near(x, z) { let b = 1e9, r = 0; for (let i = 0; i < this.n; i++) { const d = (this.a[i * 3] - x) ** 2 + (this.a[i * 3 + 1] - z) ** 2; if (d < b) { b = d; r = this.s[i]; } } return r; }
}

// Everything the player can put into the city: models, instances, and the pictures for the cards.
import * as T from '../lib/three-game.js?v=88e8826e';
import { benchGeo } from './ground.js?v=a69e586d';
import { treeShape, treeMaterial } from './trees.js?v=a69e586d';
import { Geo, col, mul } from './geo.js?v=a69e586d';

const D = new T.Object3D(), WHITE = new T.Color(1, 1, 1), RED = new T.Color('#ff5a48'), FRESH = ['#c9ee6a', '#b6e65e', '#d8f27c'].map(c => new T.Color(c).multiplyScalar(1.5));
/** body of revolution from [radius, height] pairs */
function lathe(g, pts, n, k, x = 0, z = 0) { for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l, c = Array.isArray(k[0]) ? k[(i - 1) % k.length] : k; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, s = g.count; for (const [t, r, y] of [[a, r0, y0], [b, r0, y0], [b, r1, y1], [a, r1, y1]]) g.v(x + Math.cos(t) * r, y, z + Math.sin(t) * r, Math.cos(t) * nr, ny, Math.sin(t) * nr, c); g.i.push(s, s + 2, s + 1, s, s + 3, s + 2); } } }
/** round bar between two points */
function bar(g, a, b, r, k, n = 6) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.normalize(); const u = new T.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u); for (let j = 0; j < n; j++) { const s = g.count; for (const [q, e] of [[j, 0], [j + 1, 0], [j + 1, L], [j, L]]) { const t = q / n * 6.2832, x = u.x * Math.cos(t) + w.x * Math.sin(t), y = u.y * Math.cos(t) + w.y * Math.sin(t), z = u.z * Math.cos(t) + w.z * Math.sin(t); g.v(a[0] + d.x * e + x * r, a[1] + d.y * e + y * r, a[2] + d.z * e + z * r, x, y, z, k); } g.i.push(s, s + 1, s + 2, s, s + 2, s + 3); } }
function stakesGeo(flowers) {
  const g = new Geo(), F = ['#ffd23f', '#ff7fa8', '#ffffff', '#ff9a3c'].map(col); if (!flowers) for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; g.box(Math.cos(a) * .85, -.1, Math.sin(a) * .85, .16, 2.5, .16, 0, col('#c79a5e')); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, R = flowers ? 1.75 : 1.25; g.tri([0, .16, 0], [Math.cos(b) * R, .06, Math.sin(b) * R], [Math.cos(a) * R, .06, Math.sin(a) * R], col(flowers ? '#5b8f3a' : '#7a5a3e')); }
  if (flowers) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .55 + 1.1 * Math.sqrt((i + .5) / 26), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .3 + .16 * (i % 3), s = .15 + .03 * (i % 4), k = F[i % 4]; g.box(x, h, z, s * 2, s * 1.2, s * 2, a, k, 0, true); g.box(x, .08, z, .07, h, .07, a, col('#6fa544')); } return g.build();
}
function fountainGeo() {
  const g = new Geo(), steel = col('#d3dde2'), dark = col('#8fa1ab'), blue = col('#2f86e0'), water = col('#a9e2ff'), s = 2; g.tube(0, 0, 0, 1.25, 1.2, .14, 18, col('#b9b3a6')); lathe(g, [[.42, .14], [.36, .3], [.3, 1.55], [.34, 1.72]], 14, blue); lathe(g, [[.34, 1.7], [.78, 1.98], [.84, 2.16], [.76, 2.16], [.62, 2.04]], 18, [steel, steel, dark, steel]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; g.tri([0, 2.08, 0], [Math.cos(b) * .68, 2.08, Math.sin(b) * .68], [Math.cos(a) * .68, 2.08, Math.sin(a) * .68], water); }
  const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([-.46 + .82 * t, 2.12 + 2.1 * t * (1 - t) + .08 * (1 - t), 0]); } bar(g, [-.5, 2.05, 0], [-.5, 2.24, 0], .07, dark); for (let i = 1; i < P.length; i++) bar(g, P[i - 1], P[i], .055, water, 5);
  // a sign, so that you find it from far away
  const z = -.95; bar(g, [0, 0, z], [0, 4.7, z], .07, steel); for (const f of [1, -1]) { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, q = (t, r, e) => [Math.cos(t) * r, 5.1 + Math.sin(t) * r, z + f * (.06 + e)]; f > 0 ? g.tri([0, 5.1, z + .06], q(a, .72, 0), q(b, .72, 0), blue) : g.tri([0, 5.1, z - .06], q(b, .72, 0), q(a, .72, 0), blue); }
    const drop = t => { const a = t * 6.2832, r = .3 * (1 - .0 * a), y = Math.cos(a), k = y > 0 ? 1 - .72 * y : 1; return [Math.sin(a) * r * k, 5.02 + y * (y > 0 ? .5 : .3), z + f * .09]; }; for (let i = 0; i < 18; i++) { const a = drop(i / 18), b = drop((i + 1) / 18); f > 0 ? g.tri([0, 5, z + .09], b, a, col('#ffffff')) : g.tri([0, 5, z - .09], a, b, col('#ffffff')); } }
  return g.build();
}
function sailGeo() {
  const g = new Geo(), W = 4.5, L = 7, H = 5.6, pole = col('#f4f1ea'), A = col('#ffb43d'), B = col('#fff3d6'), hem = col('#e8862a'), n = 14, m = 8, y = (u, v) => H + .55 - .9 * (1 - u * u) * .5 - .75 * (1 - v * v) * .55 + .35 * u * v, p = (i, j) => { const v = i / n * 2 - 1, u = j / m * 2 - 1, pin = 1 - .1 * (1 - v * v), pv = 1 - .06 * (1 - u * u); return [u * W * pin, y(u, v), v * L * pv]; };
  for (const [x, z] of [[-W, -L], [W, -L], [W, L], [-W, L]]) { const u = x / W, v = z / L; bar(g, [x * 1.1, 0, z * 1.05], [x * 1.02, y(u, v) + .35, z * 1.015], .11, pole, 7); g.tube(x * 1.1, 0, z * 1.05, .34, .3, .22, 10, col('#8d999f')); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = p(i, j), b = p(i, j + 1), c = p(i + 1, j + 1), d = p(i + 1, j), k = i === 0 || i === n - 1 ? hem : (i >> 1) % 2 ? A : B; g.quad(d, c, b, a, k); g.quad(a.map((v, q) => v - (q === 1) * .05), b.map((v, q) => v - (q === 1) * .05), c.map((v, q) => v - (q === 1) * .05), d.map((v, q) => v - (q === 1) * .05), mul(k, .8)); }
  return g.build();
}
function mistGeo() {
  const g = new Geo(), k = col('#2aa6c9'), w = col('#eef6f8'), R = 2.35, H = 3.1; for (const s of [-1, 1]) { g.box(s * R, 0, 0, 1, .2, 1, 0, col('#8d999f')); bar(g, [s * R, 0, 0], [s * R, H, 0], .17, k, 9); g.box(s * R, .2, 0, .5, .8, .5, 0, w); }
  let a = null; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI, b = [Math.cos(t) * R, H + Math.sin(t) * 1.55, 0]; if (a) bar(g, a, b, .17, i % 2 ? k : w, 9); if (i > 1 && i < 13 && i % 2 === 0) { const q = [b[0] * .93, b[1] - .3, 0]; bar(g, b, q, .09, col('#50616b'), 6); } a = b; }
  return g.build();
}
function brollyGeo() { const g = new Geo(), n = 10; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, k = j % 2 ? [1, 1, 1] : [.62, .62, .62], P = (t, q) => [Math.cos(t) * [0, .42, .7, .86][q], [2.62, 2.53, 2.3, 2.02][q], Math.sin(t) * [0, .42, .7, .86][q]]; for (let q = 0; q < 3; q++) { const A = P(a, q), B = P(b, q), C = P(b, q + 1), E = P(a, q + 1); q ? g.quad(B, A, E, C, k) : g.tri(B, E, C, k); q ? g.quad(A, B, C, E, mul(k, .7)) : g.tri(A, C, E, mul(k, .7)); } } bar(g, [0, .95, 0], [0, 2.72, 0], .02, [.35, .35, .37], 5); return g.build(); }
function iceGeo() { const g = new Geo(); lathe(g, [[.02, 0], [.95, 2.6]], 16, [col('#e0a458'), col('#e0a458')]); for (let i = 0; i < 5; i++) lathe(g, [[.2 + i * .17, .46 + i * .46], [.235 + i * .17, .54 + i * .46]], 16, col('#c07f35')); for (const [x, y, z, r, k] of [[-.46, 2.9, .1, .72, '#ff9fb8'], [.5, 2.95, .1, .7, '#fff1cf'], [.03, 3.75, 0, .7, '#8fd3a5']]) { const b = new T.IcosahedronGeometry(r, 4), P = b.attributes.position, c = col(k); for (let q = 0; q < P.count; q += 3) { const s = g.count; for (let e = 0; e < 3; e++) g.v(x + P.getX(q + e), y + P.getY(q + e), z + P.getZ(q + e), P.getX(q + e) / r, P.getY(q + e) / r, P.getZ(q + e) / r, c); g.i.push(s, s + 1, s + 2); } } return g.build(); }
function goldGeo() { const g = new Geo(), a = col('#f7c52a'), b = col('#d89a12'), c = col('#ffe38a'); for (const [x, z, n] of [[-1.5, .2, 4], [.55, -.7, 7], [1.5, 1.1, 3]]) for (let i = 0; i < n; i++) { const o = Math.sin(i * 2.1 + x) * .1, y = i * .34; lathe(g, [[1, y], [1.06, y + .05], [1.06, y + .25], [1, y + .3], [.78, y + .3], [.76, y + .25], [0, y + .25]], 24, [b, b, b, c, b, a], x + o, z); } return g.build(); }

/** instances of everything that stands in the city, redrawn every frame because things move, bounce and follow the finger */
export class Things {
  constructor(scene, light) {
    const lam = new T.MeshLambertMaterial({ vertexColors: true }), two = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), I = (g, m, n, cast = true) => { const o = new T.InstancedMesh(g, m, n); o.count = 0; o.castShadow = cast; o.receiveShadow = m !== this.tm; o.frustumCulled = false; o.setColorAt(0, WHITE); scene.add(o); return o; };
    this.tm = treeMaterial(); const b = new Geo(); benchGeo(b, 0, 0, 0, 0, 1.9); this.m = { tree: I(treeShape(0, light ? 34 : 48), this.tm, 90), stake: I(stakesGeo(false), two, 90), bed: I(stakesGeo(true), two, 90), bench: I(b.build(), lam, 40), fountain: I(fountainGeo(), lam, 12), sail: I(sailGeo(), two, 12), mist: I(mistGeo(), lam, 12), brolly: I(brollyGeo(), two, 60) }; this.n = {};
  }
  begin() { for (const k in this.m) this.n[k] = 0; }
  one(k, x, y, z, dir, sx, sy, c) { const m = this.m[k], i = this.n[k]; if (i >= m.instanceMatrix.count) return; D.position.set(x, y, z); D.rotation.set(0, dir, 0); D.scale.set(sx, sy, sx); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c || WHITE); this.n[k] = i + 1; }
  /** age: seconds since it was put there (it bounces), bad: cannot stand here, zoom: benches, fountains and mist are drawn bigger when the camera is far away, like the people */
  put(it, age = 9, bad = false, zoom = 1) {
    const k = age < 1.2 ? 1 + .26 * Math.exp(-age * 4.5) * Math.sin(age * 17) : 1, c = bad ? RED : WHITE;
    if (it.r) { this.one('tree', it.x, it.y - .05, it.z, (it.id || 0) * 1.7, it.r * 1.08 * k, it.h * (2 - k), bad ? RED : FRESH[(it.id || 0) % 3]); this.one(it.av ? 'bed' : 'stake', it.x, it.y, it.z, 0, it.t === 'big' ? 1.25 : 1, 1); }
    else { const z = it.t === 'sail' ? 1 : zoom; this.one(it.t, it.x, it.y, it.z, it.dir || 0, k * z, (2 - k) * z, c); }
  }
  brolly(x, y, z, dir, s, c) { this.one('brolly', x + Math.cos(dir) * .32 * s, y, z - Math.sin(dir) * .32 * s, dir, 1.95 * s, 1.95 * s, c); }
  end() { for (const k in this.m) { const m = this.m[k]; m.count = this.n[k]; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }
  to(scene) { for (const k in this.m) scene.add(this.m[k]); }
}
export const extra = { ice: iceGeo, gold: goldGeo };
export const BROLLY = ['#e2475a', '#2f86e0', '#f6c51c', '#2c9a40', '#8a5ad6', '#ff8a2b', '#f7f3ea'].map(c => new T.Color(c));

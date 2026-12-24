// Small helper that collects triangles and turns them into one mesh.
import * as T from '../lib/three-game.js?v=88e8826e';
const cache = new Map();
export const col = h => { let c = cache.get(h); if (!c) { const k = new T.Color(h); cache.set(h, c = [k.r, k.g, k.b]); } return c; };
export const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** repeatable random numbers */
export const rng = s => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Geo {
  constructor(extra) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.x = extra ? [] : null; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, c, u = 0, v = 0, e = 0) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); this.u.push(u, v); if (this.x) this.x.push(e); return this.count - 1; }
  /** a,b,c,d go counter-clockwise when you look at the front */
  quad(a, b, c, d, k, uv, e = 0, k2) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const s = this.count, t = uv || [0, 0, 1, 0, 1, 1, 0, 1], q = k2 || k;
    this.v(...a, nx, ny, nz, k, t[0], t[1], e); this.v(...b, nx, ny, nz, k, t[2], t[3], e); this.v(...c, nx, ny, nz, q, t[4], t[5], e); this.v(...d, nx, ny, nz, q, t[6], t[7], e);
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); return this;
  }
  tri(a, b, c, k, e = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const s = this.count; for (const q of [a, b, c]) this.v(...q, nx, ny, nz, k, 0, 0, e); this.i.push(s, s + 1, s + 2); return this;
  }
  /** box that stands on y0; rot turns it around the vertical axis (radians, x axis towards z) */
  box(cx, y0, cz, sx, sy, sz, rot, k, e = 0, noBottom = true, top) {
    const C = Math.cos(rot), S = Math.sin(rot), hx = sx / 2, hz = sz / 2, P = (x, y, z) => [cx + x * C - z * S, y0 + y, cz + x * S + z * C];
    const a = P(-hx, 0, hz), b = P(hx, 0, hz), c = P(hx, 0, -hz), d = P(-hx, 0, -hz), A = P(-hx, sy, hz), B = P(hx, sy, hz), D = P(hx, sy, -hz), E = P(-hx, sy, -hz);
    this.quad(a, b, B, A, k, 0, e).quad(b, c, D, B, k, 0, e).quad(c, d, E, D, k, 0, e).quad(d, a, A, E, k, 0, e).quad(A, B, D, E, top || k, 0, e);
    if (!noBottom) this.quad(d, c, b, a, k, 0, e); return this;
  }
  /** upright cylinder or cone */
  tube(cx, y0, cz, r0, r1, h, n, k, e = 0, cap = true) {
    for (let j = 0; j < n; j++) {
      const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), s = this.count;
      this.v(cx + ca * r0, y0, cz + sa * r0, ca, 0, sa, k, 0, 0, e); this.v(cx + cb * r0, y0, cz + sb * r0, cb, 0, sb, k, 0, 0, e);
      this.v(cx + cb * r1, y0 + h, cz + sb * r1, cb, 0, sb, k, 0, 0, e); this.v(cx + ca * r1, y0 + h, cz + sa * r1, ca, 0, sa, k, 0, 0, e);
      this.i.push(s, s + 2, s + 1, s, s + 3, s + 2);
      if (cap && r1 > 0) this.tri([cx, y0 + h, cz], [cx + cb * r1, y0 + h, cz + sb * r1], [cx + ca * r1, y0 + h, cz + sa * r1], k, e);
    } return this;
  }
  /** flat polygon (x,z pairs) at height y, facing up */
  flat(ring, y, k, e = 0) {
    const pts = []; for (let j = 0; j < ring.length; j += 2) pts.push(new T.Vector2(ring[j], ring[j + 1]));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(pts, [])) {
      const A = pts[a], B = pts[b], C = pts[c], up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0, q = p => [p.x, y, p.y];
      up ? this.tri(q(A), q(B), q(C), k, e) : this.tri(q(A), q(C), q(B), k, e);
    } return this;
  }
  build(name) {
    const g = new T.BufferGeometry(), N = this.count;
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    if (this.x) g.setAttribute(name || 'extra', new T.Float32BufferAttribute(this.x, 1));
    g.setIndex(new T.BufferAttribute(N > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); return g;
  }
}
/** Straight ribbon (fence, railing) that follows x,z,y points */
export function ribbon(g, pts, h, k, uLen = 1, lift = 0) {
  let d = 0;
  for (let j = 3; j < pts.length; j += 3) {
    const a = [pts[j - 3], pts[j - 1] + lift, pts[j - 2]], b = [pts[j], pts[j + 2] + lift, pts[j + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < .05) continue;
    g.quad(a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], k, [d / uLen, 0, (d + L) / uLen, 0, (d + L) / uLen, 1, d / uLen, 1]); d += L;
  }
}
export const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
export function texture(c, repeat = true) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = 4; return t; }

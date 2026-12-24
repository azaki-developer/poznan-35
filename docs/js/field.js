// Sun, shade and heights. No drawing in here, so Node can run it too.
export const LAT = 52.428, LON = 16.915;
/** Direction to the sun on 27 June (NOAA formulas), hour in Polish summer time. x east, y up, z south */
export function sun(hour) {
  const ut = hour - 2, g = 2 * Math.PI / 365 * (177 + (ut - 12) / 24), { sin, cos } = Math;
  const eq = 229.18 * (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g));
  const de = 0.006918 - 0.399912 * cos(g) + 0.070257 * sin(g) - 0.006758 * cos(2 * g) + 0.000907 * sin(2 * g) - 0.002697 * cos(3 * g) + 0.00148 * sin(3 * g);
  const ha = ((ut * 60 + eq + 4 * LON) / 4 - 180) * Math.PI / 180, la = LAT * Math.PI / 180;
  const alt = Math.asin(sin(la) * sin(de) + cos(la) * cos(de) * cos(ha)), az = Math.atan2(sin(ha), cos(ha) * sin(la) - Math.tan(de) * cos(la)) + Math.PI;
  return { alt, az, x: sin(az) * cos(alt), y: sin(alt), z: -cos(az) * cos(alt) };
}
// crown proportions, the same numbers the 3D trees are built with: centre and half height as share of tree height
export const CROWN = [[.64, .39], [.56, .46], [.52, .47]], LEAF = .05;     // LEAF: sun that still gets through a crown
export const kindOf = (h, r, s) => h > 11 && r < h * .2 ? 1 : s % 17 === 0 && h > 6 ? 2 : 0;
export const treeSeed = (x, z) => Math.abs(Math.round(x * 13 + z * 7));
export const crownR = (k, h, r) => k === 1 ? Math.max(r, h * .13) : r * 1.08;

/** The city travels as text, because some hosts refuse binary files, and as differences between neighbours, because that is half the size (pipeline/pack.py).
 *  Gives back the plain numbers: for every piece of ground x, z, y, corners, slope, material; then the heights, kinds of ground and tops of the grid */
export function unpack(g, W) {
  const s = g.s, u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) { const c = s.charCodeAt(i); u[i] = c - (c > 92 ? 36 : 35); }
  const a = W.grid, b = W.top, out = new ArrayBuffer(b.at + b.w * b.h), C = W.ground.chunks, nv = C.reduce((q, c) => q + c[1], 0), ni = C.reduce((q, c) => q + c[2], 0), un = v => v & 1 ? -(v + 1 >> 1) : v >> 1; let at = 0;
  const one = n => { const p = at; at += n; return i => u[p + i]; }, two = n => { const p = at; at += n * 2; return i => u[p + i] | u[p + n + i] << 8; }, rI = two(ni), r = [two(nv), two(nv), two(nv)], rA = one(nv), rB = one(nv), rM = one(nv);
  let v = 0, e = 0; for (const [off, n, m] of C) {
    const P = [0, 1, 2].map(k => new Uint16Array(out, off + k * n * 2, n)), I = new Uint16Array(out, off + n * 6, m), o = off + n * 6 + m * 2, A = new Int8Array(out, o, n), B = new Int8Array(out, o + n, n), M = new Uint8Array(out, o + n * 2, n);
    for (let i = 0, h = 0; i < m; i++) { const q = rI(e++); I[i] = h - q; if (!q) h++; }        // 0: a new point, else so many points ago
    for (let k = 0; k < 3; k++) for (let i = 0, q = 0, f = r[k], p = P[k]; i < n; i++) p[i] = q += un(f(v + i));
    for (let i = 0, x = 0, y = 0; i < n; i++, v++) { A[i] = x += un(rA(v)); B[i] = y += un(rB(v)); M[i] = rM(v); }
  }
  const n = a.w * a.h, H = new Uint16Array(out, a.at, n), K = new Uint8Array(out, a.at + n * 2, n), P = new Uint8Array(out, b.at, b.w * b.h), rH = two(n), rK = one(n), rP = one(b.w * b.h);
  for (let j = 0, i = 0; j < a.h; j++) for (let x = 0; x < a.w; x++, i++) { const up = j > 0, left = x > 0; H[i] = (up ? H[i - a.w] : 0) + (left ? H[i - 1] : 0) - (up && left ? H[i - a.w - 1] : 0) + un(rH(i)); K[i] = rK(i); }
  for (let i = 0; i < P.length; i++) P[i] = (i < b.w ? 0 : P[i - b.w]) + un(rP(i)); return out;
}

export function makeField(W, bin) {
  const a = W.grid, b = W.top, n = a.w * a.h, H = new Uint16Array(bin, a.at, n), C = new Uint8Array(bin, a.at + n * 2, n), P = new Uint8Array(bin, b.at, b.w * b.h);
  // existing trees as a top and a bottom height for every square metre
  const TT = new Float32Array(b.w * b.h), TB = new Float32Array(b.w * b.h).fill(99), trunks = [];
  for (let i = 0; i < W.t.length; i += 6) {
    const x = W.t[i], z = W.t[i + 1], y = W.t[i + 2], h = W.t[i + 3], r0 = W.t[i + 4]; if (x < b.x0 - 8 || z < b.z0 - 8 || x > b.x0 + b.w + 8 || z > b.z0 + b.h + 8) continue;
    const k = kindOf(h, r0, treeSeed(x, z)), r = crownR(k, h, r0) * 1.06, cy = y + h * CROWN[k][0], ry = h * CROWN[k][1]; trunks.push(x, z, r);
    for (let j = Math.floor(z - r - b.z0); j <= z + r - b.z0; j++) for (let q = Math.floor(x - r - b.x0); q <= x + r - b.x0; q++) {
      if (q < 0 || j < 0 || q >= b.w || j >= b.h) continue; const d = Math.hypot(q + .5 + b.x0 - x, j + .5 + b.z0 - z) / r; if (d >= 1) continue; const e = ry * Math.sqrt(1 - d * d), c = j * b.w + q; TT[c] = Math.max(TT[c], cy + e); TB[c] = Math.min(TB[c], cy - e);
    }
  }
  const F = {
    a, b, trunks,
    y(x, z) { const u = Math.min(a.w - 1.001, Math.max(0, x - a.x0 - .5)), v = Math.min(a.h - 1.001, Math.max(0, z - a.z0 - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * a.w + i; return ((H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + a.w] * (1 - f) + H[k + a.w + 1] * f) * g) / 500; },
    cls(x, z) { const i = Math.floor(x - a.x0), j = Math.floor(z - a.z0); return i < 0 || j < 0 || i >= a.w || j >= a.h ? 253 : C[j * a.w + i]; },
    /** share of direct sun (0-1) that buildings, slopes and existing trees let through to a point at height y */
    open(x, y, z, s) {
      const f = Math.hypot(s.x, s.z), dx = s.x / f, dz = s.z / f, dy = s.y / f; let crown = false;
      for (let d = 1.5; d < 150; d += 1) {
        const h = y + dy * d; if (h > 64) break; const i = Math.floor(x + dx * d - b.x0), j = Math.floor(z + dz * d - b.z0); if (i < 0 || j < 0 || i >= b.w || j >= b.h) break;
        const c = j * b.w + i; if (P[c] / 4 > h + .3) return 0; if (TT[c] > h && TB[c] < h) crown = true;
      }
      return crown ? LEAF : 1;
    },
  };
  return F;
}
/** does the crown of a tree {x,y,z,h,r} stand between a point and the sun? */
export function crownHit(t, x, y, z, s) {
  const cy = t.y + t.h * CROWN[0][0], ry = t.h * CROWN[0][1], R = t.r * 1.08, ox = (x - t.x) / R, oy = (y - cy) / ry, oz = (z - t.z) / R, dx = s.x / R, dy = s.y / ry, dz = s.z / R;
  const a = dx * dx + dy * dy + dz * dz, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - 1; return b * b - a * c > 0 && -b + Math.sqrt(b * b - a * c) > 0;
}
/** where the shade of a crown lies on flat ground: centre offset, half length along the sun, half width */
export function shadeOval(h, r, s) { const f = Math.hypot(s.x, s.z), cot = f / s.y, ux = s.x / f, uz = s.z / f, c = h * CROWN[0][0] - 1.6, R = r * 1.08, L = Math.hypot(R, h * CROWN[0][1] * cot); return { dx: -ux * c * cot, dz: -uz * c * cot, ux, uz, L, W: R }; }

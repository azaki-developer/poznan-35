// The walks of version 3: longer and winding, laid over the real ground so that existing trees and houses shade parts of them.
// node pipeline/walks.mjs            shows for every walk where it is sunny (.) or shaded (#), from the start (top row) to the end of the round
// node pipeline/walks.mjs --write    writes them into docs/data/world.json
import fs from 'fs'; import { makeField, unpack, sun } from '../docs/js/field.js';
const D = new URL('../docs/data/', import.meta.url), W = JSON.parse(fs.readFileSync(new URL('world.json', D))), F = makeField(W, unpack(JSON.parse(fs.readFileSync(new URL('ground.json', D))).b64));
const V2 = JSON.parse(fs.readFileSync(new URL('straight_ways.json', import.meta.url))), OLD = V2.walk;         // ways, fences and hedges before the walks were made longer
const POLES = []; for (let i = 0; i < W.t.length; i += 6) POLES.push([W.t[i], W.t[i + 1], 1.7]); for (const [k, st, R] of [['lamp', 3, 1.6], ['bin', 3, 1.6], ['sig', 3, 1.4]]) for (let i = 0; i < W[k].length; i += st) POLES.push([W[k][i], W[k][i + 1], R]);
/** smooth curve through control points (Catmull-Rom), metres: x east, z south */
function curve(P) { const o = [], q = i => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .5); for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1)]); } } o.push(P.at(-1)); return o; }
/** parts: an array of control points on the ground, or {old, a, b}: points a..b of a version 2 walk with their own heights (stairs, tunnel, platform) */
function walk(...parts) {
  const p = []; for (const q of parts) { if (q.old) { const w = OLD[q.old], n = w.length / 4, A = q.a ?? 0, B = q.b ?? n - 1; for (let i = A; A < B ? i <= B : i >= B; i += A < B ? 1 : -1) p.push([w[i * 4], w[i * 4 + 1], w[i * 4 + 2], w[i * 4 + 3]]); } else for (const [x, z] of curve(q)) p.push([x, z, F.y(x, z), 0]); }
  const s = [0]; for (let i = 1; i < p.length; i++) s[i] = s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const L = s.at(-1), n = Math.round(L / 1.5), o = []; let j = 0;
  for (let i = 0; i <= n; i++) { const d = i / n * L; while (j < p.length - 2 && s[j + 1] < d) j++; const t = Math.max(0, Math.min(1, (d - s[j]) / (s[j + 1] - s[j] || 1))), f = k => p[j][k] + (p[j + 1][k] - p[j][k]) * t; o.push([f(0), f(1), f(2), p[t > .5 ? j + 1 : j][3]]); }
  // walk around trunks, lamps and bins: push the line away from them and smooth it again
  const free = o.map(q => q[3] === 0 && Math.abs(q[2] - F.y(q[0], q[1])) < .8); free[0] = free[n] = false; for (let k = 0; k < 60; k++) { for (let i = 1; i < n; i++) if (free[i]) for (const [x, z, R] of POLES) { const dx = o[i][0] - x, dz = o[i][1] - z, d = Math.hypot(dx, dz) || .01; if (d < R) { o[i][0] += dx / d * (R - d) * .6; o[i][1] += dz / d * (R - d) * .6; } } if (k < 52) for (let i = 1; i < n; i++) if (free[i]) for (const c of [0, 1]) o[i][c] += ((o[i - 1][c] + o[i + 1][c]) / 2 - o[i][c]) * .3; }
  for (let i = 0; i <= n; i++) if (free[i]) o[i][2] = F.y(o[i][0], o[i][1]);
  // calm small steps in the ground
  return o.flatMap((q, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(n, i + 1)]; return [+q[0].toFixed(2), +q[1].toFixed(2), +((a[2] + q[2] * 2 + b[2]) / 4).toFixed(2), q[3]]; });
}
/** wide paving and asphalt get hotter than a path through grass: share of hard ground within 5 m */
export function hard(x, z) { let n = 0, h = 0; for (let u = -5; u <= 5; u++) for (let v = -5; v <= 5; v++) if (u * u + v * v < 26) { const c = F.cls(x + u, z + v); if (c === 255) continue; n++; h += c >= 4 && c <= 7 || c === 254 || c === 15; } return n ? h / n : 0; }
export const WALKS = {
  bus: [9.75, 11.5, walk([[-41, -92], [-52, -91], [-64, -88], [-73, -81], [-74, -69], [-68, -59], [-60, -50], [-61, -42], [-74, -38], [-87, -35], [-96, -39], [-101, -45], [-108, -38], [-118, -41], [-134, -37.5], [-146, -36], [-151, -45], [-158.4, -66]])],
  lawn: [10, 12.25, walk([[-20, -107], [-7, -109.5], [7, -110], [21, -107], [29, -100], [24, -93], [9, -92], [-5, -96], [-13.5, -97.5], [-15, -88], [-7, -79], [8, -78.5], [20, -83.5], [29, -86.5], [34, -81], [32, -72], [27, -61.5], [13, -62], [0, -63], [-7, -56.5], [2, -51.5], [14, -51.5], [22.5, -48], [25.3, -38], [25, -22]])],
  street: [13, 15.25, walk([[-99, 80], [-107, 77], [-111, 67.5], [-114.3, 57], [-117.5, 49.5], [-120, 42.5], [-122.8, 33], [-125.8, 23.5], [-128.8, 14], [-132.6, 1], [-134, -8], [-131, -14], [-121, -14.5], [-110, -18.5], [-103.5, -16.5], [-101, -24], [-103, -33], [-109, -38.5], [-119, -41], [-134, -37.5], [-146, -35.5], [-151, -45], [-158.4, -66]])],
  under: [14, 16.25, walk({ old: 'under', a: 48, b: 60 }, [[126.8, 67], [137, 58], [150, 51], [162, 45], [170, 36], [165, 27], [153, 17], [140, 18.5], [128, 19], [121, 10], [124, 1], [136, -4], [149, -7], [162, -6], [171, -7.5], [179, -13], [181, -22]])],
  tunnel: [14, 16.25, walk({ old: 'tunnel', a: 40, b: 60 }, [[126.8, 67], [137, 58], [150, 51], [162, 45], [170, 36], [165, 27], [153, 17], [140, 18.5], [128, 19], [121, 10], [124, 1], [136, -4], [149, -7], [162, -6], [171, -7.5], [179, -13], [181, -22]])],
  work: [15.5, 17.75, walk([[-98, 80], [-88, 84.5], [-77, 89], [-65, 87.5], [-58, 80], [-49, 75.5], [-39, 79], [-28, 83.5], [-14, 80], [-4, 72], [6, 63], [12, 53], [22, 50], [31, 53], [35.5, 61], [33, 67]], { old: 'totram', a: 84 })],
  dorm: [15.5, 17.75, walk({ old: 'track', a: 0, b: 30 }, [[27, 60], [25, 51], [30.5, 43], [27.5, 34], [24, 25.5], [14, 24], [2, 28], [-7, 25], [-9.5, 14], [-13, 2], [-18, -11], [-23, -21], [-33, -25.5], [-46, -23], [-60, -23], [-72, -17], [-77, -5], [-73, 7], [-64, 12]])],
};
if (process.argv[1].endsWith('walks.mjs')) {
  const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
  for (const [k, [h0, h1, a]] of Object.entries(WALKS)) {
    if (only.length && !only.includes(k)) continue; const n = a.length / 4, len = (n - 1) * 1.5, bad = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const [x, z, y, kind] = a.slice(i * 4, i * 4 + 4), c = F.cls(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); if (kind === 0 && (c === 255 || c === 8 || c === 9 || c === 254)) bad.push(i); if (i && Math.abs(y - a[i * 4 - 2]) > .5) bad.push('s' + i); }
    console.log(`\n${k}  ${len.toFixed(0)} m  box ${(x1 - x0).toFixed(0)} x ${(z1 - z0).toFixed(0)}  blocked ${bad.join(' ') || 'none'}`); for (let q = 0; q <= 4; q++) { const h = h0 + (h1 - h0) * q / 4, s = sun(h); let r = '', c = 0; for (let i = 0; i < n; i++) { const kind = a[i * 4 + 3], v = kind === 1 || kind === 3 ? 0 : F.open(a[i * 4], a[i * 4 + 2] + 2, a[i * 4 + 1], s); c += v > .5; r += kind === 3 ? '=' : kind === 1 ? '_' : v > .5 ? '.' : v > .01 ? 't' : '#'; } console.log(h.toFixed(2).padStart(5), r, (c / n * 100).toFixed(0) + '% sun'); }
    let g = ''; for (let i = 0; i < n; i++) { const c = F.cls(a[i * 4], a[i * 4 + 1]); g += c === 4 ? 'A' : [5, 6, 7].includes(c) ? 'p' : c === 254 ? 'd' : '-'; } console.log('      ' + g); console.log(' hot  ' + Array.from({ length: n }, (_, i) => a[i * 4 + 3] ? ' ' : hard(a[i * 4], a[i * 4 + 1]) > .7 ? 'H' : '-').join(''));
  }
  if (process.argv.includes('--write')) { W.walk = Object.fromEntries(Object.entries(WALKS).map(([k, v]) => [k, v[2]])); W.side = Object.fromEntries(['tram', 'home', 'tunnel', 'bus2', 'under', 'street'].map(k => [k, OLD[k]])); // passers-by keep the straight ways of version 2
    // a gap in every fence and hedge that a walk goes through
    const near = (x, z) => Object.values(W.walk).some(a => { for (let i = 0; i < a.length; i += 4) if (Math.hypot(a[i] - x, a[i + 1] - z) < 2.3) return true; return false; }), cut = L => { const o = []; let c = []; for (let j = 0; j < L.length - 3; j += 3) { const m = Math.max(1, Math.ceil(Math.hypot(L[j + 3] - L[j], L[j + 4] - L[j + 1]) / .8)); for (let k = 0; k <= m; k++) { if (k === m && j < L.length - 6) continue; const f = q => +(L[j + q] + (L[j + 3 + q] - L[j + q]) * k / m).toFixed(2), x = f(0), z = f(1); if (near(x, z)) { if (c.length > 5) o.push(c); c = []; } else if (k === 0 || k === m || !c.length || near(L[j] + (L[j + 3] - L[j]) * (k + 1) / m, L[j + 1] + (L[j + 4] - L[j + 1]) * (k + 1) / m)) c.push(x, z, f(2)); } } if (c.length > 5) o.push(c); return o; };
    for (const k of ['fence', 'hedge']) W[k] = V2[k].flatMap(cut);
       fs.writeFileSync(new URL('world.json', D), JSON.stringify(W)); console.log('written', Object.keys(W.walk).join(' ')); }
}

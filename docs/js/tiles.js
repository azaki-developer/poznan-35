// Facade tiles, painted once at start: one tile = one window bay on one floor (about 3 x 3 m).
import * as T from '../lib/three-game.js?v=88e8826e';
import { rng } from './geo.js?v=a69e586d';
const S = 128, list = [], names = {};
const def = (n, f) => { (names[n] ??= []).push(list.length); list.push(f); };
const R = (c, k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
const poly = (c, k, ...p) => { c.fillStyle = k; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
function glass(c, x, y, w, h, o, i = 0) {
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.g0 || '#7d98a6'); g.addColorStop(.45, o.g1 || '#4a5f6b'); g.addColorStop(1, o.g2 || '#38474f'); c.fillStyle = g; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (o.cur) { const m = o.curS ?? .34; c.fillStyle = o.cur; if (o.lace) { c.globalAlpha = .62; c.fillRect(x, y, w, h); c.globalAlpha = .35; for (let q = x; q < x + w; q += 5) R(c, '#fff', q, y, 2, h); c.globalAlpha = 1; } else { const s = i % 2 ? x + w * (1 - m) : x; c.fillRect(s, y, w * m, h); c.globalAlpha = .18; for (let q = s; q < s + w * m; q += 5) R(c, '#000', q, y, 2, h); c.globalAlpha = 1; } }
  if (o.blind) { const b = h * o.blind; R(c, o.bc || '#e9dfc8', x, y, w, b); c.globalAlpha = .16; for (let q = y + 3; q < y + b; q += 5) R(c, '#000', x, q, w, 1.5); c.globalAlpha = 1; R(c, 'rgba(0,0,0,.35)', x, y + b, w, 2); }
  if (o.shine !== 0) poly(c, 'rgba(255,255,255,.16)', x + w * .1, y + h, x + w * .55, y, x + w * .85, y, x + w * .4, y + h);
  c.restore();
}
function win(c, x, y, w, h, o = {}) {
  const f = o.frame || '#f4f1ea', n = o.n || 2, b = o.b || 4;
  R(c, 'rgba(45,38,30,.5)', x - 2, y - 3, w + 4, h + 4); R(c, f, x, y, w, h);
  const pw = (w - b * (n + 1)) / n; for (let i = 0; i < n; i++) { const px = x + b + i * (pw + b); glass(c, px, y + b, pw, h - 2 * b, { ...o, cur: o.only === undefined || o.only === i ? o.cur : 0, blind: o.bi === undefined || o.bi === i ? o.blind : 0 }, i); }
  if (o.tr) R(c, f, x, y + h * o.tr, w, b * .8);
  R(c, 'rgba(20,20,25,.28)', x + b, y + b, w - 2 * b, 4);
  if (o.sill !== 0) { R(c, o.sc || '#ddd6c6', x - 4, y + h, w + 8, 4); R(c, 'rgba(0,0,0,.22)', x - 3, y + h + 4, w + 6, 4); }
}
function flowers(c, x, y, w, k, r) { R(c, '#8a5a3a', x, y, w, 7); for (let i = 0; i < w / 3; i++) { c.fillStyle = r() < .45 ? k : r() < .5 ? '#4f8a3c' : '#6aa64e'; c.beginPath(); c.arc(x + 2 + r() * (w - 4), y - r() * 8, 2.6, 0, 7); c.fill(); } }
function joints(c, a = .16) { R(c, `rgba(60,50,40,${a})`, 0, 0, S, 1.6); R(c, `rgba(60,50,40,${a})`, 0, 0, 1.6, S); }
const text = (c, t, x, y, s, k, max) => { c.fillStyle = k; c.font = `700 ${s}px "Barlow Semi Condensed",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };

// --- big blocks
def('panel', c => { joints(c); win(c, 22, 30, 84, 56, { n: 3, cur: '#f3efe4', lace: 1 }); });
def('panel', c => { joints(c); win(c, 30, 30, 68, 56, { n: 2, cur: '#e7a15a' }); });
def('panel', c => { joints(c); win(c, 22, 30, 84, 56, { n: 3, blind: .45, bi: 1 }); });
def('panel', (c, r) => { joints(c); win(c, 30, 30, 68, 56, { n: 2, cur: '#f6f2e8', lace: 1, only: 0 }); flowers(c, 32, 84, 64, '#e0483a', r); });
def('panel', c => { joints(c); win(c, 22, 30, 84, 56, { n: 3, cur: '#8fb7c9', only: 2 }); });
def('panel', c => { joints(c); win(c, 14, 30, 46, 56, { n: 2, cur: '#f3efe4' }); win(c, 78, 30, 34, 42, { n: 1, blind: .6 }); });
def('panel', c => { joints(c); win(c, 30, 30, 68, 56, { n: 2, blind: 1, bc: '#d8cbb0', shine: 0 }); });
def('panel', c => { joints(c); win(c, 22, 30, 84, 56, { n: 3, g0: '#93abb5' }); R(c, '#e9e9e6', 100, 92, 24, 18); R(c, '#9aa0a2', 103, 95, 13, 12); });
def('panel', c => { joints(c); win(c, 30, 30, 68, 56, { n: 2, cur: '#c9596a' }); c.fillStyle = '#e4e4e0'; c.beginPath(); c.arc(112, 70, 9, 0, 7); c.fill(); R(c, '#777', 109, 70, 3, 14); });
const bdoor = o => c => { joints(c); win(c, 12, 22, 38, 106, { n: 1, sill: 0, tr: .72, ...o }); win(c, 54, 22, 58, 62, { n: 2, ...o }); };
def('balc', bdoor({ cur: '#f3efe4', lace: 1 })); def('balc', bdoor({ cur: '#dd8b52' })); def('balc', bdoor({ blind: .5 })); def('balc', bdoor({})); def('balc', bdoor({ cur: '#7fa3a0' }));
// painted balconies for blocks far away
const far = (k, o) => (c, r) => { bdoor(o)(c, r); R(c, 'rgba(0,0,0,.25)', 4, 70, 120, 6); R(c, k, 4, 74, 120, 46); R(c, 'rgba(255,255,255,.25)', 4, 74, 120, 4); R(c, 'rgba(0,0,0,.3)', 4, 120, 120, 8); if (r() < .6) flowers(c, 20 + r() * 30, 74, 46, '#e8536a', r); };
def('far', far('#e9e1cf', {})); def('far', far('#d98a4b', { cur: '#fff' })); def('far', far('#8fb3bd', { blind: .4 })); def('far', far('#d9c25e', { cur: '#b85a4a' }));
def('glazed', c => { R(c, '#ece8de', 4, 8, 120, 112); for (let i = 0; i < 4; i++) glass(c, 9 + i * 28.5, 14, 25, 58, { cur: i % 3 ? 0 : '#efe6d0', curS: .5 }, i); R(c, '#cfc7b6', 8, 78, 112, 38); R(c, 'rgba(0,0,0,.3)', 4, 120, 120, 6); });
def('glazed', c => { R(c, '#9a7552', 4, 8, 120, 112); for (let i = 0; i < 3; i++) glass(c, 9 + i * 38, 14, 34, 58, {}, i); R(c, '#b98a5e', 8, 78, 112, 38); R(c, 'rgba(0,0,0,.3)', 4, 120, 120, 6); });
def('stair', c => { R(c, '#f0ece2', 36, 4, 56, 120); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) glass(c, 40 + j * 25, 8 + i * 29.5, 22, 26, { g0: '#a9c0c8', g1: '#7f98a2', g2: '#62797f' }); });
def('stair', c => { joints(c); for (const y of [14, 76]) win(c, 44, y, 40, 34, { n: 2 }); });
def('door', c => { R(c, '#dcd6c8', 18, 20, 92, 108); R(c, '#4d5a5e', 26, 34, 50, 94); glass(c, 31, 40, 40, 56, {}); R(c, '#c9cfd0', 70, 78, 4, 14); glass(c, 82, 40, 22, 84, {}); R(c, '#8a8f90', 100, 60, 0, 0); R(c, 'rgba(0,0,0,.35)', 8, 26, 112, 8); R(c, '#e9e4d8', 6, 14, 116, 12); });
def('door', c => { R(c, '#7a3f32', 28, 32, 56, 96); glass(c, 34, 40, 20, 46, {}); glass(c, 58, 40, 20, 46, {}); R(c, '#e6c66a', 54, 84, 4, 10); R(c, 'rgba(0,0,0,.35)', 14, 26, 84, 7); R(c, '#d3ccbd', 12, 16, 88, 10); R(c, '#9aa0a2', 96, 70, 12, 20); for (let i = 0; i < 3; i++) R(c, '#444', 98, 73 + i * 5, 8, 2); });
def('blank', c => joints(c)); def('blank', c => { joints(c); R(c, 'rgba(60,50,40,.35)', 58, 20, 12, 8); }); def('blank', c => { joints(c); R(c, 'rgba(90,75,55,.13)', 30, 0, 10, 128); R(c, 'rgba(90,75,55,.09)', 84, 0, 16, 128); });
def('tag', c => { joints(c); c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = '#2f6fb3'; c.beginPath(); c.moveTo(16, 96); c.lineTo(30, 62); c.lineTo(42, 96); c.moveTo(54, 64); c.lineTo(54, 96); c.lineTo(72, 96); c.moveTo(84, 66); c.quadraticCurveTo(112, 60, 96, 82); c.quadraticCurveTo(116, 92, 84, 98); c.stroke(); });
def('smallwin', c => { joints(c); win(c, 28, 34, 26, 40, { n: 1 }); win(c, 74, 34, 26, 40, { n: 1, blind: .5 }); });
def('smallwin', c => { joints(c); win(c, 44, 32, 40, 46, { n: 2, cur: '#f3efe4', lace: 1 }); });
// --- student dormitory (pairs of white windows, as on the real one)
const pair = (a, b) => c => { R(c, 'rgba(90,90,70,.18)', 0, 0, S, 3); R(c, 'rgba(255,255,255,.2)', 0, 3, S, 2); win(c, 10, 30, 48, 52, { n: 2, ...a }); win(c, 70, 30, 48, 52, { n: 2, ...b }); };
def('dorm', pair({}, { cur: '#f5f1e6', lace: 1 })); def('dorm', pair({ blind: .5 }, {})); def('dorm', pair({ cur: '#e9b44c' }, { blind: .3, bi: 0 })); def('dorm', pair({ cur: '#f5f1e6' }, { cur: '#6f9fc0' })); def('dorm', pair({ g0: '#8fa9b5' }, { cur: '#d86a5c', only: 1 }));
def('dorm', (c, r) => { pair({}, { blind: .7 })(c, r); R(c, '#fff', 16, 48, 18, 10); R(c, '#dc3b45', 16, 58, 18, 10); });   // a flag in one room
def('dormstair', c => { R(c, 'rgba(90,90,70,.18)', 0, 0, S, 3); for (let i = 0; i < 3; i++) win(c, 40, 10 + i * 40, 48, 24, { n: 2, b: 3, sill: 0 }); });
def('dormdoor', c => { R(c, '#2f6b5b', 4, 18, 120, 12); R(c, 'rgba(0,0,0,.35)', 4, 30, 120, 7); R(c, '#e9e6dc', 12, 36, 104, 92); for (let i = 0; i < 4; i++) glass(c, 16 + i * 25, 40, 22, 86, { g1: '#5d7681' }, i); R(c, '#d7dbd8', 62, 78, 3, 18); R(c, '#d7dbd8', 68, 78, 3, 18); });
def('loggia', c => { R(c, '#8b8d80', 0, 0, S, S); R(c, 'rgba(0,0,0,.35)', 0, 0, S, 26); win(c, 14, 40, 40, 44, { n: 2 }); win(c, 72, 36, 34, 92, { n: 1, sill: 0, tr: .6 }); c.strokeStyle = '#f3f1ea'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(i * 9.8 + 2, 84); c.lineTo(i * 9.8 + 2, 126); c.stroke(); } R(c, '#fbfaf5', 0, 80, S, 5); R(c, '#e8e6dc', 0, 122, S, 6); });
// --- new flats
const dk = '#3a3d42';
def('modern', c => { win(c, 14, 14, 44, 114, { n: 1, frame: dk, sill: 0, cur: '#efe9dc', b: 5 }); R(c, '#a8794f', 62, 14, 50, 100); for (let i = 0; i < 6; i++) R(c, 'rgba(0,0,0,.18)', 62 + i * 8.4, 14, 1.5, 100); });
def('modern', c => win(c, 16, 24, 96, 66, { n: 3, frame: dk, sc: dk, cur: '#f1ece0', only: 0 })); def('modern', c => { win(c, 18, 14, 30, 100, { n: 1, frame: dk, sill: 0 }); win(c, 76, 14, 30, 100, { n: 1, frame: dk, sill: 0, blind: .5, bc: '#cfcac0' }); });
def('modern', c => win(c, 26, 26, 76, 62, { n: 2, frame: dk, sc: dk, blind: .35, bc: '#d9d4c8' }));
def('mbalc', c => win(c, 14, 14, 100, 114, { n: 3, frame: dk, sill: 0, cur: '#efe9dc', only: 0 })); def('mbalc', c => win(c, 14, 14, 100, 114, { n: 3, frame: dk, sill: 0, blind: .4, bi: 2, bc: '#d9d4c8' }));
def('mdoor', c => { R(c, '#a8794f', 6, 10, 116, 118); R(c, dk, 30, 24, 68, 104); glass(c, 35, 30, 27, 94, {}); glass(c, 66, 30, 27, 94, {}); R(c, '#eee', 60, 70, 3, 22); text(c, '78', 110, 40, 17, '#fff'); });
// --- houses
def('house', c => win(c, 36, 28, 56, 60, { n: 2, tr: .3, cur: '#f7f3ea' })); def('house', c => { win(c, 40, 28, 48, 60, { n: 2, tr: .3 }); for (const x of [22, 90]) { R(c, '#3f6f58', x, 27, 16, 62); for (let i = 0; i < 9; i++) R(c, 'rgba(0,0,0,.22)', x + 2, 31 + i * 6.4, 12, 1.6); } });
def('house', (c, r) => { win(c, 32, 26, 64, 58, { n: 2, frame: '#7a5236', cur: '#fbf6ea', lace: 1 }); flowers(c, 32, 90, 64, '#d9417a', r); }); def('house', c => win(c, 22, 30, 84, 52, { n: 3, blind: .4 }));
def('house', c => { win(c, 46, 24, 36, 66, { n: 1, tr: .35, cur: '#f0d9a8' }); R(c, 'rgba(255,255,255,.4)', 38, 16, 52, 6); }); def('house', c => { win(c, 14, 34, 40, 48, { n: 2, frame: '#7a5236' }); win(c, 74, 34, 40, 48, { n: 2, frame: '#7a5236', cur: '#c96b4b' }); });
def('hdoor', c => { R(c, '#efe8d8', 34, 26, 60, 102); R(c, '#7b4a2b', 40, 32, 48, 96); for (const y of [40, 84]) for (const x of [46, 67]) R(c, 'rgba(0,0,0,.2)', x, y, 15, 32); R(c, '#e8c860', 82, 78, 4, 9); R(c, 'rgba(0,0,0,.3)', 22, 22, 84, 6); R(c, '#a6503a', 18, 12, 92, 10); });
def('hdoor', c => { R(c, '#f1ede2', 24, 30, 84, 98); R(c, '#2f5d4a', 30, 36, 44, 92); glass(c, 37, 43, 30, 30, {}); glass(c, 80, 36, 24, 88, { cur: '#fff', lace: 1 }); R(c, '#ddd', 68, 80, 3, 9); });
def('garage', c => { R(c, '#d9d5ca', 10, 30, 108, 98); for (let i = 0; i < 6; i++) R(c, 'rgba(0,0,0,.18)', 10, 30 + i * 16.3, 108, 2); R(c, '#777', 58, 112, 12, 4); }); def('garage', c => { R(c, '#7d8f86', 14, 34, 100, 94); R(c, 'rgba(0,0,0,.35)', 63, 34, 2, 94); for (let i = 0; i < 9; i++) R(c, 'rgba(0,0,0,.12)', 14 + i * 11, 34, 1.5, 94); });
def('round', c => { c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(64, 60, 24, 0, 7); c.fill(); c.fillStyle = '#50646f'; c.beginPath(); c.arc(64, 60, 19, 0, 7); c.fill(); R(c, '#f4f1ea', 62, 40, 4, 40); R(c, '#f4f1ea', 44, 58, 40, 4); });
// --- shops, offices, schools
const shop = (k, t, fg = '#fff', goods = []) => (c, r) => { R(c, k, 0, 8, S, 30); if (t) text(c, t, 64, 24, 24, fg, 118); R(c, 'rgba(0,0,0,.3)', 0, 38, S, 5); R(c, '#e6e2d8', 4, 43, 120, 85); for (let i = 0; i < 2; i++) { glass(c, 8 + i * 58, 47, 54, 74, { g0: '#6e8791' }, i); } for (const g of goods) for (let i = 0; i < 9; i++) { c.fillStyle = g; c.fillRect(12 + r() * 96, 92 + r() * 20, 8 + r() * 6, 10); } };
def('shop', shop('#c8402f', 'SKLEP', '#fff', ['#e8c14a', '#d9513c'])); def('shop', shop('#c8402f', '')); def('shop', shop('#2d7a4f', 'APTEKA')); def('shop', shop('#e0a92e', 'PIEKARNIA', '#4a2c12', ['#d99a4e', '#c57f36'])); def('shop', shop('#3a6ea5', 'LODY', '#fff', ['#f3b6c4', '#f4ead0'])); def('shop', shop('#8c4a86', 'KWIATY', '#fff', ['#e0485c', '#f1c550', '#5aa04c'])); def('shop', shop('#3d4a52', 'KEBAB', '#ffd34d'));
def('shopdoor', c => { R(c, '#3d4a52', 0, 8, S, 30); R(c, '#e6e2d8', 4, 43, 120, 85); glass(c, 10, 47, 28, 76, {}); R(c, '#4a565c', 42, 46, 46, 82); glass(c, 46, 52, 38, 70, {}); glass(c, 92, 47, 28, 76, {}); text(c, 'OTWARTE', 65, 62, 11, '#ffe9a0', 34); });
def('market', c => { R(c, '#e9e6dd', 0, 0, S, 26); R(c, '#50606a', 0, 26, S, 102); for (let i = 0; i < 3; i++) glass(c, 3 + i * 42, 30, 39, 95, { g0: '#86a0ab' }, i); });
def('office', c => { R(c, '#d8d4c9', 0, 26, S, 64); for (let i = 0; i < 3; i++) glass(c, 3 + i * 42, 30, 38, 56, { blind: i === 1 ? .5 : 0 }, i); R(c, 'rgba(0,0,0,.2)', 0, 90, S, 4); }); def('office', c => { R(c, '#d8d4c9', 0, 26, S, 64); for (let i = 0; i < 3; i++) glass(c, 3 + i * 42, 30, 38, 56, { blind: i === 2 ? .8 : 0, bc: '#cfd8d8' }, i); R(c, 'rgba(0,0,0,.2)', 0, 90, S, 4); });
def('school', c => { win(c, 10, 22, 108, 72, { n: 4, tr: .3 }); }); def('school', c => { win(c, 10, 22, 108, 72, { n: 4, tr: .3, blind: .5, bi: 1 }); });

export const TILE = names;
export function atlas() {
  const n = list.length, data = new Uint8Array(S * S * 4 * n), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
  list.forEach((f, k) => {
    x.clearRect(0, 0, S, S); f(x, rng(k * 31 + 7)); const d = x.getImageData(0, 0, S, S).data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const s = (j * S + i) * 4, t = (k * S * S + (S - 1 - j) * S + i) * 4, a = d[s + 3]; data[t] = d[s] * a / 255; data[t + 1] = d[s + 1] * a / 255; data[t + 2] = d[s + 2] * a / 255; data[t + 3] = a; }
  });
  const t = new T.DataArrayTexture(data, S, S, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t;
}

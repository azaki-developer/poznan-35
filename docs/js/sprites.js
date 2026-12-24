// Turning coins, hearts and cups. Each one is drawn once as a strip of frames, CSS plays the strip.
export const ICON = {
  drop: 'M12 2.300C8 7.900 5.300 11.300 5.300 14.900a6.700 6.700 0 0 0 13.400 0C18.700 11.300 16 7.900 12 2.300z',
  seat: 'M4 4.500h16v3.200H4zM4 9.200h16v3.200H4zM2.500 13.500h19v3h-19zM4.300 16.500h2.700v4.200H4.300zM17 16.500h2.700v4.200H17z',
  stroller: 'M12.500 2.800a8.200 8.200 0 0 1 8.200 8.200h-8.200zM5.200 12h15.500a7.800 7.800 0 0 1-7.700 6 7.800 7.800 0 0 1-7.800-6zM1.800 5h3.200l2 6H4.600L3.400 7.400H1.800zM9 18.700a2.100 2.100 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200zM17 18.700a2.100 2.100 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200z',
  hot: 'M12.700 1.800c.9 3.700-1.700 5.400-3.400 7.900C8 11.600 6.800 13.200 6.800 15.600a5.700 5.700 0 0 0 5.700 6 5.700 5.700 0 0 0 5.700-6c0-3.700-2.700-5.200-3.100-8.600-.9.600-1.400 1.500-1.600 2.500-1.200-2 .3-4.900-.8-7.700z',
  leaf: 'M20.500 3.200C11 3 4.300 6.300 4.300 13.300c0 1.900.6 3.400 1.500 4.600L3.500 21l1.700 1.200 2.300-3c1 .4 2 .6 3.100.6C18 19.800 20.800 12.500 20.500 3.200zM7.200 16.300c2.200-3.900 5-6.500 8.800-8.300-3.200 2.700-5.600 5.700-7.300 9.200z',
  cloud: 'M7 19a5 5 0 0 1-.6-10A6.500 6.500 0 0 1 19 9.700 4.700 4.700 0 0 1 18.200 19z',
  sail: 'M2 5.500c6 2.600 14 2.600 20 0l-1.200 6.400c-5.300 1.500-12.300 1.500-17.600 0zM3.300 11.500h1.800V21H3.300zM18.900 11.500h1.800V21h-1.800z',
  brolly: 'M12 1.800v1.400c5.200.5 9 4.200 9.500 9.300-1.500-1.200-3.300-1.200-4.700 0-1.500-1.200-3-1.300-3.800-.6v6.800a3.200 3.200 0 0 1-6.300 0h1.900a1.300 1.300 0 0 0 2.500 0v-6.800c-.9-.7-2.400-.6-3.900.6-1.400-1.200-3.200-1.200-4.700 0C3 7.400 6.800 3.700 11 3.200V1.800z',
  house: 'M12 2.500 1.800 11.300h3V21h5.500v-6.200h3.400V21h5.500v-9.700h3z', star: 'M12 1.800l3.100 6.600 7.100.9-5.200 5 1.300 7.200L12 18l-6.300 3.500 1.300-7.200-5.200-5 7.100-.9z',
  heart: 'M12 21C5 15.500 2 12 2 8a5.300 5.300 0 0 1 10-2.500A5.300 5.300 0 0 1 22 8c0 4-3 7.500-10 13z', lock: 'M7 10V7.500a5 5 0 0 1 10 0V10h1.500v11h-13V10zm2.400 0h5.200V7.500a2.600 2.600 0 0 0-5.200 0z', check: 'M9.300 19.300 2.800 12.800l2.400-2.400 4.100 4.100L18.800 5l2.400 2.400z',
};
export const svg = (k, c = '') => `<svg class="ic ${k} ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const N = 12, strip = (n, s, f) => { const c = document.createElement('canvas'); c.width = s * n; c.height = s; const x = c.getContext('2d'); for (let i = 0; i < n; i++) { x.save(); x.beginPath(); x.rect(i * s, 0, s, s); x.clip(); x.translate(i * s + s / 2, s / 2); f(x, i / n * Math.PI, s / 2); x.restore(); } return `url(${c.toDataURL('image/png')})`; };
/** flat shape with a thick edge, turned by a (0 = you look at the front) */
function slab(x, a, thick, edge, edge2, path, front) {
  const c = Math.cos(a), s = Math.sin(a), w = Math.max(.035, Math.abs(c)), m = 14, d = c >= 0 ? 1 : -1; for (let i = 0; i <= m; i++) { const o = (i / m - .5) * thick * s * -d; x.save(); x.translate(o, 0); x.scale(w, 1); x.fillStyle = i < m * .5 ? edge : edge2; path(x); x.fill(); x.restore(); } x.save(); x.translate(.5 * thick * s * -d, 0); x.scale(w, 1); front(x, w); x.restore();
}
function coin(x, a, R) {
  const r = R * .84, disc = q => x => { x.beginPath(); x.arc(0, 0, r * q, 0, 7); }, g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#fff0a8'); g.addColorStop(.35, '#ffd23a'); g.addColorStop(1, '#f0a80c');
  slab(x, a, R * .3, '#8a5606', '#b87a0c', disc(1), (x, w) => { disc(1)(x); x.fillStyle = '#a86c08'; x.fill(); disc(.955)(x); x.fillStyle = g; x.fill(); disc(.76)(x); x.fillStyle = '#c98a10'; x.fill(); x.save(); x.translate(r * .035, r * .045); disc(.7)(x); x.fillStyle = '#ffcf33'; x.fill(); x.restore(); for (const [o, k] of [[.05, '#b87a0c'], [0, '#fff3bd']]) { x.save(); x.translate(o * r, o * r); x.scale(r * .047, r * .047); x.translate(-12, -12.5); x.fillStyle = k; x.fill(new Path2D(ICON.leaf)); x.restore(); } if (w > .8) { x.beginPath(); x.arc(0, 0, r * .86, 3.5, 4.4); x.lineWidth = r * .1; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineCap = 'round'; x.stroke(); } });
}
function heart(x, a, R) {
  const k = R * .078, P = new Path2D(ICON.heart), path = x => { }, fill = (x, c, q = 1, dx = 0, dy = 0) => { x.save(); x.scale(k * q, k * q); x.translate(-12 + dx, -12.4 + dy); x.fillStyle = c; x.fill(P); x.restore(); };
  const c = Math.cos(a), s = Math.sin(a), w = Math.max(.05, Math.abs(c)), d = c >= 0 ? 1 : -1, T = R * .36; for (let i = 0; i <= 14; i++) { x.save(); x.translate((i / 14 - .5) * T * s * -d, 0); x.scale(w, 1); fill(x, i < 7 ? '#7d160d' : '#a5231a'); x.restore(); }
  x.save(); x.translate(.5 * T * s * -d, 0); x.scale(w, 1); fill(x, '#a11c12'); const g = x.createLinearGradient(0, -R * .7, 0, R * .8); g.addColorStop(0, '#ff6a55'); g.addColorStop(.5, '#ee3a2b'); g.addColorStop(1, '#c4241a'); fill(x, g, .9, 0, .1); if (w > .35) { x.beginPath(); x.ellipse(-R * .36, -R * .33, R * .17, R * .1, -.7, 0, 7); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(); } x.restore();
}
const CUP = { gold: ['#fff2b0', '#ffcf33', '#e39b0c', '#9a6206'], silver: ['#ffffff', '#d5dee3', '#98a7b0', '#56646c'], bronze: ['#ffdcb8', '#e09a5a', '#b46a2c', '#6e3b12'] };
const cup = k => (x, a, R) => {
  const [hi, mid, lo, dk] = CUP[k], s = R / 50, c = Math.cos(a), si = Math.sin(a); x.scale(s, s); x.lineJoin = 'round';
  const handle = d => { const X = d * c, w = Math.abs(c); x.save(); x.translate(X * 23, -17); x.scale(Math.max(.12, w), 1); x.beginPath(); x.ellipse(d * Math.sign(c || 1) * 5, 0, 12, 13.500, 0, 0, 7); x.lineWidth = 8; x.strokeStyle = dk; x.stroke(); x.lineWidth = 4.600; x.strokeStyle = d * si > 0 ? lo : mid; x.stroke(); x.restore(); }, front = si >= 0 ? 1 : -1; handle(-front);
  const body = () => { x.beginPath(); x.moveTo(-27, -40); x.lineTo(27, -40); x.bezierCurveTo(27, -8, 17, 4, 5.500, 8); x.lineTo(5.500, 18); x.bezierCurveTo(6, 23, 15, 23, 17, 27); x.lineTo(-17, 27); x.bezierCurveTo(-15, 23, -6, 23, -5.500, 18); x.lineTo(-5.500, 8); x.bezierCurveTo(-17, 4, -27, -8, -27, -40); x.closePath(); }; const g = x.createLinearGradient(-28, 0, 28, 0), p = .3 + .1 * Math.sin(a * 2); g.addColorStop(0, lo); g.addColorStop(Math.max(.05, p - .16), mid); g.addColorStop(p, hi); g.addColorStop(p + .14, mid); g.addColorStop(.86, lo); g.addColorStop(1, dk);
  body(); x.lineWidth = 4; x.strokeStyle = dk; x.stroke(); x.fillStyle = g; x.fill(); x.beginPath(); x.ellipse(0, -40, 27, 5.600, 0, 0, 7); x.fillStyle = dk; x.fill(); x.beginPath(); x.ellipse(0, -39.400, 23.500, 3.600, 0, 0, 7); x.fillStyle = lo; x.fill();
  for (const b of [0, Math.PI]) { const v = Math.cos(a + b), u = Math.sin(a + b); if (v < .12) continue; x.save(); x.translate(u * 23, -17); x.scale(v * .98, .98); x.translate(-12, -12); for (const [q, h] of [[1.2, dk], [0, '#fffbe6']]) { x.save(); x.translate(q * .8, q); x.fillStyle = h; x.fill(new Path2D(ICON.leaf)); x.restore(); } x.restore(); }
  handle(front); x.beginPath(); x.roundRect(-22, 27, 44, 15, 3); x.lineWidth = 4; x.strokeStyle = '#1f262b'; x.stroke(); x.fillStyle = '#39444b'; x.fill(); x.fillStyle = mid; x.fillRect(-12, 31.500, 24, 6);
};
/** makes all strips and hands them to the style sheet. rest: a little break, so that the loading bar keeps moving */
export async function sprites(rest) { const s = document.documentElement.style; for (const [k, w, f] of [['coin', 84, coin], ['heart', 84, heart], ...Object.keys(CUP).map(k => [k, 220, cup(k)])]) { s.setProperty('--' + k, strip(N, w, f)); await rest(); } }
/** white disc with an icon, for the bars above the heads: drop, seat */
export function atlas() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); [['drop', '#1f7fe0'], ['seat', '#9a5a24']].forEach(([k, h], i) => { x.save(); x.translate(i * 128 + 64, 64); x.beginPath(); x.arc(0, 0, 62, 0, 7); x.fillStyle = '#14181c'; x.fill(); x.beginPath(); x.arc(0, 0, 53, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.scale(3.5, 3.5); x.translate(-12, -12); x.fillStyle = h; x.fill(new Path2D(ICON[k])); x.restore(); }); return c; }

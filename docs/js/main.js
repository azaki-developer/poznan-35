// Poznań 35°: scene, input, screens and the main loop. The rules live in sim.js.
import * as T from '../lib/three-game.js?v=88e8826e';
import { buildGround, buildStreets } from './ground.js?v=a69e586d';
import { buildBuildings } from './buildings.js?v=a69e586d';
import { buildTrees, time } from './trees.js?v=a69e586d';
import { Crowd } from './people.js?v=a69e586d';
import { Traffic } from './traffic.js?v=a69e586d';
import { makeField, unpack, sun } from './field.js?v=a69e586d';
import { Game, LEVELS, TOOLS, WHO, RULE, isTree, routesOf } from './sim.js?v=a69e586d';
import { Walks, Bars, Rings, ShadePlan, Dots, Mist, Leaves } from './fx.js?v=a69e586d';
import { Things, BROLLY } from './things.js?v=a69e586d';
import { makeCloud } from './cloud.js?v=a69e586d';
import { shoot } from './pics.js?v=a69e586d';
import { Sound } from './audio.js?v=a69e586d';
import { clamp, lerp } from './geo.js?v=a69e586d';
import { sprites, svg } from './sprites.js?v=a69e586d';
import { itemCard, pickCard, chips, needLine, led, shares, factCard, newBadges, album, cup, cupOf, coin, us } from './ui.js?v=a69e586d';
import { fresh } from './badges.js?v=a69e586d';
import { FACTS } from './facts.js?v=a69e586d';
import { T as X } from './text.js?v=a69e586d';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), touch = matchMedia('(pointer:coarse)').matches, light = Q.has('light') || touch || Math.min(innerWidth, innerHeight) < 480, rad = Math.PI / 180;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('p35v3.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('p35v3.' + k, JSON.stringify(v)); } catch { } } };
const wait = ms => new Promise(r => setTimeout(r, ms)), snd = new Sound(!store.get('mute', false));

// ---------------------------------------------------------------- start: while the map is on its way, everything that does not need the map is made
const bar = window.loading || { to() { }, done() { $('#load')?.remove(); }, fail(t) { const e = $('#load'); if (e && t) e.textContent = t; } }; // (a browser may still have the page of 24 December, without the bar)
const next = (p, t, sec) => { bar.to(p, t, sec); return new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 80); }); }; // lets the browser draw the bar first
let came = 0, made = 0, seen = performance.now(); const tell = () => bar.to(.14 + .32 * came + .12 * Math.min(1, made)), rest = async () => { made += 1 / 28; tell(); if (performance.now() - seen > 40) { await wait(0); seen = performance.now(); } };
let heard = performance.now();
/** a file as JSON. Three tries, because phones lose the connection now and then; a try ends when nothing at all arrives for 20 seconds. size: bytes of the unpacked file, on(0..1): how much is here */
async function get(url, size, on) {
  for (let k = 0; ; k++) {
    const stop = new AbortController(); let last = heard = performance.now(); const clock = setInterval(() => { const n = performance.now(); if (n - last > 5000) heard = n; /* the page was asleep */ last = n; if (n - heard > 20000) stop.abort(); }, 1000);
    try {
      const r = await fetch(url, { signal: stop.signal, cache: k ? 'reload' : 'default' }); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body?.getReader) return await r.json();
      const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; heard = performance.now(); parts.push(value); n += value.length; on?.(Math.min(1, n / size)); } return JSON.parse(await new Blob(parts).text());
    } catch (e) { if (k > 1) { bar.fail('The map did not arrive.'); throw e; } await wait(800 * (k + 1)); } finally { clearInterval(clock); }
  }
}
const files = Promise.all([get('data/world.json?v=2695dcb5'), get('data/ground.json?v=cb9f9182', 2085205, q => { came = q; tell(); }), get('data/heat.json?v=a84c0e89')]); files.catch(() => { });
const fonts = Promise.all(['700 20px "Barlow Semi Condensed"', '600 20px "Barlow Semi Condensed"', '500 17px Barlow', '600 17px Barlow'].map(f => document.fonts.load(f))).catch(() => { });

// ---------------------------------------------------------------- scene
const canvas = $('#view'), R = (() => { try { return new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { bar.fail('This game needs 3D graphics (WebGL).'); throw e; } })(), S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 5, 1600); let dpr = Math.min(devicePixelRatio || 1, light ? 1.75 : 2);
R.debug.checkShaderErrors = location.hostname === 'localhost'; /* asking costs time */ R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; R.toneMapping = T.NeutralToneMapping; const SKY = new T.Color('#d5e6ea');
const hemi = new T.HemisphereLight('#dcecff', '#a8a27c', 1.55), key = new T.DirectionalLight('#fff0d4', 3.3); key.castShadow = true; key.shadow.mapSize.setScalar(light ? 2048 : 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .35; Object.assign(key.shadow.camera, { near: 10, far: 760 }); S.add(hemi, key, key.target);
await sprites(rest); const studio = new T.Scene(), crowd = new Crowd(studio, 44, true); await rest(); const things = new Things(studio, light); await rest(); const cloud = makeCloud(studio); await rest(); const pic = await shoot(R, canvas, studio, crowd, things, cloud, rest); crowd.move(S); things.to(S); S.add(cloud.G, cloud.d);
const [W, packed, heat] = await files; await next(.6, 'Building the streets'); const bin = unpack(packed, W), F = makeField(W, bin), routes = routesOf(W); await next(.63); buildGround(W, bin, S); await next(.66); buildStreets(W, F, S);
await Promise.race([fonts, wait(1500)]); await next(.7, 'Building the houses'); buildBuildings(W, S); await next(.77, 'Planting the trees'); buildTrees(W, S, light ? 1 : 2); await next(.83, 'Waking everyone up');
const traffic = new Traffic(S, W, F, light), walks = new Walks(S), bars = new Bars(S), rings = new Rings(S), plan = new ShadePlan(S, F), dots = new Dots(S), mist = new Mist(S), leaves = new Leaves(S, 260);

// ---------------------------------------------------------------- state
let state = 'title', game = null, lv = store.get('at', 0), tool = null, drag = null, ghost = null, paused = false, speed = 1, gone = [], said = {}, now = 0, shake = 0, fails = 0, hurt = [], lastWarn = 0, sunNow = sun(12), flying = 0;
const stars = store.get('stars', [0, 0, 0, 0, 0]), best = store.get('best', [0, 0, 0, 0, 0]), badges = store.get('badges', []), known = store.get('facts', []), open = i => i === 0 || stars[i - 1] > 0 || store.get('skip', 0) >= i || Q.has('all');
const rig = { x: 26, z: 40, d: 210, az: 2.5, p: .52, y: 20 }, goal = { ...rig }; let home = { ...rig }, pace = 1.2;
// camera per level, wide and phone: direction and height in degrees. Found by trying all directions: the walk has to be visible, with no house in front
const VIEW = [{ w: [12, 62], p: [78, 70] }, { w: [150, 50], p: [-174, 50] }, { w: [78, 54], p: [42, 56] }, { w: [-114, 54], p: [144, 56] }, { w: [-84, 52], p: [72, 66] }];
function aim(c, r) { const cp = Math.cos(r.p) * r.d; c.position.set(r.x + Math.sin(r.az) * cp, r.y + Math.sin(r.p) * r.d, r.z + Math.cos(r.az) * cp); c.lookAt(r.x, r.y, r.z); c.updateMatrixWorld(); }
const V = new T.Vector3(), probe = new T.PerspectiveCamera(30, 1, 5, 1600);
/** camera distance and centre so that the whole walk fits between the top row and the cards */
function fit(i) {
  const wide = innerWidth / innerHeight > 1.02, [a, p] = VIEW[i][wide ? 'w' : 'p'], low = innerHeight < 480, g = { x: 0, z: 40, d: 260, az: a * rad, p: p * rad, y: 20 }, P = []; for (const k of LEVELS[i].routes) { const r = routes[k]; for (let q = 0; q < r.n; q += 3) P.push([r.a[q * 4], r.a[q * 4 + 2] + 2, r.a[q * 4 + 1]]); }
  const top = low ? 56 : wide ? 88 : 116, bot = low ? 92 : wide ? (innerHeight > 700 ? 212 : 170) : 214, side = low ? 100 : wide ? 70 : 34, bw = innerWidth - side * 2, bh = innerHeight - top - bot; probe.aspect = innerWidth / innerHeight; probe.updateProjectionMatrix();
  for (let k = 0; k < 18; k++) { g.y = F.y(g.x, g.z); aim(probe, g); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of P) { V.set(...q).project(probe); const x = (V.x + 1) / 2 * innerWidth, y = (1 - V.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const m = 2 * g.d * Math.tan(15 * rad) / innerHeight, dx = ((x0 + x1) / 2 - innerWidth / 2) * m, dy = ((y0 + y1) / 2 - (top + bh / 2)) * m / Math.sin(g.p); g.x += dx * Math.cos(g.az) + dy * Math.sin(g.az); g.z += -dx * Math.sin(g.az) + dy * Math.cos(g.az); g.d *= clamp(Math.max((x1 - x0) / bw, (y1 - y0) / bh), .75, 1.35); }
  g.full = g.d; g.d = Math.min(g.d, wide ? 430 : 480); return g;
}
function shadows(x, z, half) { key.target.position.set(x, F.y(x, z), z); key.target.updateMatrixWorld(); const c = key.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); }
function size() { R.setPixelRatio(dpr); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (state !== 'title' && game) { home = fit(lv); Object.assign(goal, home); } else titleView(); }
function titleView() { const tall = innerHeight > innerWidth; Object.assign(goal, { x: tall ? 38 : 12, z: tall ? 62 : 46, d: tall ? 250 : 190, p: (tall ? 33 : 27) * rad, y: 18 }); shadows(20, 30, 150); }

// ---------------------------------------------------------------- small helpers for the screen
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }, floatBox = $('#float'), hint = $('#hint'), veil = $('#veil'), card = $('#card'), spec = $('#spec'), tray = $('#tray');
const toScreen = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight, V.z]; };
function pop(x, y, z, html, cls = '') { const [a, b] = toScreen(x, y, z); if (a < -40 || b < -40 || a > innerWidth + 40 || b > innerHeight + 40) return; const e = el('div', 'f ' + cls, html); e.style.left = a + 'px'; e.style.top = b + 'px'; e.addEventListener('animationend', () => e.remove()); floatBox.append(e); }
let hintT = 0; function say(t, sec = 5, bad = false) { clearTimeout(hintT); hint.textContent = t; hint.classList.toggle('bad', bad); hint.hidden = true; void hint.offsetWidth; hint.hidden = false; if (sec) hintT = setTimeout(() => hint.hidden = true, sec * 1000); } const quiet = () => { clearTimeout(hintT); hint.hidden = true; }, once = (k, t, s) => { if (said[k]) return false; said[k] = 1; say(t, s); return true; };
const re = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clock = h => { const m = Math.floor(h * 60 / 5) * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
let shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).innerHTML = v; } };
/** coins jump from a person to the counter at the top */
function pay(x, y, z, n, first = 0) {
  const [a, b] = toScreen(x, y, z), t = $('#coins .coin').getBoundingClientRect(), x0 = clamp(a, 10, innerWidth - 10), y0 = clamp(b, 60, innerHeight - 60), x1 = t.left + t.width / 2, y1 = t.top + t.height / 2, g = game; for (let i = 0; i < n; i++) {
    const land = () => { flying = Math.max(0, flying - 1); if (game === g) { shown['#coins b'] = null; hud(); re($('#coins'), 'up'); snd.pay(g.row + i); } }; flying++; const e = el('i', 'coin fly'); floatBox.append(e); const lift = 46 + 26 * Math.random(), dx = (Math.random() - .5) * 40, f = (q, u) => `translate(${lerp(x0, x1, q) + dx * u - 13}px,${lerp(y0, y1, q) - lift * u - 13}px)`;
    const an = e.animate([{ transform: f(0, 0) + ' scale(.5)', opacity: 0 }, { transform: f(.04, 1) + ' scale(1.25)', opacity: 1, offset: .24, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: f(1, 0) + ' scale(.8)', opacity: 1 }], { duration: calm ? 200 : 720, delay: first + i * 90, fill: 'both' }); an.onfinish = an.oncancel = () => { e.remove(); land(); };
  }
}
function hud() {
  if (!game) return; const g = game, L = g.L, c = Math.round(g.uSun), p = (g.done + g.lost) / g.total; put('#time', clock(Math.min(L.to, g.h))); put('#temp', `${c}°<i>C</i><small>${Math.round(g.uSun * 1.8 + 32)}°F</small>`); put('#hearts', [0, 1, 2].map(i => `<i class="heart${i < g.hearts ? '' : ' off'}" style="animation-delay:${-i * .22}s"></i>`).join('')); $('#hearts').setAttribute('aria-label', g.hearts + ' hearts left'); put('#coins b', Math.max(0, g.coins - flying)); if (shown.p !== p) { shown.p = p; $('#prog').style.transform = `scaleX(${p})`; }
  for (const b of tray.children) { const t = b.dataset.t, no = g.lack(t); b.classList.toggle('poor', !!no); if (t === 'cloud') b.style.setProperty('--e', (g.puff / TOOLS.cloud.time).toFixed(3)); else { const gift = t === 'bench' ? g.free : g.stock[t], txt = t in g.stock ? '×' + g.stock[t] : gift ? 'free' : TOOLS[t].cost + coin; if (b.v !== txt) { b.v = txt; b.children[2].innerHTML = txt; } b.classList.toggle('gift', gift > 0); } }
}

// ---------------------------------------------------------------- screens
const soundWord = () => snd.on ? 'Sound: on' : 'Sound: off', muteText = () => { $('#mute').textContent = soundWord(); $('#mute').setAttribute('aria-pressed', !snd.on); }, flipSound = () => { snd.start(); snd.set(!snd.on); store.set('mute', !snd.on); };
function title() {
  state = 'title'; game = null; tool = null; ghost = null; demo = null; plan.hide(); dots.hide(); quiet(); walks.set({}); traffic.use(null, []); $('#hud').hidden = $('#dock').hidden = veil.hidden = true; $('#title').hidden = false; signs(); const at = [4, 3, 2, 1, 0].find(open); lv = at; $('#tag').innerHTML = us(X.tag); $('#play').textContent = stars[0] ? X.cont : X.play; $('#info').textContent = X.real; $('#book').textContent = X.album; $('#book').hidden = !known.length && !stars[0]; muteText(); pace = .9; titleView(); goal.az = rig.az;
  $('#line').innerHTML = ''; LEVELS.forEach((L, i) => { const li = el('li', (open(i) ? 'open ' : '') + (stars[i] ? 'done ' : '') + (i === at ? 'now' : '')), b = el('button', '', L.id); b.setAttribute('aria-label', `Level ${L.id}, ${L.name}${stars[i] ? ', ' + X.cup[cupOf(stars[i])] : ''}`); b.disabled = !open(i); b.onclick = () => { snd.start(); snd.tap(); begin(i); }; li.append(b, el('b', '', L.name)); if (stars[i]) li.insertAdjacentHTML('beforeend', cup(stars[i], 'still')); $('#line').append(li); });
}
const FRESH = [{}, { cards: ['big', 'bench'], needs: ['seat'] }, { cards: ['fountain', 'sail'], needs: ['drop', 'hot'] }, { cards: ['mist'], needs: ['stroller'] }, {}];
function begin(i) {
  lv = i; store.set('at', i); quiet(); const L = LEVELS[i]; game = new Game(L, F, routes, heat, 1 + Math.floor(Math.random() * 9999)); state = 'plan'; paused = false; speed = 1; $('#fast').setAttribute('aria-pressed', false); gone = []; hurt = []; flying = 0; shown = {}; for (const k of ['hotbench', 'full', 'longline', 'empty', 'off', 'gift']) delete said[k]; sunNow = game.s; $('#title').hidden = true; veil.hidden = true; $('#hud').hidden = $('#dock').hidden = false; $('#no').textContent = L.id; $('#name').textContent = L.name; $('#go').textContent = X.start; $('#go').hidden = false; $('#go').classList.remove('glow'); cloud.G.visible = cloud.d.visible = false; cloud.k = 0; hold = null; drag = null; demo = null;
  walks.set(game.routes); relight(); traffic.use(L, Object.values(game.routes), game.trams); home = fit(i); Object.assign(goal, home); pace = 1.9; shadows(home.x, home.z, clamp(home.full * .46, 90, 200));
  tray.innerHTML = ''; gift = top = null; slow = cnt = late = 0; row(); if (i === 0 && !stars[0]) cloudCard().hidden = true;
  const c = $('#coming'); c.innerHTML = chips(game.ahead()); c.hidden = !c.children.length; for (const b of c.children) b.onclick = () => { snd.tap(); say(X.need[b.dataset.k].join('. '), 6); }; signs(); hud(); choose(null);
  const f = FRESH[i], seen = store.get('seen', 0); if (i > 0 && seen < i) { store.set('seen', i); setTimeout(() => { if (state === 'plan' && game.L === L) brief(i, f); }, 1300); } else setTimeout(() => state === 'plan' && game.L === L && firstHint(), 900);
}
/** the cards at the bottom, one for each thing the player has. Called again when a new thing comes at half-time */
function row() {
  const T = game.tools; tray.style.setProperty('--n', T.length); $('#row').className = T.length > 4 ? 'many' : ''; for (const [k, t] of T.entries()) {
    if (cardOf(t)) continue; const b = el('button', 'k-' + X.card[t].kind, `<img src="${pic[t]}" alt=""><b>${X.card[t].short || X.card[t].name}</b><span>${t === 'cloud' ? '<i class="fill"><i></i></i>' : ''}</span>`); b.dataset.t = t; b.setAttribute('aria-label', X.card[t].name); b.onpointerdown = e => grab(e, t); b.onkeydown = e => { if (e.key === 'Enter') choose(t, true); }; tray.insertBefore(b, tray.children[k] || null);
  }
}
function brief(i, f) { show(`${led(i + 1, LEVELS[i].name)}<div class="in"><p class="goal">${X.goal[i]}</p>${f.cards ? `<div class="deck">${f.cards.map((t, k) => `<div class="deal" style="animation-delay:${.15 + k * .22}s">${itemCard(t, pic)}</div>`).join('')}</div>` : ''}${(f.needs || []).map(needLine).join('')}</div><div class="foot"><div class="btns"><button class="big" data-a="ok">OK</button></div></div>`, { ok: () => { shut(); firstHint(); } }, 'mid2'); (f.cards || []).forEach((t, k) => setTimeout(() => snd.flip(), 250 + k * 220)); }
function firstHint() { if (lv === 0 && !stars[0]) { say(X.help.first, 0); tray.firstChild.classList.add('glow'); if (!game.items.length) { const s = firstSpot(); if (s) demo = { t: 'tree', to: () => state === 'plan' && s }; } } else if (lv === 1 && !stars[1]) say(X.help.bench, 7); else if (lv === 2 && !stars[2]) say(X.help.hot, 7); else if (home.full > home.d + 20) say(touch ? X.help.pan : X.help.panMouse, 6); else say(X.goal[lv], 5); }
function show(html, act, cls = '') { spec.hidden = true; card.className = cls; card.innerHTML = html; for (const b of card.querySelectorAll('[data-a]')) b.onclick = () => { snd.start(); snd.tap(); act[b.dataset.a](b); }; veil.hidden = false; card.scrollTop = 0; card.querySelector('.big')?.focus({ preventScroll: true }); }
const shut = () => veil.hidden = true, link = ([k, t]) => `<button class="link" data-a="${k}">${t}</button>`, links = (...a) => `<div class="btns">${a.map(link).join('')}</div>`;
function menu() { if (state !== 'plan' && state !== 'play' || game.offer) return; paused = true; letGo(); quiet(); show(`<div class="in mid"><h2>${LEVELS[lv].id}. ${LEVELS[lv].name}</h2><p>${X.goal[lv]}</p><div class="btns"><button class="big" data-a="on">${X.resume}</button></div>${links(['re', X.restart], ['cd', X.albumT.cards], ['lv', X.levels], ['mu', soundWord()])}</div>`, { on: () => { paused = false; shut(); }, re: () => begin(lv), lv: title, cd: () => show(`<div class="in"><div class="deck">${game.tools.map(t => itemCard(t, pic)).join('')}</div>${['drop', 'seat', 'stroller', 'hot'].map(needLine).join('')}<div class="btns"><button class="big" data-a="bk">${X.close}</button></div></div>`, { bk: menu }, 'long'), mu: b => { flipSound(); b.textContent = soundWord(); } }); }
const about = () => show(`<div class="in">${X.about}<div class="btns"><button class="big" data-a="ok">${X.close}</button></div></div>`, { ok: shut }, 'long');
const book = () => show(`<div class="in">${album({ stars, badges, facts: known, all: FACTS, cards: ['tree', 'big', 'bench', 'fountain', 'sail', 'mist', 'cloud'].filter(t => LEVELS.some((L, i) => open(i) && L.tools.includes(t))), pic, names: LEVELS.map(L => L.name) })}<div class="btns"><button class="big" data-a="ok">${X.close}</button></div></div>`, { ok: shut }, 'long');
/** a fact nobody has seen yet, first those that belong to this level; when all are known, one of the oldest */
function newFact() { const fresh = FACTS.filter(f => !known.includes(f.id)), own = fresh.filter(f => f.lv === lv + 1), any = q => q[Math.floor(Math.random() * q.length)], old = known.map(id => FACTS.find(f => f.id === id)).filter(Boolean), f = any(own) || any(fresh) || any(old.slice(0, Math.ceil(old.length / 2))), i = known.indexOf(f.id); if (i >= 0) known.splice(i, 1); known.push(f.id); store.set('facts', known); return f; }
/** the fact lies face down and turns by itself after a moment */
function turnFact(sec) { const f = card.querySelector('.fact'); if (!f) return; const go = () => { if (f.classList.contains('up') || !f.isConnected) return; f.classList.add('up'); snd.flip(); }; f.onclick = () => { snd.start(); go(); }; setTimeout(go, sec * 1000); }
/** half-time: one card out of three */
function halfTime() {
  letGo(); choose(null); quiet(); snd.half(); const g = game, a = chips(g.ahead()); show(`${led(X.pick.head, X.pick.ask)}<div class="in">${a ? `<div class="soon"><b>${X.pick.still}</b>${a}</div>` : ''}<div class="deck three">${g.offer.map((id, k) => `<button class="deal" data-a="${k}" style="animation-delay:${.1 + k * .16}s">${pickCard(id, pic)}</button>`).join('')}</div></div>`, Object.fromEntries(g.offer.map((id, k) => [k, () => take(id)])), 'wide'); g.offer.forEach((_, k) => setTimeout(() => snd.flip(), 160 + k * 160)); for (const b of card.querySelectorAll('.soon button')) b.onclick = null;
  const take = id => {
    if (game !== g || !g.pick(id)) return; const t = { benches: 'bench', bigcloud: 'cloud', fastcloud: 'cloud' }[id] || id, first = !cardOf(t); shut(); snd.bonus(); events(); row(); if (id === 'coins') pay(rig.x, rig.y, rig.z, 12, 150); hud(); const c = cardOf(t); say(X.picked[id], c && t !== 'cloud' ? 7 : 4);
    // what the player just got is easy to find: its card shines until it is used. A thing that is new here also gets the hand that shows how it works
    if (c) { gift = t; c.classList.add('glow'); if (first) { c.classList.add('come'); const s = goodSpot(t), end = now + 8.4; if (s) demo = { t, to: () => state === 'play' && gift === t && now < end && s }; } }
    if (id === 'icecream') for (const q of list) { leaves.burst(q.x, q.y + 4, q.z, 5, ['#ff9fb8', '#fff1cf', '#8fd3a5'], .7); pop(q.x, q.y + 6, q.z, '+45', 'blue'); }
  };
}
function finish(win) {
  state = 'end'; demo = null; letGo(); choose(null); quiet(); $('#dock').hidden = true; signs(); const s = game.stars(), L = LEVELS[lv], G = game, still = () => state === 'end' && game === G;
  if (win) {
    const nb = G.score > best[lv] && best[lv] > 0; fails = 0; stars[lv] = Math.max(stars[lv], s); best[lv] = Math.max(best[lv], G.score); store.set('stars', stars); store.set('best', best); const fact = newFact(), won = fresh(G, { stars, facts: known.length, of: FACTS.length }, badges); badges.push(...won); store.set('badges', badges); snd.win(true); party();
    const top = G.star(); if (top && top.help > 30) { Object.assign(goal, { x: top.x, z: top.z, d: Math.min(goal.d, 120) }); pace = 1.5; setTimeout(() => still() && pop(top.x, top.y + (top.h || 3) + 1, top.z, X.top(Math.round(top.help)), 'gold big'), 900); }
    setTimeout(() => { if (!still()) return; const last = lv === LEVELS.length - 1; show(`${led(L.id, L.name)}<div class="in end"><div class="prize">${cup(s)}<div><small>${X.cup[cupOf(s)]}</small><h2>${G.lost ? X.most(G.done, G.total) : X.all}</h2><p class="score">${X.score} ${G.score.toLocaleString('en')}${nb ? `<em>${X.best}</em>` : ''}</p></div></div>${newBadges(won, .7)}${factCard(fact)}${shares(G.shares())}${last ? `<p>${X.last}</p>` : ''}</div><div class="foot"><div class="btns">${last ? `<button class="big" data-a="cp">${X.copy}</button>` : `<button class="big" data-a="nx">${X.next}</button>`}<button class="link" data-a="re">${X.again}</button><button class="link" data-a="lv">${X.levels}</button></div></div>`, { nx: () => begin(lv + 1), re: () => begin(lv), lv: title, cp: async b => { const t = X.share(stars.filter(v => v === 3).length, stars.filter(v => v).length, G.done); try { await navigator.clipboard.writeText(t); b.textContent = X.copied; } catch { const a = el('textarea'); a.value = t; a.style.cssText = 'width:100%;margin-top:12px;font:inherit;user-select:text'; b.after(a); a.select(); } } }, 'win'); won.forEach((_, k) => setTimeout(() => still() && snd.badge(), 750 + k * 350)); turnFact(1.9 + won.length * .35); }, 2300);
  } else {
    fails++; snd.lose(); const p = hurt.at(-1); if (p) { const q = G.routes[p.r].at(p.d); Object.assign(goal, { x: q.x, z: q.z, d: Math.min(goal.d, 110) }); pace = 1.6; } const tip = why(G), fact = newFact(), won = fresh(G, { stars, facts: known.length, of: FACTS.length }, badges); badges.push(...won); store.set('badges', badges);
    setTimeout(() => { if (!still()) return; show(`<div class="in mid"><h2>${X.lost}</h2><p class="score">${X.most(G.done, G.total)}</p><p class="tip">${tip}</p>${newBadges(won)}${factCard(fact)}<div class="btns"><button class="big" data-a="re">${X.retry}</button>${[['lv', X.levels], ...(fails >= 3 && lv < 4 ? [['sk', X.skip]] : [])].map(link).join('')}</div></div>`, { re: () => begin(lv), lv: title, sk: () => { store.set('skip', Math.max(store.get('skip', 0), lv + 1)); fails = 0; begin(lv + 1); } }, 'lose'); turnFact(1.2); }, 1900);
  }
}
/** leaves and coins fly when a level is won */
function party() { const G = game, K = ['#ffd23a', '#ff7fa8', '#2f86e0', '#8fc255', '#ffffff', '#ff8a2b']; for (const it of G.items) leaves.burst(it.x, it.y + (it.h || 2) * .7, it.z, 5, K, 1.3); for (let i = 0; i < 5; i++) setTimeout(() => { if (game !== G || state !== 'end') return; for (let q = 0; q < 3; q++) { const a = Math.random() * 6.28, r = rig.d * .16 * Math.random(); const x = rig.x + Math.cos(a) * r, z = rig.z + Math.sin(a) * r; leaves.burst(x, F.y(x, z) + 8, z, 14, K, 1.5); } }, i * 340); }
/** one honest hint about what went wrong */
function why(g) {
  if (g.coins >= 10) return X.tip.rich(g.coins); if (g.free || ['fountain', 'sail', 'mist'].some(k => g.stock[k])) return X.tip.gift; if (!said.used) return X.tip.cloud; const n = f => hurt.filter(f).length; if (n(p => p.tire) >= 2) return X.tip.slow; if (n(p => p.dry) >= 2) return X.tip.dry; if (g.done > g.total * .72) return X.tip.save;
  let red = 0, m = 0, hit = 0, trees = 0; for (const r of Object.values(g.routes)) for (let i = 0; i < r.n; i += 3) { m++; if (g.sunAt(r.name, r.s[i]) > .5) red++; } for (const t of g.items) if (t.r) { trees++; const s = g.items; g.items = [t]; let h = 0; for (const r of Object.values(g.routes)) for (let i = 0; i < r.n && !h; i += 2) { const p = r.at(r.s[i]); if (g.built(p.x, p.y + 2, p.z) < .5) h = 1; } g.items = s; hit += h; } return trees && hit < trees * .55 ? X.tip.miss : trees > 5 && !g.avenues ? X.tip.rows : red / m > .4 ? X.tip.bare : X.tip.late;
}

// ---------------------------------------------------------------- choosing and placing
let hold = null, specT = 0, gift = null; const cardOf = t => tray.querySelector(`[data-t=${t}]`), cloudCard = () => cardOf('cloud');
/** the card of a thing, small, above the tray. it: one that already stands on the map */
function explain(t, it, sec = 0) { clearTimeout(specT); if (!t) { spec.hidden = true; return; } spec.innerHTML = itemCard(t, pic, false, it ? `<small>${X.use(it)}</small>` : '') + (it && (state === 'plan' || TOOLS[t].move) ? `<button class="undo">${X.back}</button>` : ''); spec.hidden = false; const u = spec.querySelector('.undo'); if (u) u.onclick = () => { if (game?.take(it)) { snd.tap(); hud(); relight(); } spec.hidden = true; }; if (sec) specT = setTimeout(() => spec.hidden = true, sec * 1000); }
/** move the cloud over the place under the finger (a bit above it, so the finger hides nobody) */
function carry(px, py, lift) { if (!game || state !== 'play' || paused) return; const [x, z] = pick(px, py - (lift ? 58 : 0)); if (!game.steer(x, z)) { said.used = 1; plan.hide(); spec.hidden = true; used('cloud'); } events(); }
function letGo() { if (game) game.drop(); hold = null; if (tool === 'cloud') { drag = null; choose(null); } }
/** mark every place where this thing can stand */
function mark(t) { if (!t || t === 'cloud' || game.lack(t)) { dots.hide(); return; } const P = [], seen = new Set(), off = t === 'mist' ? [0] : t === 'sail' ? [-3, 0, 3] : t === 'bench' || t === 'fountain' ? [-5, -3, 3, 5] : [-11, -8.500, -6, -3.500, 3.500, 6, 8.500, 11]; for (const r of Object.values(game.routes)) for (let i = 1; i < r.n; i += 2) for (const o of off) { const p = r.at(r.s[i], o), k = Math.round(p.x / 2.4) + ',' + Math.round(p.z / 2.4); if (seen.has(k)) continue; seen.add(k); if (!game.why(t, p.x, p.z)) P.push([p.x, F.y(p.x, p.z), p.z]); } dots.set(P, clamp(rig.d / 190, 1, 2.3)); }
/** the shining card has done its job */
function used(t) { cardOf(t)?.classList.remove('glow', 'come'); if (gift === t) gift = null; }
function choose(t, info) { if (t !== tool) mark(t); tool = t; for (const b of tray.children) b.classList.toggle('on', b.dataset.t === t); if (!t) { ghost = null; plan.hide(); relight(); spec.hidden = true; } else if (info) explain(t); canvas.style.cursor = t ? 'none' : 'grab'; }
function clearGhost() { ghost = null; plan.hide(); relight(); }
function grab(e, t) { e.preventDefault(); snd.start(); if (state !== 'plan' && state !== 'play' || paused || game.offer) return; const w = game.lack(t); if (w) { refuse(w, t); if (tool) choose(null); if (state === 'plan') explain(t, null, 5); return; } const was = tool === t; try { e.target.releasePointerCapture(e.pointerId); } catch { } snd.tap(); choose(t); if (state === 'plan') used(t); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, out: false, was, touch: e.pointerType !== 'mouse' }; }
let noT = 0; function refuse(w, t) { snd.no(); if (w === 'coins') { const c = $('#coins'); re(c, 'no'); clearTimeout(noT); noT = setTimeout(() => c.classList.remove('no'), 900); say(X.why.coins(game.price(t) - game.coins), 1.8, true); } else say(X.why[w], 1.8, true); }
const ray = new T.Raycaster(), M2 = new T.Vector2();
function pick(px, py) { ray.setFromCamera(M2.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; let y = F.y(rig.x, rig.z), x = 0, z = 0; for (let i = 0; i < 7; i++) { const t = (y - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; y = F.y(x, z); } return [x, z]; }
const nearest = (x, z) => Object.values(game.routes).map(r => ({ r, ...r.near(x, z) })).sort((a, b) => a.d - b.d)[0];
/** a little help for fingers: move to the nearest spot that works */
function snap(t, x, z) { if (t === 'mist') { const q = nearest(x, z); if (q.d < 6) { const p = q.r.at(q.s); x = p.x; z = p.z; } } const w = game.why(t, x, z); if (!w || ['coins', 'none', 'stock', 'wait'].includes(w)) return [x, z, w]; for (const r of [.8, 1.6, 2.4, 3.2]) for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, X1 = x + Math.cos(a) * r, Z1 = z + Math.sin(a) * r; if (!game.why(t, X1, Z1)) return [X1, Z1, '']; } return [x, z, w]; }
const dark = (x, z, s) => { const y = F.y(x, z) + 1.8; return F.open(x, y, z, s) < .5 || game.built(x, y, z, s) < .5; };
function hover(px, py, lift) {
  if (!tool || !game) return; spec.hidden = true; if (tool === 'cloud') { const [x, z] = pick(px, py); plan.disc(x, z, game.cloudR, false); return; } const [a, b] = pick(px, py - (lift ? 58 : 0)), [x, z, no] = snap(tool, a, b), t = tool, D = TOOLS[t], q = nearest(x, z), p = q.r.at(q.s); ghost = { t, x, z, y: F.y(x, z), no, h: D.h || 0, r: D.r && isTree(t) ? D.r : 0, w: D.w, d: D.d, dir: t === 'sail' || t === 'mist' ? p.dir : Math.atan2(p.x - x, p.z - z) }; const end = sun(game.L.to);
  if (t === 'tree') ghost.av = !no && game.rowAt(x, z) >= RULE.row; if (isTree(t) || t === 'sail') { ghost.m = no ? null : game.gain(t, x, z, ghost.dir); plan.show(ghost, game.s, end, !!no); } else { ghost.shade = t === 'mist' ? null : [dark(x, z, game.s), dark(x, z, end)]; plan.disc(x, z, t === 'mist' ? D.r : 2.6, !!no); } relight();
}
function place() {
  if (!ghost) return; const { t, x, z, m } = ghost, w = game.put(t, x, z); clearGhost(); if (w) { refuse(w, t); return; } events(); hud(); relight(); if (gift !== t || !(t === 'bench' ? game.free : game.stock[t])) used(t); if (!demo || demo.t === t || lv === 0) demo = null; if (hint.textContent === X.help.gift && !tray.querySelector('.gift') || Object.values(X.picked).includes(hint.textContent)) quiet(); if (game.lack(t)) choose(null); else mark(t); const none = m && Math.max(...m) < 2;
  if (state === 'plan' && lv === 0 && !stars[0]) { if (!none) $('#go').classList.add('glow'); say(none ? X.help.off : game.coins < 5 ? X.help.broke : X.help.blue, 0); } else if (none) once('off', state === 'plan' ? X.help.off : X.help.offLate, 4); else if (state === 'plan' && lv >= 1 && m) once('move', X.help.move, 6);
}
/** which of the player's things is under the finger? */
function under(px, py) { let b = null, d = 1e9; for (const i of game.items) { const small = i.t in { bench: 1, fountain: 1, mist: 1 } ? far(i.t) : 1, h = ({ bench: 1.6, fountain: 5, mist: 4.6 }[i.t] || i.h) * small, r = ({ bench: 1.7, fountain: 1.4, mist: 2.4, sail: 4.5 }[i.t] || i.r) * small, [x0, y0] = toScreen(i.x, i.y, i.z), [x1, y1] = toScreen(i.x, i.y + h, i.z), u = clamp(((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2 || 1), 0, 1), e = Math.hypot(px - x0 - (x1 - x0) * u, py - y0 - (y1 - y0) * u), m = Math.max(20, toScreen(i.x + Math.cos(rig.az) * r, i.y, i.z - Math.sin(rig.az) * r)[0] - x0); if (e < m && e < d) { d = e; b = i; } } return b; }
const ptr = new Map(); let pinch = 0; const busy = () => state !== 'plan' && state !== 'play' || paused || game?.offer;
canvas.addEventListener('pointerdown', e => {
  snd.start(); try { canvas.setPointerCapture(e.pointerId); } catch { } spec.hidden = spec.hidden || !tool; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: false }); pinch = 0; if (busy()) return; if (tool === 'cloud') { hold = e.pointerId; carry(e.clientX, e.clientY, e.pointerType !== 'mouse'); return; }
  const it = !tool && ptr.size === 1 && under(e.clientX, e.clientY); if (it && (state === 'plan' || TOOLS[it.t].move)) { ptr.delete(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, out: false, was: false, touch: e.pointerType !== 'mouse', from: it }; return; } if (it) ptr.get(e.pointerId).it = it; if (tool && ptr.size === 1 && e.pointerType !== 'mouse') hover(e.clientX, e.clientY, false);
});
addEventListener('pointermove', e => {
  if (drag && e.pointerId === drag.id) { const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('#tray'); if (!drag.out && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 14 && !over) { drag.out = true; spec.hidden = true; if (drag.from) { if (!game.take(drag.from)) { drag = null; return; } choose(drag.from.t); hud(); } } if (drag.out && tool === 'cloud') { over ? game.drop() : carry(e.clientX, e.clientY, drag.touch); return; } if (drag.out) over ? clearGhost() : hover(e.clientX, e.clientY, drag.touch); return; }
  if (e.pointerId === hold) { carry(e.clientX, e.clientY, e.pointerType !== 'mouse'); return; } const p = ptr.get(e.pointerId); if (!p) { if (tool && e.pointerType === 'mouse') { if (e.target === canvas) hover(e.clientX, e.clientY, false); else if (ghost) clearGhost(); } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 9) p.far = true; if (state !== 'title' && state !== 'end') { if (ptr.size === 1 && p.far) { if (tool && e.pointerType !== 'mouse' && ghost) clearGhost(); slide(dx, dy); } else if (ptr.size === 2) { const [a, b] = [...ptr.values()]; p.x = e.clientX; p.y = e.clientY; const l = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / l); pinch = l; slide(dx / 2, dy / 2); } } p.x = e.clientX; p.y = e.clientY;
});
function slide(dx, dy) { const m = 2 * rig.d * Math.tan(15 * rad) / innerHeight, u = -dx * m, v = -dy * m / Math.sin(rig.p); goal.x = clamp(goal.x + u * Math.cos(rig.az) + v * Math.sin(rig.az), home.x - 110, home.x + 110); goal.z = clamp(goal.z - u * Math.sin(rig.az) + v * Math.cos(rig.az), home.z - 110, home.z + 110); pace = 14; }
function zoom(f) { goal.d = clamp(goal.d * f, 60, Math.max(home.full, home.d) * 1.12); pace = 12; }
const lift = e => {
  const cancel = e.type === 'pointercancel'; if (e.pointerId === hold) { ptr.delete(e.pointerId); letGo(); return; }
  if (drag && e.pointerId === drag.id) {
    const d = drag, old = d.from; drag = null; if (!d.out) { if (old) { snd.tap(); explain(old.t, old); } else if (d.was) choose(null); else explain(tool); return; } if (tool === 'cloud') { letGo(); return; }
    const w = cancel ? 'far' : ghost ? ghost.no : 'tray'; if (!old && !cancel && ghost) place(); else if (old && w !== 'tray') { const spot = !w && ghost; if (!spot || game.why(old.t, spot.x, spot.z)) { restore(old, old.x, old.z); if (!cancel) refuse(w || 'tree', old.t); } else restore(old, spot.x, spot.z); events(); } choose(null); hud(); if (old && w === 'tray') { snd.tap(); quiet(); if (state === 'plan' && !game.items.length) { $('#go').classList.remove('glow'); if (lv === 0) firstHint(); } } return;
  }
  const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (!p || p.far || cancel || performance.now() - p.t > 700) { if (tool && e.pointerType !== 'mouse' && ghost) clearGhost(); return; } if (busy()) return;
  if (p.it) { snd.tap(); explain(p.it.t, p.it, 7); } else if (tool) { hover(e.clientX, e.clientY, false); place(); }
};
/** put a moved thing down again: it keeps its history and costs nothing */
function restore(it, x, z) { if (it.t in game.stock) game.stock[it.t]--; else { game.coins -= it.paid; if (it.t === 'bench' && !it.paid) game.free--; } game.n.things++; if (isTree(it.t)) game.n.trees++; if (it.t === 'big') game.n.big++; game.put(it.t, x, z, it); }
addEventListener('pointerup', lift); addEventListener('pointercancel', lift); canvas.addEventListener('wheel', e => { e.preventDefault(); if (state === 'plan' || state === 'play') zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(n, e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.closest?.('button,a,textarea') && (e.key === 'Enter' || e.key === ' ')) return; if (state !== 'plan' && state !== 'play' || game.offer) return; const k = +e.key; if (k && game.tools[k - 1] && !paused) { const t = game.tools[k - 1]; if (tool === t) choose(null); else { const w = game.lack(t); if (w) refuse(w, t); else { snd.tap(); choose(t, true); } } } else if (e.key === ' ') { e.preventDefault(); state === 'plan' ? go() : paused ? (paused = false, shut()) : menu(); } else if (e.key === 'Escape') { tool ? choose(null) : paused ? (paused = false, shut()) : menu(); } else { const a = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (a) { slide(...a); pace = 6; } } });
function go() { if (state !== 'plan') return; snd.start(); if (!drag) choose(null); state = 'play'; game.go(); $('#go').hidden = true; $('#coming').hidden = true; spec.hidden = true; snd.go(); quiet(); $('#go').classList.remove('glow'); lesson = lv === 0 && !stars[0] ? 1 : 0; if (!lesson && tray.querySelector('.gift')) once('gift', X.help.gift, 5); hud(); }
/** the first round explains itself while people walk */
let lesson = 0; function teach() { if (lesson === 1 && game.t > 1.2) { lesson = 2; once('bar', X.help.bar, 5.5); } else if (lesson === 2 && game.t > 6.5) { lesson = 0; const b = cloudCard(); b.hidden = false; if (!said.used) { if (!drag) choose(null); b.classList.add('glow'); snd.star(0); say(X.help.cloud, 9); demo = { t: 'cloud', to: () => { if (said.used || state !== 'play') return null; const q = list.filter(q => q.p.st === 'walk' && q.p.sun > .5).sort((a, b) => b.p.heat - a.p.heat)[0]; return q && !game.lack('cloud') ? [q.x, q.z] : null; } }; } } }
$('#go').onclick = go; $('#play').onclick = () => { snd.start(); snd.tap(); begin(lv); }; $('#info').onclick = () => { snd.tap(); about(); }; $('#book').onclick = () => { snd.tap(); book(); }; $('#mute').onclick = () => { flipSound(); muteText(); }; $('#pause').onclick = () => { snd.tap(); menu(); }; $('#fast').onclick = () => { speed = speed === 1 ? 2 : 1; $('#fast').setAttribute('aria-pressed', speed === 2); snd.tap(); };
for (const n of ['pointerup', 'click', 'touchend']) addEventListener(n, () => snd.start(), { passive: true }); addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) menu(); snd.sleep(document.hidden); });

// ---------------------------------------------------------------- what happens in a round
/** colours of the walk: sun, shade, avenue, sail. The thing in the player's hand counts already */
function relight() { if (!game) return; const g = game, it = ghost && !ghost.no && (ghost.r || ghost.t === 'sail') ? ghost : null; if (it) g.items.push(it); walks.update((k, i) => { const c = g.city(k, i, 0), a = g.routes[k].a, b = g.built(a[i * 4], a[i * 4 + 2] + RULE.eye, a[i * 4 + 1]), by = b < .5 ? g.by : null; return by?.av ? [b, 1] : c < .5 ? [c, 0] : by ? [b, by.t === 'sail' ? 2 : 0] : [c, 0]; }); if (it) g.items.pop(); }
function events() {
  const g = game; for (const e of g.ev) {
    const q = e.p && g.routes[e.p.r].at(e.p.d, e.p.o), it = e.it;
    if (e.e === 'put') { it.at = now; leaves.burst(it.x, it.y + .5, it.z, isTree(it.t) ? 10 : 0, ['#8fc255', '#b8dc72', '#8a6a48']); it.t === 'bench' ? snd.bench() : isTree(it.t) ? snd.plant(it.t === 'big') : snd[it.t](); snd.buzz(12); if (!e.again && it.paid) pop(it.x, it.y + 1, it.z, '−' + it.paid + coin); if (it.t === 'mist') mist.puff(it.x, it.y + 3.6, it.z, 10); }
    else if (e.e === 'avenue') { snd.avenue(); for (const t of e.its) leaves.burst(t.x, t.y + 5, t.z, 7, ['#ffd23f', '#ff7fa8', '#ffffff', '#8fc255']); const t = e.its.at(-1); pop(t.x, t.y + 9, t.z, svg('leaf') + ' Avenue', 'green big'); once('avenue', X.help.avenue, 5); }
    else if (e.e === 'help') pop(it.x, it.y + (it.h || 5), it.z, svg(it.t === 'sail' ? 'sail' : 'leaf') + '+' + e.v, it.av ? 'green small' : 'blue small');
    else if (e.e === 'drink') { pop(q.x, q.y + 6, q.z, svg('drop') + (e.v ? '+' + e.v : ''), 'blue'); snd.drink(); leaves.burst(it.x, it.y + 2.4, it.z, 6, ['#a9e2ff', '#ffffff', '#6cc4ff'], .5); }
    else if (e.e === 'mist') { pop(q.x, q.y + 6, q.z, svg('drop') + (e.v ? '+' + e.v : ''), e.weak ? 'blue small' : 'blue'); snd.spray(); mist.puff(it.x, it.y + 3.6 * far('mist'), it.z, 5, 1.6, far('mist')); } else if (e.e === 'empty') { pop(it.x, it.y + 5, it.z, 'empty', 'small'); once('empty', X.help.empty, 4); } else if (e.e === 'longline') once('longline', X.help.longline, 4);
    else if (e.e === 'veh') snd.bell(); else if (e.e === 'half') halfTime();
    else if (e.e === 'cloud') snd.cloud(); else if (e.e === 'cloudout') { snd.puff(); letGo(); if (lv === 0) once('refill', X.help.refill, 4); } else if (e.e === 'cloudfull') { const b = cloudCard(); if (b) re(b, 'ready'); }
    else if (e.e === 'pay') { pay(q.x, q.y + 4, q.z, 1); if (lv === 0 && said.refill && hint.hidden) once('pays', X.help.pays, 5); }
    else if (e.e === 'home') { const h = g.routes[e.p.r].at(1e4, e.p.o); gone.push({ p: e.p, q: h, t: 0, bus: g.L.end[e.p.r] === 'bus' }); if (e.c) pay(h.x, h.y + 4, h.z, e.c); if (e.bonus) { snd.bonus(); pop(h.x, h.y + 9, h.z, X.row(g.row, RULE.bonus) + coin, 'gold big'); } }
    else if (e.e === 'warn') { if (now - lastWarn > 1.2) { snd.warn(); lastWarn = now; } }
    else if (e.e === 'down') { hurt.push(e.p); snd.down(); snd.buzz([60, 50, 110]); shake = .5; re($('#flash'), 'on'); re($('#hearts'), 'hit'); if (g.hearts > 0) say(X.gave(X.who[e.p.k], g.hearts), 3, true); }
    else if (e.e === 'sit') { snd.sit(); pop(it.x, it.y + 5, it.z, svg('seat'), 'small'); }
    else if (e.e === 'hotbench') { pop(it.x, it.y + 4, it.z, svg('hot') + ' sun', 'red small'); once('hotbench', X.help.hotbench, 5); } else if (e.e === 'full') once('full', X.help.full, 4);
    else if (e.e === 'end') { g.ev.length = 0; finish(e.win); return; }
  } g.ev.length = 0;
}
const list = [], order = []; let big = 1;                // people and small things are drawn bigger when the camera is far away
function people(dt) {
  list.length = order.length = 0; crowd.begin(); bars.begin(); rings.begin(); things.begin(); if (!game) { crowd.end(); bars.end(0, 0); rings.end(); return; } big = innerWidth < innerHeight ? clamp(rig.d / 165, 1, 2) : clamp(rig.d / 200, 1, 1.75);
  for (const p of game.people) {
    let q, pose = 0, still = p.st !== 'walk'; if (p.st === 'sit') { const b = p.seat.it, o = (p.seat.n ? 1 : -1) * 1.15 * big; q = { x: b.x + o * Math.cos(b.dir) + Math.sin(b.dir) * .25 * big, z: b.z - o * Math.sin(b.dir) + Math.cos(b.dir) * .25 * big, y: b.y, dir: b.dir, kind: 0 }; pose = 1; } else { const slot = p.st === 'line' ? Math.max(0, p.tap.q.indexOf(p)) : 0; q = game.routes[p.r].at(Math.max(0, p.d - slot * 2.1 * big), p.o); if (p.st === 'line' && !slot) { const f = p.tap; q.dir = Math.atan2(f.x - q.x, f.z - q.z); const l = Math.hypot(f.x - q.x, f.z - q.z), k = clamp((l - 1.9 * big) / (l || 1), 0, 1); q.x += (f.x - q.x) * k; q.z += (f.z - q.z) * k; } if (p.st === 'down') pose = 2; }
    const f = p.heat > RULE.danger ? .72 : p.heat > RULE.tired ? .88 : 1; p.ph = (p.ph || p.id) + (!still && !paused ? p.v * f * dt * 1.9 / big : 0); const s = clamp((game.t - p.born) * 3, .05, 1) * big, tall = (p.k === 'kid' ? .72 : 1) * s; crowd.put(p.k, p.id, q.x, q.y + .05, q.z, q.dir, p.ph, still ? 0 : 1, pose, p.heat / 100, s); if (p.brolly && pose === 0) things.brolly(q.x, q.y, q.z, q.dir, s, BROLLY[p.id % BROLLY.length]);
    if (p.st !== 'down') order.push([p.heat, q.x, q.y + (p.brolly && !pose ? 5.6 : 3.95) * tall, q.z, p.sun <= .5 || p.st === 'sit' ? 1 : 0, (p.dry ? 1 : 0) + (p.tire ? 2 : 0), clamp((game.t - p.born) * 3, 0, 1)]); if (pose === 0) rings.put(q.x, q.y, q.z, s, p.heat > RULE.danger ? 2 : p.sun <= .5 ? 3 : p.heat > RULE.tired ? 1 : 0); list.push({ x: q.x, y: q.y, z: q.z, kind: q.kind, p });
  }
  order.sort((a, b) => a[0] - b[0]); const sz = innerWidth < 700 ? 1 : 1.12; for (const [h, x, y, z, b, n, a] of order) bars.put(x, y, z, 1 - h / 100, b, n, a, sz);         // the weakest last, so that they lie on top
  for (const g of gone) { g.t += dt; const wait = g.bus ? 9 : .25, out = g.bus && g.t > .8 && traffic.busAt(g.q.x, g.q.z); if (out) g.t = Math.max(g.t, wait); const s = clamp(1 - (g.t - wait) / .45, 0, 1), side = g.bus ? ((g.p.id * 7) % 5 - 2) * 1.5 : 0; if (s <= 0) { g.x = 1; continue; } crowd.put(g.p.k, g.p.id, g.q.x + Math.sin(g.q.dir) * side * .3, g.q.y + .05, g.q.z + side, g.q.dir + 1.2, 0, 0, 0, g.p.heat / 100 * Math.max(0, 1 - g.t / 3), s * big); } if (gone.some(g => g.x)) gone = gone.filter(g => !g.x);
  crowd.end(); bars.end(2 * Math.tan(15 * rad) / innerHeight, now); rings.end();
}
let mistT = 0; const far = t => t === 'mist' ? Math.min(big, 1.5) : big; function built(dt) { if (game) { mistT += dt; const spray = mistT > .13; if (spray) mistT = 0; for (const i of game.items) { things.put(i, now - (i.at ?? -9), false, far(i.t)); if (spray && i.t === 'mist' && i.load >= 1) mist.puff(i.x, i.y + 3.7 * far('mist'), i.z, 1, 1, far('mist')); } if (ghost && tool) things.put({ ...ghost, id: 0 }, 9, !!ghost.no, far(tool)); } things.end(); mist.step(dt); }
function sky(dt) {
  const c = cloud, g = game?.cloud; if (g) { c.x = g.x; c.z = g.z; } c.k = clamp((c.k || 0) + (g ? dt * 5 : -dt * 3.2), 0, 1); c.G.visible = c.d.visible = c.k > 0 && !!game; if (!c.G.visible) return;
  const y = F.y(c.x, c.z), e = game.puff, s = g ? .62 + .38 * clamp(e / 2.5, 0, 1) : c.s, w = game.cloudR / TOOLS.cloud.r; c.s = s; const wob = g && e < 1.6 ? .06 * Math.sin(now * 26) : 0; c.G.position.set(c.x - Math.sin(rig.az) * 4, y + 30 + (1 - c.k) * 9, c.z - Math.cos(rig.az) * 4); c.G.rotation.y = rig.az; c.G.scale.setScalar(.8 * w * (s + wob) * (.5 + .5 * c.k)); c.m.opacity = .74 * c.k; c.d.position.set(c.x, y + .5, c.z); c.d.scale.setScalar(game.cloudR * (.7 + .3 * c.k)); c.d.material.opacity = .36 * c.k;
}

// ---------------------------------------------------------------- signs over the map
/** a hand that shows the very first drags: demo = {t: tool, to: () => place on the map or null} */
let demo = null; const hand = el('div', '', '<img alt=""><svg viewBox="0 0 48 60"><path d="M13 9a5 5 0 0 1 10 0v15c3-1.500 6.500-.500 7.500 1.500 3-1 6 0 7 2.200 3-.600 5.500 1 5.500 4.300V42c0 8-5 14-13 14h-4c-5 0-8-2-10.500-5.500L6 38.500c-1.500-2.200-.800-4.500 1-5.600 1.700-1 3.800-.600 5.200 1L13 35z"/></svg>'); hand.id = 'hand'; hand.hidden = true; document.body.append(hand);
function point() {
  const c = demo && !paused && !drag && !tool && game && veil.hidden && cardOf(demo.t), p = c && !c.hidden && demo.to(); if (!p) { if (!hand.hidden) { hand.hidden = true; if (!ghost) plan.hide(); } return; }
  if (hand.hidden) { hand.hidden = false; demo.at = now; hand.firstChild.src = pic[demo.t]; } const [x, z] = p, r = c.getBoundingClientRect(), [bx, by] = toScreen(x, F.y(x, z), z), u = ((now - demo.at) % 2.8) / 2.8, k = clamp((u - .16) / .42, 0, 1), e = k * k * (3 - 2 * k), ax = r.left + r.width / 2, ay = r.top + r.height * .42, hold = u > .1 && u < .8;
  plan.disc(x, z, demo.t === 'cloud' ? TOOLS.cloud.r * .5 : 2.3 + .35 * Math.sin(now * 6), false); hand.style.transform = `translate(${lerp(ax, bx, e)}px,${lerp(ay, by + (touch ? 58 : 0), e) - Math.sin(e * Math.PI) * 22}px)`; hand.style.opacity = clamp(u / .07, 0, 1) * clamp((1 - u) / .1, 0, 1); hand.className = hold ? 'on' : '';
}
/** the best free spot for the first tree */
function firstSpot() { let b = null, m = 0; for (const r of Object.values(game.routes)) for (let s = r.len * .25; s < r.len * .75; s += 3) for (const o of [-5, -3.6, -2.4, 2.4, 3.6, 5]) { const q = r.at(s, o), g = game.gain('tree', q.x, q.z)[0]; if (g > m && !game.why('tree', q.x, q.z)) { m = g; b = [q.x, q.z]; } } return b; }
/** a good free place for a thing from half-time: in the sun, not at the very end of a walk, and on the screen */
function goodSpot(t) {
  let b = null, m = 0; const wide = innerWidth > 700; for (const r of Object.values(game.routes)) for (let s = r.len * .2; s < r.len * .85; s += 3) for (const o of t === 'fountain' ? [-4, -2.6, 2.6, 4] : [0]) {
    const q = r.at(s, o); if (game.why(t, q.x, q.z)) continue; const [x, y] = toScreen(q.x, q.y, q.z); if (x < 40 || x > innerWidth - 40 || y < 130 || y > innerHeight - (wide ? 210 : 240)) continue;
    const v = (t === 'sail' ? .1 + game.gain(t, q.x, q.z).reduce((a, c) => a + c) : game.sunAt(r.name, s) > .5 ? 2 : .5) * (1.3 - Math.abs(s / r.len - .5)); if (v > m) { m = v; b = [q.x, q.z]; }
  } return b;
}
/** signs at both ends of every walk: who comes next, and where they are going */
let posts = []; function signs() {
  for (const p of posts) p.e.remove(); posts = []; if (!game || state === 'title' || state === 'end') return; const E = {}; for (const [k, r] of Object.entries(game.routes)) {
    const a = el('button', 'from'), s = r.at(0), t = r.at(1e4), id = game.L.end[k]; a.onclick = () => { snd.tap(); const w = coming(k); if (w.length) say((game.plan ? X.now : X.nextUp) + ': ' + w.map(p => X.who[p.k] + (p.dry ? ` (${X.need.drop[0].toLowerCase()})` : WHO[p.k].sit ? ` (${X.need.seat[0].toLowerCase()})` : '')).join(', '), 6); }; posts.push({ e: a, k, p: s, dy: 6 }); floatBox.append(a); const key = Math.round(t.x / 6) + '_' + Math.round(t.z / 6); if (E[key]) continue; E[key] = 1; const b = el('div', 'to', svg(id === 'home' ? 'house' : 'check') + X.end[id]), twin = Object.values(game.routes).some(q => Math.hypot(q.at(0).x - t.x, q.at(0).z - t.z) < 14); posts.push({ e: b, p: t, dy: 6, up: twin ? 40 : 0 }); floatBox.append(b);
  }
}
const coming = k => { const f = game.queue.find(q => q.r === k); return f ? game.queue.filter(q => q.r === k && q.w === f.w) : []; };
let postT = 0; function drawSigns() {
  if (!posts.length) return; const fill = now - postT > .2; if (fill) postT = now; const H = innerHeight, top = innerWidth < 700 ? 66 : 74, bot = state === 'plan' ? 190 : 128; for (const o of posts) {
    if (o.k && fill) { const w = coming(o.k), s = w.length ? w.slice(0, 4).map(p => `<span><img src="${pic[p.k]}" alt="">${p.dry ? svg('drop') : WHO[p.k].sit ? svg('seat') : ''}</span>`).join('') + (w.length > 4 ? `<em>+${w.length - 4}</em>` : '') : '', c = !w.length ? '' : game.plan ? X.now : Math.max(0, Math.ceil(w[0].t - game.t)) + ' s'; if (o.s !== s + c) { o.s = s + c; o.e.innerHTML = `<b>${c}</b>${s}`; o.e.hidden = !w.length; } o.e.classList.toggle('soon', !game.plan && w.length > 0 && w[0].t - game.t < 3); }
    const [a, b] = toScreen(o.p.x, o.p.y + o.dy, o.p.z), w = o.w ||= o.e.offsetWidth || 60; if (fill) o.w = o.e.offsetWidth; const y = clamp(b - 34, top + (o.up || 0), H - bot - 34) - (o.up || 0); o.e.style.transform = `translate(${clamp(a - w / 2, 6, innerWidth - w - (innerWidth < 700 && y < 116 ? 58 : 6))}px,${y}px)`;
  }
}
const edges = [], tags = [el('div', 'at'), el('div', 'at yel')]; for (const t of tags) { t.hidden = true; floatBox.append(t); }
const tagAt = (i, x, y, txt, cls = '') => { const t = tags[i]; t.hidden = false; t.className = 'at ' + (i ? 'yel ' : '') + cls; t.style.left = clamp(x, 70, innerWidth - 70) + 'px'; t.style.top = clamp(y, 70, innerHeight - 110) + 'px'; if (t.v !== txt) t.textContent = t.v = txt; };
function overlay() {
  point(); drawSigns(); tags[0].hidden = tags[1].hidden = true;
  if (ghost && tool && game) { const g = ghost, [a, b] = toScreen(g.x, g.y + (g.h || 4) + 2, g.z), end = clock(game.L.to); if (g.no && g.no !== 'coins') tagAt(0, a, b - 14, X.why[g.no], 'bad'); else if (g.m) { const w = X.m(g.m[0], g.m[1], end); tagAt(0, a, b - 14, g.av ? X.av : Math.max(...g.m) < 1 ? X.none : w[0], g.av ? 'grn' : ''); if (plan.c1 && !g.av) { const [x, z] = plan.c1, [c, d] = toScreen(x, F.y(x, z), z); tagAt(1, c, d + 26, w[1]); } } else if (g.shade) { const [s, e] = g.shade; tagAt(0, a, b - 14, s && e ? 'shade all the time' : s ? 'sun at ' + end : e ? 'shade at ' + end : 'in the sun', s && e ? 'grn' : s || e ? '' : 'bad'); } }
  let n = 0; if (state === 'play') { const L = list.filter(q => q.p.st !== 'down' && q.p.heat > RULE.tired - 5).sort((a, b) => b.p.heat - a.p.heat); for (const q of L) { const [a, b] = toScreen(q.x, q.y + 2, q.z), m = 32; if (a > 4 && a < innerWidth - 4 && b > 60 && b < innerHeight - 60) continue; let e = edges[n]; if (!e) { e = edges[n] = el('button', 'edge', '<img alt="">'); floatBox.append(e); e.onclick = () => { Object.assign(goal, { x: e.q.x, z: e.q.z, d: Math.min(goal.d, 150) }); pace = 4; snd.tap(); }; } e.q = q; const x = clamp(a, m, innerWidth - m), y = clamp(b, 110, innerHeight - 160); e.hidden = false; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.setProperty('--a', Math.atan2(b - y, a - x) + 'rad'); e.classList.toggle('mild', q.p.heat < RULE.danger); if (e.k !== q.p.k) { e.k = q.p.k; e.firstChild.src = pic[q.p.k]; } if (++n > 4) break; } } for (let i = n; i < edges.length; i++) edges[i].hidden = true;
}
// ---------------------------------------------------------------- the loop
let last = performance.now(), slow = 0, cnt = 0, acc = 0, shT = 0; const WARM = new T.Color('#ffcf8a'), DAY = new T.Color('#fff0d4');
function frame(t) { requestAnimationFrame(frame); const real = (t - last) / 1000; last = t; step(Math.min(.05, Math.max(0, real)), real); }
function step(dt, real) {
  now += dt; time.value = now; const run = paused || game?.offer ? 0 : dt * (state === 'play' ? speed : 1);
  if (game && !paused && (state === 'plan' || state === 'play')) { for (let i = 0; i < (state === 'play' ? speed : 1); i++) { game.tick(dt); events(); if (state === 'end' || game.offer) break; } sunNow = game.s; acc += dt; if (acc > .16) { acc = 0; relight(); hud(); if (lesson && state === 'play') teach(); } }
  if (state === 'title') { goal.az = 2.55 + Math.sin(now * .05) * .5; sunNow = sun(10.5 + (now * .16) % 8.3); }
  const k = 1 - Math.exp(-dt * pace); for (const q of ['x', 'z', 'd', 'p']) rig[q] += (goal[q] - rig[q]) * k; let da = (goal.az - rig.az) % 6.2832; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; rig.az += da * k; rig.y += (F.y(rig.x, rig.z) - rig.y) * Math.min(1, dt * 5);
  aim(cam, rig); if (shake > 0) { shake -= dt; const a = shake * 2.4; cam.position.x += Math.sin(now * 71) * a; cam.position.y += Math.cos(now * 83) * a; cam.updateMatrixWorld(); }
  key.position.set(key.target.position.x + sunNow.x * 380, key.target.position.y + sunNow.y * 380, key.target.position.z + sunNow.z * 380); key.color.copy(DAY).lerp(WARM, clamp((.62 - sunNow.y) * 2.2, 0, .75)); S.fog.near = rig.d + 120; S.fog.far = rig.d + 640;
  people(run); traffic.step(run, game ? game.t : 0, list, { x: rig.x, z: rig.z, r: rig.d * .75 + 40 }); walks.t.value += run; walks.a.value = state === 'plan' ? 1 : state === 'play' ? .86 : .35; built(dt); sky(run); leaves.step(dt); shT += dt; if (shT > (ghost ? .03 : light ? .06 : .045)) { shT = 0; R.shadowMap.needsUpdate = true; } overlay(); if (want >= 0) quality(want); R.render(S, cam);
  if (real != null && real < .5) { slow += real; if (++cnt >= 60) { const ms = slow / cnt * 1000; slow = cnt = 0; judge(ms); } }
}
// keep it smooth: first fewer pixels, then smaller shadows. want: the step to take before the next picture
const FULL = { dpr, sh: key.shadow.mapSize.x }, STEPS = [[1, 1], [.82, 1], [.67, 1], [.67, .5], [.55, .5], [.55, .25]], LOW = STEPS.length - 1, sharp = k => Math.max(Math.min(.85, FULL.dpr), FULL.dpr * STEPS[k][0]); let ql = 0, want = -1, top = null, late = 0, settled = false;
/** only right before a picture is drawn: a new size empties the canvas, and an empty canvas on the screen is a flash */
function quality(k) { ql = k; want = -1; if (dpr !== sharp(k)) { dpr = sharp(k); R.setPixelRatio(dpr); R.setSize(innerWidth, innerHeight, false); } const n = Math.max(1024, FULL.sh * STEPS[k][1]); if (key.shadow.mapSize.x !== n) { key.shadow.mapSize.setScalar(n); key.shadow.map?.dispose(); key.shadow.map = null; R.shadowMap.needsUpdate = true; } }
const gl = R.getContext(), dot = new Uint8Array(4), drawn = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);          // waits until the graphics chip has finished
const alone = () => { drawn(); const t = performance.now(); R.render(S, cam); drawn(); return performance.now() - t; };
/** ms: time from picture to picture. Too long twice in a row: go to the step that should be fast enough. If that was no faster, go back and leave it. Nothing changes when the drawing alone is quick: a phone that saves power shows 30 pictures a second, no matter how blurry they are */
function judge(ms) {
  if (settled) return; if (ms <= 26) { top = null; late = 0; return; } if (!top && ++late < 2) return; /* once can be anything */ if (top && ms > top.ms * .92) { want = top.k; settled = true; return; } if (ql === LOW) { settled = true; return; } if (!top && Math.min(alone(), alone()) < ms * .75) return;
  const k = STEPS.findIndex((_, i) => i > ql && ms * (.15 + .85 * (sharp(i) / sharp(ql)) ** 2) < 20); top = { ms, k: ql }; want = k < 0 ? LOW : k;
}
/** ms the chip needs for one picture at the moment, without the first two and the slowest */
async function timed() { const q = [], t0 = performance.now(); for (let i = 0; i < 9 && (i < 5 || performance.now() - t0 < 900); i++) { await wait(0); drawn(); const t = performance.now(); step(.016); drawn(); if (i > 1) q.push(performance.now() - t); } q.sort((a, b) => a - b).pop(); return q.reduce((a, b) => a + b) / q.length; }
/** while the loading page still covers everything: is full quality fast enough here? If not, try the lowest step and take the best one in between. So nothing has to change once the game is on the screen */
async function tune() { const a = await timed(); if (a < 20) return; want = LOW; const b = await timed(), px = k => sharp(k) ** 2, k = STEPS.findIndex((_, i) => b + (a - b) * (px(i) - px(LOW)) / (px(0) - px(LOW)) < 22); want = b > a * .9 ? 0 : k < 0 ? LOW : k; }
await next(.98, 'Almost there', 5); S.background = SKY; S.fog = new T.Fog(SKY, 330, 900); size(); Object.assign(rig, goal, { az: 2.55 }); title(); walks.set({ x: Object.values(routes)[0] }); await Promise.race([R.compileAsync(S, cam).catch(() => { }), wait(8000)]); walks.set({}); /* all materials now, so that nothing stops for a second later */ R.shadowMap.needsUpdate = true; step(0); await tune(); step(0); bar.done(); last = performance.now(); requestAnimationFrame(frame);
if (Q.has('l')) begin(clamp(+Q.get('l') - 1, 0, 4));
window.p35 = { get game() { return game; }, get state() { return state; }, step, begin, go, title, rig, goal, traffic, R, F, routes, LEVELS, choose, hover, place, finish, book, halfTime, pic, S, cam, stars, snd, list, VIEW, fit, size, quality: (k, done = true) => { if (k != null) { want = k; settled = done; top = null; slow = cnt = 0; } return { ql, dpr, sh: key.shadow.mapSize.x, settled, top }; } };

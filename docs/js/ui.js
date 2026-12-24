// Pieces of the interface as HTML text: cards, chips, cups, the album.
import { TOOLS, RULE } from './sim.js?v=9b4532af';
import { svg } from './sprites.js?v=9b4532af';
import { T as X } from './text.js?v=9b4532af';
import { BADGES } from './badges.js?v=9b4532af';

export const coin = '<i class="coin"></i>', cupOf = s => ['', 'bronze', 'silver', 'gold'][s], cup = (s, c = '') => s ? `<i class="cup ${cupOf(s)} ${c}"></i>` : `<i class="cup none ${c}"></i>`;
const price = t => t === 'cloud' ? '' : TOOLS[t].cost ? `<em>${TOOLS[t].cost}${coin}</em>` : '<em class="lim">×1</em>';
const moves = m => m.map(([i, n, d, v]) => `<li>${svg(i)}<span><b>${n}</b>${us(d)}</span>${v ? `<strong>${v}</strong>` : ''}</li>`).join('');
/** [30] a temperature, [+0.6] a difference, [+8,12] a range, [166m] a length, [14x9m] a size, with the American units small behind */
const n1 = v => +v.toFixed(v < 5 ? 1 : 0);
export const us = t => t.replace(/\[(\+?)([\d.]+)(?:,([\d.]+))?(?:x([\d.]+))?(cm|km|m)?\]/g, (_, d, a, b, x, u) => { const f = { cm: v => n1(v / 2.54) + ' in', km: v => n1(v * .6214) + ' mi', m: v => Math.round(v * 3.281) + ' ft' }[u], c = v => d ? n1(v * 1.8) : Math.round(v * 1.8 + 32); return x ? `<span class="nb">${a} × ${x} ${u}</span> <span class="us nb">(${f(+a).replace(/ .*/, '')} × ${f(+x)})</span>` : `<span class="nb">${a}${b ? ' to ' + b : ''} ${u || '°C'}</span> <span class="us nb">(${f ? f(+a) : `${c(+a)}${b ? ' to ' + c(+b) : ''} °F`})</span>`; }).replace(/\b\d+(-\d+)+/g, '<span class="nb">$&</span>');
/** what a thing can do and where its weak spot is. full: with picture */
export function itemCard(t, pic, full = true, extra = '') { const c = X.card[t]; return `<article class="icard ${c.kind}${full ? '' : ' flat'}"><header><b>${c.name}</b>${full ? price(t) : extra}</header>${full ? `<img src="${pic[t + '_w']}" alt="">` : ''}<ul>${moves(c.moves)}</ul><p>${svg('hot')}<span><b>${X.weak}</b> ${c.weak}</span></p></article>`; }
/** the square picture for upright phones, the wide one for everything else */
const duo = (pic, id) => `<picture><source media="(max-width:700px)" srcset="${pic[id]}"><img src="${pic[id + '_w']}" alt=""></picture>`;
/** half-time card */
export function pickCard(id, pic) { if (X.card[id]) { const c = X.card[id], [i, n, d, v] = c.moves[0]; return `<article class="icard ${c.kind}"><header><b>${c.name}</b><em class="lim">+1</em></header>${duo(pic, id)}<ul>${moves([[i, n, d, v]])}</ul><p>${svg('hot')}<span>${c.weak}</span></p></article>`; } const [n, d] = X.pick[id]; return `<article class="icard ${{ benches: 'rest', coins: 'gift', brolly: 'cloth', bigcloud: 'sky', fastcloud: 'sky', icecream: 'gift' }[id]}"><header><b>${n}</b></header>${duo(pic, id)}<p class="txt"><span>${us(d)}</span></p></article>`; }
/** 6 thirsty, 4 need a seat, 2 strollers */
export const chips = a => [['drop', a.dry], ['seat', a.sit], ['stroller', a.baby]].filter(q => q[1]).map(([k, n]) => `<button data-k="${k}">${svg(k)}${X.needN[k](n)}</button>`).join('');
export const needLine = k => `<div class="need">${svg(k)}<div><b>${X.need[k][0]}</b>${X.need[k][1]}</div></div>`;
export const led = (n, t) => `<h2 class="led"><b>${n}</b><span>${t}</span></h2>`;
/** which helper kept how much heat away */
export function shares(list) { const top = list.filter(q => q[1] >= .02).slice(0, 4), m = top[0]?.[1] || 1; return `<div class="helped"><h3>${X.helped}</h3>${top.map(([k, v]) => `<div class="${X.card[k] || ['brolly', 'icecream'].includes(k) ? 'own' : ''}"><span>${X.by[k]}</span><i style="--w:${(v / m).toFixed(3)}"></i><b>${Math.round(v * 100)}%</b></div>`).join('')}</div>`; }
export const factCard = (f, cls = '') => `<button class="fact ${cls}" aria-label="${X.fact}"><span class="f1">${svg('leaf')}<b>${X.fact}</b><small>${X.tap}</small></span><span class="f2"><span>${us(f.t)}</span><small>${f.s}</small></span></button>`;
const medal = (b, on) => `<div class="medal ${on ? 'on' : ''}"><i>${!on ? svg('lock') : b.icon === 'coin' ? coin : svg(b.icon)}</i><b>${b.name}</b><small>${b.how}</small></div>`;
/** the badges won just now, after `wait` seconds one by one */
export const newBadges = (ids, wait = 0) => ids.length ? `<div class="newbs"><h3>${ids.length > 1 ? X.newBadges : X.newBadge}</h3>${ids.map((id, k) => { const b = BADGES.find(q => q.id === id); return `<div class="newb slide" style="animation-delay:${(wait + k * .35).toFixed(2)}s"><i>${b.icon === 'coin' ? coin : svg(b.icon)}</i><b>${b.name}</b></div>`; }).join('')}</div>` : '';
export function album({ stars, badges, facts, all, cards, pic, names }) {
  return `<h2>${X.album}</h2><h3>${X.albumT.cups}</h3><div class="cups">${stars.map((s, i) => `<div>${cup(s, 'still')}<b>${names[i]}</b></div>`).join('')}</div><h3>${X.albumT.badges} <small>${badges.length} / ${BADGES.length}</small></h3><div class="medals">${BADGES.map(b => medal(b, badges.includes(b.id))).join('')}</div>
<h3>${X.albumT.facts} <small>${facts.length} / ${all.length}</small></h3>${facts.length ? `<ul class="flist">${facts.map(id => all.find(f => f.id === id)).filter(Boolean).map(f => `<li>${us(f.t)}<small>${f.s}</small></li>`).join('')}</ul>` : `<p>${X.albumT.empty}</p>`}${facts.length && facts.length < all.length ? `<p class="src">${X.albumT.more(all.length - facts.length)}</p>` : ''}
<h3>${X.albumT.cards}</h3><div class="deck">${cards.map(t => itemCard(t, pic)).join('')}</div>`;
}

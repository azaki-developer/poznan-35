// Badges: small goals that ask for a different way of playing. g: the finished game, a: {stars per level, facts collected, facts in total}
export const BADGES = [
  { id: 'gold', icon: 'heart', name: 'Nobody left behind', how: 'Finish a level with all three hearts.', ok: (g, a) => g.hearts === 3 },
  { id: 'avenue', icon: 'leaf', name: 'Tree-lined', how: 'Build an avenue of five trees.', ok: g => g.avenues >= 5 },
  { id: 'row', icon: 'star', name: 'On a roll', how: '15 people in a row arrive with a green bar.', ok: g => g.best >= 15 },
  { id: 'rest', icon: 'seat', name: 'Take a seat', how: 'Eight rests on your benches in one round.', ok: g => g.n.rest >= 8 },
  { id: 'drink', icon: 'drop', name: 'Cheers', how: 'Ten drinks in one round.', ok: g => g.n.drink >= 10 },
  { id: 'mist', icon: 'drop', name: 'Shower', how: '20 people walk through your mist in one round.', ok: g => g.n.mist >= 20 },
  { id: 'nocloud', icon: 'cloud', name: 'Clear sky', how: 'Win level 2 or later without the cloud.', ok: g => g.L.id > 1 && g.n.cloud === 0 },
  { id: 'few', icon: 'check', name: 'Less is more', how: 'Win level 2 or later with ten things or fewer.', ok: g => g.L.id > 1 && g.n.things <= 10 },
  { id: 'small', icon: 'leaf', name: 'Small is fine', how: 'Win level 4 or 5 without a big tree.', ok: g => g.L.id > 3 && g.n.big === 0 },
  { id: 'rich', icon: 'coin', name: 'Piggy bank', how: 'Win level 2 or later with 40 coins left.', ok: g => g.L.id > 1 && g.coins >= 40 },
  { id: 'all', icon: 'house', name: 'Home at last', how: 'Win all five levels.', ok: (g, a) => a.stars.every(s => s > 0) },
  { id: 'five', icon: 'star', name: 'Five gold cups', how: 'Gold on every level.', ok: (g, a) => a.stars.every(s => s === 3) },
  { id: 'reader', icon: 'check', name: 'Curious', how: 'Collect ten facts.', ok: (g, a) => a.facts >= 10 },
  { id: 'library', icon: 'star', name: 'Walking library', how: 'Collect every fact.', ok: (g, a) => a.facts >= a.of },
];
/** badges earned just now */
export const fresh = (g, a, have) => BADGES.filter(b => !have.includes(b.id) && (g.over === 'won' || ['reader', 'library'].includes(b.id)) && b.ok(g, a)).map(b => b.id);

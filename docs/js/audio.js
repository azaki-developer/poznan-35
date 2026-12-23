// All sounds are made here with Web Audio. No sound files, no music loop.
const LOUD = 1.5, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
/** half a second of silence as a WAV file, see wake() */
function silence() {
  const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))), w = (o, v) => b.setUint32(o, v, true), h = (o, v) => b.setUint16(o, v, true);
  s(0, 'RIFF'); w(4, 36 + n); s(8, 'WAVEfmt '); w(16, 16); h(20, 1); h(22, 1); w(24, 8000); w(28, 8000); h(32, 1); h(34, 8); s(36, 'data'); w(40, n); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
export class Sound {
  constructor(on) { this.on = on; }
  /** An iPhone in silent mode mutes game sound, but not media. So the game says that it plays media, in two ways: the new one (audioSession) and the old one (an audio element with silence that keeps playing). */
  wake() {
    try { const q = navigator.audioSession, t = this.on ? 'playback' : 'auto'; if (q && q.type !== t) q.type = t; } catch { }
    if (IOS) try { if (this.on) { if (!this.el) { const a = this.el = document.createElement('audio'); a.src = silence(); a.loop = true; a.setAttribute('playsinline', ''); } if (this.el.paused) this.el.play().catch(() => { }); } else this.el?.pause(); } catch { }
  }
  /** nobody is looking: be quiet. The next tap brings the sound back */
  sleep(hidden) { if (hidden) { this.el?.pause(); this.c?.suspend?.().catch(() => { }); } else if (this.on) this.c?.resume?.().catch(() => { }); }
  /** has to run inside a tap: browsers start sound only then. "interrupted" is what iPhones say after a call or a lock screen */
  start() {
    this.wake(); if (this.c) { if (this.c.state !== 'running') this.c.resume().catch(() => { }); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), k = c.createDynamicsCompressor(), out = c.createGain(); this.m = c.createGain(); this.m.gain.value = this.on ? LOUD : 0; k.threshold.value = -16; k.knee.value = 12; k.ratio.value = 5; k.attack.value = .004; k.release.value = .12; out.gain.value = .8; this.m.connect(k); k.connect(out).connect(c.destination);
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = .03; s.connect(f).connect(g).connect(this.m); s.start(); if (c.state !== 'running') c.resume?.().catch?.(() => { }); this.bird();
  }
  set(on) { this.on = on; this.wake(); if (this.m) this.m.gain.setTargetAtTime(on ? LOUD : 0, this.c.currentTime, .03); }
  tone(f, at, len, vol, type = 'sine', to = f) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(this.m); o.start(t); o.stop(t + len + .02); }
  noise(at, len, vol, f, q = 1, to = f, type = 'bandpass') { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.12, len * .2)); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(g).connect(this.m); s.start(t, Math.random()); s.stop(t + len + .02); }
  /** a trumpet-like note: three saws, slightly out of tune, and a filter that opens with the attack */
  brass(f, at, len, vol = .1) {
    const c = this.c; if (!c || !this.on) return; const t = c.currentTime + at, b = c.createBiquadFilter(), g = c.createGain(); b.type = 'lowpass'; b.Q.value = .9; b.frequency.setValueAtTime(f * 1.5, t); b.frequency.linearRampToValueAtTime(Math.min(9000, f * 6.5), t + .05); b.frequency.exponentialRampToValueAtTime(f * 2.8, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .022); g.gain.linearRampToValueAtTime(vol * .78, t + len * .65); g.gain.exponentialRampToValueAtTime(.0008, t + len + .1); for (const d of [-7, 0, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(b); o.start(t); o.stop(t + len + .12); } b.connect(g).connect(this.m);
  }
  drum(at, vol = .5) { this.tone(130, at, .34, vol, 'sine', 52); this.noise(at, .12, vol * .35, 420, .7, 160); }
  cymbal(at, len = 1.6, vol = .12) { this.noise(at, len, vol, 5200, .4, 7800, 'highpass'); }
  bird() { clearTimeout(this.bt); this.bt = setTimeout(() => { if (!document.hidden) { const f = 2600 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) this.tone(f * (1 + .1 * Math.random()), i * .13, .08, .025, 'sine', f * (.8 + .5 * Math.random())); } this.bird(); }, 2500 + Math.random() * 6000); }
  /** a short buzz on phones that can do it (Android) */
  buzz(p) { if (this.on) try { navigator.vibrate?.(p); } catch { } }
  tap() { this.tone(520, 0, .06, .24, 'triangle', 700); }
  no() { this.tone(210, 0, .12, .16, 'square', 160); }
  plant(big) { this.tone(big ? 105 : 150, 0, .2, .5, 'sine', 48); this.noise(.02, big ? .42 : .26, .3, 2600, .8, 5200); }
  bench() { this.tone(230, 0, .07, .3, 'triangle', 170); this.tone(190, .09, .08, .3, 'triangle', 140); }
  fountain() { this.bench(); this.drink(); }
  sail() { this.noise(0, .16, .34, 700, .6, 300); this.noise(.13, .22, .3, 480, .6, 1100); this.tone(260, .02, .1, .16, 'triangle', 340); }
  mist() { this.tone(210, 0, .08, .26, 'triangle', 160); this.noise(.06, .7, .2, 5200, .5, 3600, 'highpass'); }
  drink() { [420, 520, 660].forEach((f, i) => this.tone(f, .03 + i * .085, .075, .17, 'sine', f * 1.45)); }
  spray() { this.noise(0, .38, .1, 4600, .5, 6400, 'highpass'); }
  avenue() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, i * .05, .5, .12, 'triangle')); this.noise(.05, .5, .09, 3200, .7, 5200); }
  coin(n) { const f = 587 * 2 ** (Math.min(n, 14) / 12); this.tone(f, 0, .12, .16, 'triangle'); this.tone(f * 1.5, .07, .2, .14, 'triangle'); }
  /** a coin lands in the counter: two quick notes, higher with every person in a row */
  pay(n) { const f = 587 * 2 ** (Math.min(n, 14) / 12); this.tone(f * 1.5, 0, .09, .18, 'triangle'); this.tone(f * 2, .06, .34, .19, 'triangle'); this.tone(f * 4, .06, .2, .04); }
  puff() { this.noise(0, .4, .26, 900, .7, 240); }
  bonus() { [0, 4, 7, 12].forEach((s, i) => this.tone(784 * 2 ** (s / 12), i * .055, .18, .13, 'triangle')); }
  warn() { this.tone(880, 0, .07, .1, 'square'); this.tone(880, .13, .07, .1, 'square'); }
  down() { this.tone(330, 0, .5, .3, 'sawtooth', 98); this.tone(165, .05, .6, .3, 'sine', 60); }
  sit() { this.tone(392, 0, .1, .26, 'triangle', 330); this.tone(294, .1, .14, .24, 'triangle', 262); }
  bell() { for (const d of [0, .24]) for (const [f, v] of [[1180, .075], [1890, .038], [2790, .022]]) this.tone(f, d, .5, v); }
  go() { this.tone(392, 0, .1, .2, 'triangle'); this.tone(523, .1, .1, .2, 'triangle'); this.tone(784, .2, .28, .22, 'triangle'); }
  cloud() { this.noise(0, 1.6, .34, 300, .6, 900); }
  star(i) { this.tone([523, 659, 784][i], 0, .4, .22, 'triangle'); this.tone([1046, 1318, 1568][i], .02, .5, .1); }
  flip() { this.noise(0, .09, .22, 2400, .8, 900); this.tone(330, .03, .09, .12, 'triangle', 495); }
  half() { [523, 659, 784].forEach((f, i) => this.brass(f, i * .11, .12 + (i === 2) * .3, .06)); this.drum(0, .3); }
  badge() { [1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, i * .07, .4, .1, 'triangle')); }
  /** pam, pa-ram, pam, PAAAM */
  win(full = true) {
    const b = .25, N = { C3: 130.8, G3: 196, C4: 261.6, E4: 329.6, F4: 349.2, G4: 392, A4: 440, C5: 523.3, E5: 659.3, F5: 698.5, G5: 784 }, hit = (at, len, notes, v = .085) => notes.forEach((n, i) => this.brass(N[n], at, len, v * (i ? .8 : 1.25)));
    hit(0, .2, ['G4', 'E4', 'C4', 'G3']); this.drum(0); hit(b * 1.5, .09, ['G4', 'E4']); hit(b * 2, .16, ['C5', 'G4', 'E4']); this.drum(b * 2, .34); hit(b * 3, .2, ['E5', 'C5', 'G4', 'C4']); this.drum(b * 3, .42);
    if (full) hit(b * 4, 1.5, ['G5', 'E5', 'C5', 'G4', 'C4', 'C3']); else hit(b * 4, .8, ['C5', 'G4', 'E4', 'C4']); this.drum(b * 4, .62); this.cymbal(b * 4, full ? 2 : 1, full ? .13 : .07); if (full) [1046, 1318, 1568, 2093, 2637].forEach((f, i) => this.tone(f, b * 4 + .3 + i * .08, .5, .07, 'triangle'));
  }
  lose() { [392, 349, 311, 262].forEach((f, i) => this.tone(f, i * .17, .34, .2, 'triangle')); }
}

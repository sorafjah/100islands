// 音はすべてその場で合成する。クリアが増えるほど曲の楽器が増える
let ac, master, bus, muted = false, level = 0, timer, step = 0, next = 0, noise, party = false, still = false;
const F = m => 440 * 2 ** ((m - 69) / 12);
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    bus = ac.createGain(); bus.gain.value = .55; bus.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const w = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    w.buffer = noise; w.loop = true; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = .05; l.frequency.value = .13; lg.gain.value = .032; l.connect(lg); lg.connect(g.gain); w.connect(f); f.connect(g); g.connect(bus); w.start(); l.start();
    next = ac.currentTime + .1; timer = setInterval(sched, 60);
  }
  if (ac.state !== 'running') ac.resume();
}
export const setMuted = m => { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); };
export const setLevel = n => { level = n; };
export const duck = d => { if (bus) bus.gain.setTargetAtTime(d ? .24 : .55, ac.currentTime, .25); };
export const setParty = p => { party = p; };
export const hush = h => { still = h; if (bus) bus.gain.setTargetAtTime(h ? .16 : .55, ac.currentTime, .4); };
const KEY = [0, 2, -3, 4, 0, 5, -2, 3, 2, 5, 0];
export const pause = p => { if (ac) p ? ac.suspend() : ac.resume(); };
const tone = (...a) => tone0(...a), bell = (...a) => bell0(...a);
function tone0(m, t, { d = .3, v = .2, type = 'sine', to = null, a = .005, out = master } = {}) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(F(m), t); if (to !== null) o.frequency.exponentialRampToValueAtTime(F(to), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
}
function hiss(t, { d = .2, v = .2, f = 2000, to = null, q = 1, type = 'bandpass', out = master } = {}) {
  if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, d + .05);
}
const bell0 = (m, t, v, out) => { tone(m, t, { d: .7, v, out }); tone(m + 12, t, { d: .35, v: v * .35, out }); tone(m + 31, t, { d: .12, v: v * .18, out }); };
// 8小節の曲。D → Bm → G → A を基本に、後半で景色が変わる
const CH = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 55, 59, 62, 67], [45, 52, 57, 61, 64], [50, 57, 62, 66, 69], [54, 57, 61, 66, 69], [43, 55, 59, 64, 67], [45, 55, 57, 61, 64]];
const ARP = [1, 3, 2, 4, 3, 2, 4, 3], MEL = [78, , 76, 74, , 74, 76, , 74, , , 71, , 69, , , 71, , 74, 71, , 74, 79, , 76, , , 73, , 69, , , 78, , 76, 74, , 81, 78, , 76, , 73, , 69, , , , 71, , 74, 76, , 79, 78, , 76, , 73, , 74, , , ,];
function sched() {
  if (!ac || ac.state !== 'running') return; const E = 60 / (party ? 126 : 104) / 2; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
  while (next < ac.currentTime + .2) {
    const s = step % 64, c = CH[s >> 3], e = s % 8, t = next, L = still ? 0 : party ? 10 : Math.min(10, level), K = KEY[Math.min(10, Math.floor(level / 10))], tone = (m, ...r) => tone0(m + K, ...r), bell = (m, ...r) => bell0(m + K, ...r);
    if (e === 0) c.slice(1, 4).forEach(m => tone(m, t, { d: E * 8.5, v: .035, type: 'triangle', a: .35, out: bus }));
    if (L >= 1 && (L >= 3 || e % 2 === 0)) bell(c[ARP[e]] + 12, t, .07, bus);
    if (L >= 2 && (e === 0 || e === 3 || e === 6)) tone(c[0] - (c[0] > 48 ? 12 : 0), t, { d: E * 2, v: .22, type: 'triangle', out: bus });
    if (L >= 4) hiss(t, { d: .05, v: e % 2 ? .05 : .025, f: 7000, type: 'highpass', out: bus });
    if (L >= 5 && MEL[s]) { tone(MEL[s], t, { d: E * 2.6, v: .08, type: 'triangle', a: .02, out: bus }); tone(MEL[s], t, { d: E * 2.2, v: .04, out: bus }); }
    if (L >= 6 && e % 4 === 0) tone0(38, t, { d: .16, v: .32, to: 24, out: bus });
    if (L >= 7 && (e === 2 || e === 6)) hiss(t, { d: .11, v: .09, f: 1700, out: bus });
    if (L >= 8 && (e === 1 || e === 4 || e === 7)) c.slice(2).forEach(m => tone(m, t, { d: .12, v: .035, type: 'square', out: bus }));
    if (L >= 9 && e % 4 === 0) tone(c[4] + (e ? -5 : 0), t, { d: E * 4, v: .035, a: .12, out: bus });
    if (L >= 10 && e % 2) bell(c[2 + (s >> 1) % 3] + 24, t, .028, bus);
    step++; next += E;
  }
}
const now = () => ac ? ac.currentTime : 0;
export const sfx = {
  tap: (i = 0) => bell(74 + [0, 2, 4, 7, 9, 12, 14, 16, 19][i % 9], now(), .16, master),
  pop: () => { tone(60, now(), { d: .12, v: .3, to: 84 }); },
  knock: () => { tone(70, now(), { d: .07, v: .3, to: 55, type: 'triangle' }); hiss(now(), { d: .05, v: .22, f: 2600 }); },
  crack: () => { for (let i = 0; i < 4; i++) hiss(now() + i * .035, { d: .05, v: .3, f: 1800 + i * 900, q: 3 }); },
  miss: () => { tone(58, now(), { d: .16, v: .16, to: 53, type: 'triangle' }); tone(53, now() + .13, { d: .22, v: .15, to: 47, type: 'triangle' }); },
  boom: () => { hiss(now(), { d: .4, v: .4, f: 900, to: 120, q: .6 }); tone(45, now(), { d: .25, v: .4, to: 25 }); },
  drop: () => { tone(48, now(), { d: .2, v: .45, to: 30 }); hiss(now(), { d: .12, v: .16, f: 500 }); },
  splash: () => hiss(now(), { d: .5, v: .28, f: 1600, to: 500, q: .7 }),
  scrub: () => hiss(now(), { d: .09, v: .11, f: 3200 + Math.random() * 1600, q: 2 }),
  whoosh: () => hiss(now(), { d: .35, v: .16, f: 400, to: 2600, q: 1.2 }),
  air: k => tone(50 + k * 22, now(), { d: .1, v: .1, type: 'triangle' }),
  peep: () => { tone(96, now(), { d: .09, v: .12, to: 103 }); tone(98, now() + .13, { d: .1, v: .12, to: 105 }); },
  squeak: i => { tone(76 + i * 3, now(), { d: .11, v: .13, to: 84 + i * 3, type: 'triangle' }); hiss(now(), { d: .08, v: .05, f: 3600, q: 6 }); },
  slide: () => { tone(52, now(), { d: .28, v: .12, to: 67, type: 'triangle' }); },
  note: i => bell([62, 66, 69, 74, 78][i % 5], now(), .24, master),
  drum: i => { tone(50 - i * 5, now(), { d: .22, v: .5, to: 32 - i * 3 }); hiss(now(), { d: .06, v: .12, f: 900 }); },
  bellBig: () => { bell(69, now(), .25, master); bell(62, now() + .02, .2, master); },
  coin: () => { tone(88, now(), { d: .08, v: .12, type: 'square' }); tone(93, now() + .07, { d: .22, v: .1, type: 'square' }); },
  slash: () => hiss(now(), { d: .16, v: .3, f: 5000, to: 1200, q: .8 }),
  fanfare: () => { const s = now(); [[62, 0], [66, .14], [69, .28], [74, .42], [69, .7], [74, .84], [78, .98], [81, 1.12]].forEach(([m, t]) => { [0, -12, 7].forEach((o, i) => tone(m + o, s + t, { d: t > 1 ? 1.6 : .3, v: [.14, .1, .06][i], type: 'sawtooth', a: .02 })); }); },
  win: () => [74, 78, 81, 86].forEach((m, i) => bell(m, now() + i * .085, .2, master)),
  arrive: () => [62, 69, 74, 78, 81, 86].forEach((m, i) => bell(m, now() + i * .05, .14, master)),
  rise: () => tone(62, now(), { d: .9, v: .05, to: 93 }),
  fire: () => { tone(40, now(), { d: .5, v: .4, to: 22 }); hiss(now(), { d: .9, v: .2, f: 2400, to: 300, q: .5 }); for (let i = 0; i < 9; i++) hiss(now() + .25 + Math.random() * .6, { d: .03, v: .08, f: 6000, type: 'highpass' }); },
};

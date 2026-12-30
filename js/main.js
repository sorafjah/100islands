import { T, V, tickTweens, clamp, C, shuffle } from './core.js';
import { Island } from './island.js';
import { Stage, TASKS } from './tasks.js';
import * as A from './audio.js';
const $ = id => document.getElementById(id), KEY = 'shima100';
let save = { done: [], muted: false }; try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
save.done = save.done.filter(id => TASKS.some(t => t.id === id));
// 番号順に出ていたころの記録は、島の置き場所をそのまま残す
if (!save.spots) { save.spots = {}; if (save.done.length) { const o = Island.oldSpots(TASKS.map(t => t.id)); save.done.forEach(id => { if (o[id]) save.spots[id] = o[id]; }); } }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

const R = new T.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; let ratio = Math.min(devicePixelRatio || 1, 2);
await Promise.race([Promise.all([...document.fonts].map(f => f.load())), new Promise(r => setTimeout(r, 4000))]).catch(() => { });

const I = new Island(save.spots), S = new Stage({ choices: $('choices'), pips: $('pips'), title: $('title') }); let mode = 'island', busy = false, cur = null;
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(ratio); R.setSize(w, h, false); I.resize(w, h); S.resize(w, h); I.ps = h * ratio * .85; }
addEventListener('resize', size); size();

// 一覧と「つぎ」に使う小さな絵（10×10にならべた1枚の画像）
const sheet = new Image(); sheet.src = 'thumbs.webp'; await sheet.decode().catch(() => { });
// あそびの出る順。まだの物だけをまぜるので、「つぎへ」だけで100こそろう。さいごの1こは、木のてっぺんの星
const LAST = 'star', BACK = 5; // BACK = とちゅうでやめたあそびを、いくつ後に回すか
const byId = id => TASKS.find(t => t.id === id), kind = t => /\bK\.(\w+)\(/.exec(t.make.toString())?.[1] || t.id, row = t => Math.floor(TASKS.indexOf(t) / 10);
// 同じ遊び方が3つ以内にくり返さず、同じ仲間（花・海など）が続かないようにまぜる
function mix(list, prev = []) {
  const rest = shuffle(list.slice()), out = prev.slice(-2);
  while (rest.length) { const a = out.at(-1), b = out.at(-2), ok = t => (!a || kind(t) !== kind(a)) && (!b || kind(t) !== kind(b)); let i = rest.findIndex(t => ok(t) && (!a || row(t) !== row(a))); if (i < 0) i = rest.findIndex(ok); out.push(rest.splice(Math.max(0, i), 1)[0]); }
  return out.slice(Math.min(2, prev.length)).map(t => t.id);
}
function deal() { // 記録の残りと、出る順をそろえる
  const todo = TASKS.filter(t => !save.done.includes(t.id) && t.id !== LAST), d = [...new Set(save.deck || [])].filter(id => todo.some(t => t.id === id));
  save.deck = d.concat(mix(todo.filter(t => !d.includes(t.id)), d.length ? d.map(byId) : save.done.map(byId))); if (!save.done.includes(LAST)) save.deck.push(LAST);
}
deal(); store();
let free = [], lastFree = []; // 100こ そろったあとは、ぜんぶの中からずっとランダム
const full = () => save.done.length === 100;
const queue = () => { if (!full()) return save.deck; if (!free.length) free = mix(TASKS, lastFree); return free; };
const nextTask = () => byId(queue()[0]);
function later(id) { const q = queue(); if (q[0] !== id) return; q.shift(); if (full()) lastFree = [byId(id)]; else { q.splice(Math.min(BACK, Math.max(0, q.length - (q.at(-1) === LAST ? 1 : 0))), 0, id); store(); } }
function hud() {
  $('num').textContent = $('bn').textContent = save.done.length; const n = nextTask(), b = $('next');
  if (n) { const x = $('sil').getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 160, 160); const q = TASKS.indexOf(n), z = sheet.naturalWidth / 10; if (z) x.drawImage(sheet, q % 10 * z, Math.floor(q / 10) * z, z, z, 14, 14, 132, 132); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1d3557'; x.fillRect(0, 0, 160, 160); }
  document.body.classList.toggle('all', full()); $('nextT').textContent = save.done.length ? 'つぎへ' : 'はじめる';
}
let toastT; function toast(html, ms = 2300, big) { const e = $('toast'); e.innerHTML = html; e.classList.toggle('big', !!big); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

// 場面の切りかえ（色の丸が広がって、ひらく）
async function wipe(color, x, y, mid) {
  const w = $('wipe'); w.style.background = color; w.style.left = x + 'px'; w.style.top = y + 'px'; const o = { duration: 360, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' };
  await w.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1 }], o).finished; mid(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await w.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { ...o, duration: 260 }).finished; w.getAnimations().forEach(a => a.cancel());
}
const hex = c => '#' + c.toString(16).padStart(6, '0');
async function start(t, x = innerWidth / 2, y = innerHeight * .9) {
  if (busy) return; busy = true; A.unlock(); A.sfx.pop(); $('next').classList.add('hide'); $('toast').classList.remove('on');
  await wipe(hex(t.bg), x, y, () => {
    endFin(); I.snap(); cur = t; mode = 'play'; document.body.classList.remove('title'); document.body.classList.add('playing'); $('island').hidden = true; $('play').hidden = false;  $('note').textContent = ''; A.duck(true);
    S.load(t, { win() { $('hand').hidden = true; $('note').textContent = ''; }, done: () => finish(t), note(s) { if ($('note').textContent !== s) $('note').textContent = s; } });
  }); busy = false;
}
function toIsland() { I.az = .05; I.azv = 0; mode = 'island'; cur = null; S.unload(); document.body.classList.remove('playing'); $('island').hidden = false; $('play').hidden = true; $('hand').hidden = true; A.duck(false); hud(); }
async function finish(t) {
  busy = true; const first = !save.done.includes(t.id); const wide = I.LT;
  if (first) { const d = save.deck.filter(id => id !== t.id); I.reserve([t.id, ...d], save.done.length + 1); save.done.push(t.id); save.deck = d; store(); } else if (full()) later(t.id);
  const n = save.done.length;
  await wipe('#fffdf7', innerWidth / 2, innerHeight / 2, () => { toIsland(); if (first) { $('num').textContent = n - 1; document.body.classList.remove('all'); } });
  if (!first) { const it = I.items[t.id]; if (it) it.jump = 1; busy = false; $('next').classList.remove('hide'); return; }
  await I.arrive(t.id, n, () => { toast(t.name); document.body.classList.toggle('all', n === 100); $('num').textContent = n; $('count').classList.remove('pop'); void $('count').offsetWidth; $('count').classList.add('pop'); A.setLevel(n); }); busy = false;
  A.setLevel(n); if (n === 100) return finale(); if (n % 10 === 0) return party(n, I.LT > wide + .001); $('next').classList.remove('hide');
}
async function party(n, wider = true) {
  A.setParty(true); const id = I.pid; $('toast').classList.remove('on'); setTimeout(() => { if (mode === 'island' && I.party) { toast(`${n}こ できた！`, 3000, true); $('next').classList.remove('hide'); } }, 4600);
  setTimeout(() => { if (wider && mode === 'island' && I.party) toast('<ruby>島<rt>しま</rt></ruby>が ひろがった！', 2600); }, 8200); await I.celebrate(n); if (mode === 'island' && I.party) { I.calm(); A.setParty(false); }
}
async function finale() {
  $('next').classList.add('hide'); $('toast').classList.remove('on'); document.body.classList.add('fin'); const B = $('big'); B.textContent = ''; B.className = '';
  await I.finale({
    start: () => A.hush(true), count: k => { B.textContent = k; B.className = k === 100 ? 'on hit' : 'on'; }, hush: () => { B.className = ''; }, boom: () => { A.hush(false); A.setParty(true); A.sfx.fanfare(); },
    text: () => { B.innerHTML = '<small>100こ ぜんぶ できた！</small>おめでとう！'; B.className = 'on msg'; setTimeout(() => { if (B.classList.contains('msg')) B.className = ''; }, 6500); },
    end: () => { endFin(); $('next').classList.remove('hide'); hud(); },
  });
}
function endFin() { document.body.classList.remove('fin'); $('big').className = ''; A.hush(false); A.setParty(false); I.calm(); }

// 操作
const cv = $('cv'); let pid = null, px0, py0, lx, moved; const pts = new Map(); let pinch = 0;
const setZoom = z => { I.zoom = clamp(z, .42, 1); };
cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'island' && !I.solemn) setZoom(I.zoom * Math.exp(e.deltaY * .0012)); }, { passive: false });
cv.addEventListener('pointerdown', e => { A.unlock(); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2 && mode === 'island') { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) * I.zoom; moved = true; } if (pid !== null) return; pid = e.pointerId; cv.setPointerCapture?.(pid); lx = px0 = e.clientX; py0 = e.clientY; moved = false; if (mode === 'play') S.pointer('down', e.clientX, e.clientY); else I.drag = true; });
cv.addEventListener('pointermove', e => { if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]); if (mode === 'island' && pts.size === 2) { const [a, b] = [...pts.values()]; if (!I.solemn) setZoom(pinch / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))); lx = e.clientX; return; } if (mode === 'play') { if (e.pointerId === pid) for (const q of (e.getCoalescedEvents?.() || []).length ? e.getCoalescedEvents() : [e]) S.pointer('move', q.clientX, q.clientY); return; } if (e.pointerId !== pid) return; const d = e.clientX - lx; lx = e.clientX; if (Math.hypot(e.clientX - px0, e.clientY - py0) > 8) moved = true; if (moved && !I.focus && !I.solemn) { I.az -= d * .006; I.azv = -d * .3; } });
const up = e => { pts.delete(e.pointerId); if (e.pointerId !== pid) return; pid = null; I.drag = false; if (mode === 'play') S.pointer('up', e.clientX, e.clientY); else if (!moved && e.type === 'pointerup') I.pick(e.clientX, e.clientY); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault());
$('next').onclick = () => { if (busy) return; A.unlock(); start(nextTask()); };
$('again').onclick = () => { if (busy || I.solemn) return; A.unlock(); A.sfx.pop(); endFin(); finale(); };
$('back').onclick = async () => { if (busy || S.over) return; busy = true; A.sfx.pop(); later(cur.id); await wipe('#fffdf7', 40, 40, toIsland); $('next').classList.remove('hide'); busy = false; };
const mute = () => { $('snd').classList.toggle('m', save.muted); A.setMuted(save.muted); }; $('snd').onclick = () => { A.unlock(); save.muted = !save.muted; store(); mute(); if (!save.muted) A.sfx.tap(); };
$('list').onclick = () => {
  if (busy) return; A.unlock(); A.sfx.pop(); const g = $('grid'); g.innerHTML = ''; ask(false);
  for (let i = 0; i < 100; i++) { const t = TASKS[i], d = save.done.includes(t.id), lock = !d && t.id === LAST && save.done.length < 99, e = document.createElement(lock ? 'span' : 'button'); { e.className = d ? 'done' : lock ? 'last' : 'can'; e.setAttribute('aria-label', `${i + 1}`); const im = document.createElement('i'); im.style.backgroundPosition = `${i % 10 / 9 * 100}% ${Math.floor(i / 10) / 9 * 100}%`; e.append(im); if (!lock) e.onclick = ev => { $('book').hidden = true; start(t, ev.clientX, ev.clientY); }; } g.append(e); }
  $('rest').innerHTML = full() ? '<ruby>百<rt>ひゃく</rt></ruby>こ ぜんぶ そろった！' : `あと <b>${100 - save.done.length}</b>こ。えらんでも あそべるよ`;
  $('book').hidden = false;
};
const ask = v => { $('sure').hidden = !v; $('reset').hidden = v || !save.done.length; }; $('reset').onclick = () => ask(true); $('no').onclick = () => ask(false); $('close').onclick = () => $('book').hidden = true; $('book').onclick = e => { if (e.target === $('book')) $('book').hidden = true; };
$('yes').onclick = () => { save.done = []; save.deck = []; save.spots = I.spots = {}; deal(); store(); endFin(); I.snap(); I.clear(); A.setLevel(0); $('book').hidden = true; document.body.classList.add('title'); $('next').classList.remove('hide'); hud(); };
document.addEventListener('visibilitychange', () => A.pause(document.hidden));

// お手本の指
const hand = $('hand'); let hk = 0, hh = null, gap = 0;
function guide(dt) {
  if (mode !== 'play' || busy || S.over || S.isDown || S.idle < (S.t < 6 ? .8 : 3)) { hand.hidden = true; hh = null; hk = 0; return; }
  if (!hh) { hh = S.hint(); hk = 0; if (!hh) { hand.hidden = true; return; } } hk += dt; let p, s = 1, o = 1; const D = hh.path || hh.type === 'pulse' || hh.type === 'follow' && !hh.tap ? 2.5 : hh.type === 'hold' ? 3 : 1.3, k = hk / D; if (k >= 1.15) { hh = null; return; }
  if (hh.live && !hh.live()) { hh = null; return; } if (hh.type === 'el') { const r = hh.el.getBoundingClientRect(); p = [r.x + r.width / 2, r.y + r.height / 2]; } else if (hh.path) { const q = clamp((k - .15) / .8) * (hh.path.length - 1 - 1e-6), i = Math.floor(q), a = S.px(hh.path[i]), b = S.px(hh.path[Math.min(i + 1, hh.path.length - 1)]); p = [a[0] + (b[0] - a[0]) * (q - i), a[1] + (b[1] - a[1]) * (q - i)]; s = k < .1 ? 1.2 - k * 3 : .9; } else p = S.px(hh.p.isVector3 ? hh.p : hh.p());
  if (hh.type === 'pulse') s = hh.on() ? .84 : 1.12; else if (hh.type === 'follow' && !hh.tap) s = .9; else if (hh.tap || hh.type === 'tap' || hh.type === 'el') { if (hh.when) { s = hh.when() ? .82 : 1.12; } else s = k > .4 && k < .62 ? .82 : 1.1; } if (hh.type === 'hold') s = k > .15 && k < .9 ? .84 : 1.12; if (k > 1) o = 1 - (k - 1) / .15; if (k < .1) o = k / .1;
  hand.hidden = false; const w = hand.clientWidth; hand.style.opacity = o; hand.style.transform = `translate(${p[0] - w * .42}px,${p[1] - w * .09}px) scale(${s}) rotate(-8deg)`;
}

let tog = false, last = performance.now(), slow = 0, fr = 0;
function step(dt) { tickTweens(dt); if (mode === 'play') S.tick(dt); else I.tick(dt); guide(dt); }
function loop(now) {
  const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 1 / 20); step(dt); tog = !tog; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = mode === 'play' || I.count < 40 || tog || !!I.focus; mode === 'play' ? R.render(S.scene, S.cam) : R.render(I.scene, I.cam);
  // 重い端末では自動で画質をさげる
  if (!window.__TEST && raw < .5) { fr++; slow += raw; if (fr === 90) { if (slow / fr > 1 / 34 && ratio > 1) { ratio = Math.max(1, ratio - .35); size(); } fr = 0; slow = 0; } } requestAnimationFrame(loop);
}
I.clear(); I.setCount(save.done.length, true); { const q = save.done.slice(); const add = n => { q.splice(0, n).forEach(id => I.addItem(id)); I.setCount(save.done.length, true); }; add(12); const more = () => { if (!q.length) return; if (mode === 'island') add(4); setTimeout(more, 30); }; more(); } A.setLevel(save.done.length); mute(); if (!save.done.length) document.body.classList.add('title'); hud(); requestAnimationFrame(loop); document.body.classList.add('ready');
window.__G = { R, step, I, S, TASKS, start, save, mix, kind, row, nextTask, finish, party, finale, hud, get mode() { return mode; }, get busy() { return busy; } };

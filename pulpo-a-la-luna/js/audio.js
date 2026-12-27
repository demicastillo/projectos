// Audio: dos temas musicales + efectos grabados + efectos sintetizados afinados con la música (re menor).
let ac, master, musG, sfxG, lp, src = null, cur = -1, want = -1, ready = false;
const buf = {}, raw = {};
const FILES = { m0: 'audio/fosa.mp3', m1: 'audio/orbita.mp3', chomp: 'audio/chomp.wav', burp: 'audio/burp.wav', jet: 'audio/jet.wav', lata: 'audio/lata.wav', splash: 'audio/splash.wav', ouch: 'audio/ouch.wav' };
const LOOP = { m0: [2, 67.08698], m1: [3, 48.71] };
export const opts = { music: true, sfx: true };
const small = Object.keys(FILES);
for (const k of small) raw[k] = fetch(FILES[k]).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);

export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC();
  master = ac.createDynamicsCompressor(); master.connect(ac.destination);
  lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = .8;
  musG = ac.createGain(); musG.gain.value = opts.music ? .5 : 0; lp.connect(musG).connect(master);
  sfxG = ac.createGain(); sfxG.gain.value = opts.sfx ? .9 : 0; sfxG.connect(master);
  for (const k of small) raw[k].then(b => b && ac.decodeAudioData(b, d => { buf[k] = d; if (k === 'm' + want) play(want); }, () => {}));
  ready = true; ac.resume().catch(() => {});
}
export function setOpt(k, v) {
  opts[k] = v; if (!ac) return;
  (k === 'music' ? musG : sfxG).gain.setTargetAtTime(v ? (k === 'music' ? .5 : .9) : 0, ac.currentTime, .05);
}
export function music(i) { if (want === i) return; want = i; if (ready) play(i); }
function play(i) {
  const b = buf['m' + i]; if (!b || cur === i) return;
  const t = ac.currentTime;
  if (src) { src.g.gain.setTargetAtTime(0, t, .5); src.stop(t + 3); }
  const s = ac.createBufferSource(), g = ac.createGain(), L = LOOP['m' + i];
  s.buffer = b; s.loop = true; if (L[1]) { s.loopStart = L[0]; s.loopEnd = L[1]; }
  g.gain.value = 0; g.gain.setTargetAtTime(1, t, .4); s.connect(g).connect(lp); s.start(t, L[0]); s.g = g; src = s; cur = i;
}
// Bajo el agua la música suena tapada; al apuntar en el aire se frena con el tiempo.
let lf = 0, lr = 0;
export function mood(freq, rate) {
  if (!ac) return;
  if (Math.abs(freq - lf) > 1) { lp.frequency.setTargetAtTime(freq, ac.currentTime, .12); lf = freq; }
  if (src && Math.abs(rate - lr) > .001) { src.playbackRate.setTargetAtTime(rate, ac.currentTime, .06); lr = rate; }
}
export function suspend(v) { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); }

function sample(k, v = 1, r = 1) {
  if (!ac || !buf[k]) return false;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(sfxG); s.start(); return true;
}
function tone(f, d, type = 'sine', v = .2, slide = 0, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g).connect(sfxG); o.start(t); o.stop(t + d + .02);
}
let nb;
function noise(d, f, v = .2, q = 1, f2 = 0) {
  if (!ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(sfxG); s.start(t, Math.random() * .5); s.stop(t + d);
}
const PENTA = [0, 3, 5, 7, 10], note = i => 293.66 * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12);
let pearlN = 0, pearlT = 0;
export const sfx = {
  jet(p) { sample('jet', .35 + p * .4, .9 + p * .25 + Math.random() * .1) || noise(.25, 900, .4, 1, 300); tone(160 + p * 160, .16, 'sine', .22, 2.2); },
  land() { noise(.07, 420, .5, 1.2, 180); tone(130, .08, 'sine', .25, .6); },
  pop(c) { const n = note(Math.min(c, 14)); tone(n, .28, 'triangle', .32, 1.01); tone(n * 2, .16, 'sine', .14, 1.02, .02); noise(.05, 1800, .25, .8, 600); },
  pearl() { const t = performance.now(); pearlN = t - pearlT < 600 ? pearlN + 1 : 0; pearlT = t; tone(note(5 + pearlN % 10), .12, 'sine', .13); },
  hurt() { sample('ouch', .8) || tone(400, .3, 'sawtooth', .2, .4); noise(.12, 200, .6, .7); },
  chomp() { sample('chomp', 1) || noise(.2, 200, .8, .8, 80); tone(70, .3, 'sine', .5, .5); },
  burp() { sample('burp', .9); }, lata() { sample('lata', .9) || noise(.2, 3000, .3, 3, 5000); [0, 2, 4, 7].forEach((n, i) => tone(note(n + 3), .25, 'triangle', .16, 0, .12 + i * .07)); },
  splash() { sample('splash', .9) || noise(.8, 1200, .5, .5, 300); },
  smash() { noise(.12, 2400, .4, 1, 500); tone(220, .12, 'square', .12, .4); }, zap() { noise(.25, 3200, .35, 4, 900); tone(1200, .2, 'sawtooth', .1, .2); },
  no() { tone(150, .09, 'square', .1, .8); }, ui() { tone(520, .06, 'triangle', .18, 1.3); }, buy() { [0, 2, 4].forEach((n, i) => tone(note(n + 5), .2, 'triangle', .2, 0, i * .07)); },
  heal() { [0, 4, 5].forEach((n, i) => tone(note(n + 3), .3, 'sine', .22, 0, i * .08)); }, cafe() { [0, 1, 2, 3, 4, 5, 6].forEach(n => tone(note(n), .12, 'square', .09, 0, n * .045)); noise(1.6, 500, .3, .8, 2400); },
  warn() { tone(880, .07, 'square', .07); tone(880, .07, 'square', .07, 0, .12); }, moon() { [0, 2, 3, 5, 7, 8, 10].forEach((n, i) => tone(note(n), .7, 'triangle', .2, 0, i * .11)); },
};
export function buzz(p) { try { opts.sfx && navigator.vibrate && navigator.vibrate(p); } catch {} }

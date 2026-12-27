// Las voces por radio en vuelo y la radio del hangar, que se sintoniza a mano.
import { FRASES, AUDIO } from './voces-datos.js';
import { ESTACIONES } from './papeles.js';
import { RAREZAS } from './rarezas.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Voces {
  constructor(son) { this.s = son; this.b = {}; this.cola = []; this.dicho = {}; this.t = 0; this.libre = 0; this.alHablar = null; this.activa = null; }
  // Primero las voces que se oyen en cualquier vuelo; el resto llega de a una, sin apuro
  async cargar() { const c = this.s.c; if (!c || this._c) return this._c; const trae = async (g) => { try { const r = await fetch(`recursos/voces/${g}.mp3`); if (!r.ok) throw new Error(r.status); this.b[g] = await r.arrayBuffer(); } catch (e) { console.warn('voz', g, e); } }, YA = ['torre', 'meca', 'paso', 'mundo'].filter((g) => AUDIO[g]); return this._c = Promise.all(YA.map(trae)).then(async () => { for (const g of Object.keys(AUDIO)) if (!this.b[g]) await trae(g); }); }
  // Radio de avión: banda angosta, un poco saturada, con soplido y el chasquido del botón
  canal() {
    if (this.en) return this.en; const c = this.s.c, n = (t, f, q) => { const x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; return x; }, e = c.createGain(), w = c.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 1.1) / Math.tanh(1.1); } w.curve = cu;
    const sal = c.createGain(); sal.gain.value = 1.15; e.connect(n('highpass', 300, 0.7)).connect(n('peaking', 1700, 0.9)).connect(w).connect(n('lowpass', 4200, 0.7)).connect(sal).connect(this.s.sal); this.gSal = sal; e.gain.value = 1;
    this.so = c.createBufferSource(); this.so.buffer = this.s.ruidoB; this.so.loop = true; this.gs = c.createGain(); this.gs.gain.value = 0; this.so.connect(this.gs).connect(e); this.so.start(); return this.en = e;
  }
  claridad(q) { if (this.s.listo) { this.canal(); this.s.a(this.gSal.gain, 1.15 * q, 0.05); } } // cuánto se entiende una señal lejana
  // Los pedazos grabados que forman una frase. El parte del tiempo se arma con palabras sueltas, como lo leería alguien
  partes(g, x0) {
    const x = FRASES[g]?.[x0] || x0, A = AUDIO[g]; if (!A || !this.b[g]) return null; if (A[x]) return [[x, 0]]; if (g !== 'paso') return null; const k = `${g}|${x}`; this.arm ||= {}; if (k in this.arm) return this.arm[k];
    const nor = (t) => t.toLowerCase().replace(/[.,;:¿?¡!…]/g, '').split(/\s+/).filter(Boolean); this.fr ||= Object.keys(A).map((t) => [nor(t), t]).sort((a, b) => b[0].length - a[0].length); const T = x.split(/\s+/), W = T.map((t) => nor(t)[0] || ''), R = []; let i = 0;
    while (i < W.length) { const f = this.fr.find(([w]) => w.every((q, n) => W[i + n] === q)); if (!f) return this.arm[k] = null; i += f[0].length; R.push([f[1], i >= W.length ? 0 : /[.!?…]$/.test(T[i - 1]) ? 0.42 : /[,;:]$/.test(T[i - 1]) ? 0.14 : 0.02]); } return this.arm[k] = R;
  }
  clip(g, x) { return this.partes(g, x) ? 1 : null; }
  // Se decodifica solo lo que está por sonar; guardarlo todo abierto ocuparía demasiada memoria en un teléfono
  pedir(g, x) {
    const P = this.partes(g, x); if (!P) return true; this.dec ||= new Map(); let listo = true;
    for (const [t] of P) { const k = `${g}|${t}`; let e = this.dec.get(k); if (!e) { e = { b: null }; this.dec.set(k, e); const [o, n] = AUDIO[g][t]; Promise.resolve(this.s.c.decodeAudioData(this.b[g].slice(o, o + n))).then((b) => { e.b = b; }, () => { e.mal = 1; }); if (this.dec.size > 40) this.dec.delete(this.dec.keys().next().value); } else { this.dec.delete(k); this.dec.set(k, e); } if (!e.b && !e.mal) listo = false; } return listo;
  }
  sonar(g, x, destino, t = 0) {
    const P = this.partes(g, x); if (!P) return 0; if (!this.pedir(g, x)) return 0; const c = this.s.c; let q = t; this.activas = []; for (const [f, pausa] of P) { const b = this.dec.get(`${g}|${f}`)?.b; if (b) { const s = c.createBufferSource(); s.buffer = b; s.connect(destino); s.start(c.currentTime + q); this.activas.push(s); } q += AUDIO[g][f][2] + pausa; } this.activa = { stop: () => { for (const s of this.activas) try { s.stop(); } catch { /* ya terminó */ } } }; return q - t;
  }
  dura(g, x) { const P = this.partes(g, x); return P ? P.reduce((s, [f, p]) => s + AUDIO[g][f][2] + p, 0) : Math.max(1.3, 0.5 + x.length * 0.062); }
  // Pide una frase de las que se repiten. No la dice dos veces antes de minuto y medio, ni se encima con otra
  decir(g, id, { vence = 3, otra = 90, urge = false } = {}) { const k = g + id, x = FRASES[g]?.[id]; if (!x || this.t - (this.dicho[k] ?? -1e9) < otra || this.cola.some((q) => q.k === k)) return false; if (urge) this.cola = this.cola.filter((q) => q.fijo); this.cola.push({ g, x, k, hasta: this.t + vence }); return true; }
  // Una línea de la historia: siempre se dice, en orden. aire: sin efecto de radio
  di(g, x0, { vence = 60, aire = false, urge = false, pausa = 0.35, luego } = {}) { const x = this.trad?.(x0) ?? x0; if (urge) { this.cola = []; if (this.hablando) this.fin = this.t; } this.cola.push({ g, x, k: g + x, hasta: this.t + vence, fijo: true, aire, pausa, luego }); return true; }
  get ocupada() { return !!(this.hablando || this.cola.length); }
  callar() { this.cola = []; try { this.activa?.stop?.(); } catch { /* ya terminó */ } if (this.hablando) { this.hablando = false; if (this.s.listo && this.gs) this.s.a(this.gs.gain, 0, 0.02); } this.libre = this.t; this.alHablar?.(''); this.duck(false); }
  vuelo() { this.dicho = {}; this.cola = []; this.libre = this.t + 0.6; }
  duck(si) { if (this.s.listo) this.s.a(this.s.fx.gain, si ? 0.42 : 1, 0.12); }
  actualizar(dt) {
    this.t += dt; if (this.hablando && this.t > this.fin) { const q = this.q; this.hablando = false; this.alHablar?.(''); this.duck(false); if (this.s.listo && !q.aire) { if (this.gs) this.s.a(this.gs.gain, 0, 0.02); this.s.rafaga(0.05, 'bandpass', 1900, 900, 0.10, 0, 0, 1.5); } this.libre = this.t + (q.fijo ? q.pausa : 2.2); q.luego?.(); } if (this.hablando || this.t < this.libre) return;
    this.cola = this.cola.filter((q) => q.fijo || q.hasta > this.t); const pr = this.cola[0]; if (!pr) return; if (this.s.listo && !this.pedir(pr.g, pr.x) && (pr.esp = (pr.esp || 0) + dt) < 0.9) return; const q = this.cola.shift(); this.dicho[q.k] = this.t; let d = this.dura(q.g, q.x);
    if (this.s.listo) { if (q.aire) { if (!this.limpia) { this.limpia = this.s.c.createGain(); this.limpia.gain.value = 0.95; this.limpia.connect(this.s.sal); } this.sonar(q.g, q.x, this.limpia, 0.05); d += 0.1; } else { const e = this.canal(); this.s.rafaga(0.05, 'bandpass', 1500, 2300, 0.10, 0, 0, 1.5); this.s.a(this.gs.gain, 0.007, 0.03); this.sonar(q.g, q.x, e, 0.12); d += 0.2; } this.duck(true); }
    this.hablando = true; this.q = q; this.fin = this.t + d + 0.1; this.alHablar?.(q.x, q.g);
  }
}

// Radio de válvulas. Lo argentino y lo de afuera de 1961, con su estática y sus silbidos
export class Radio {
  constructor(son, voces) { this.s = son; this.v = voces; this.t = 0; this.q = {}; this.prox = {}; this.paso = {}; }
  armar() {
    const s = this.s, c = s.c, n = (t, f, q, g) => { const x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; if (g) x.gain.value = g; return x; }; this.sal = c.createGain(); this.sal.gain.value = 0; this.en = c.createGain(); this.en.connect(n('highpass', 210, 0.7)).connect(n('peaking', 900, 1.2, 5)).connect(n('lowpass', 3700, 1)).connect(this.sal).connect(s.sal);
    this.g = {}; for (const e of ESTACIONES) { const g = c.createGain(); g.gain.value = 0; g.connect(this.en); this.g[e.id] = g; } for (const e of RAREZAS) { const g = c.createGain(); g.gain.value = 0; g.connect(this.en); this.g[e.id] = g; } s.mus.connect(this.g.musica);
    const r = c.createBufferSource(); r.buffer = s.ruidoB; r.loop = true; this.gr = c.createGain(); this.gr.gain.value = 0; r.connect(this.gr).connect(this.en); r.start(); this.sil = c.createOscillator(); this.gSil = c.createGain(); this.gSil.gain.value = 0; this.sil.connect(this.gSil).connect(this.en); this.sil.start(); this.lista = true;
  }
  nota(f, t, dur, vol, a, tipo = 'sine') { const c = this.s.c, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.setValueAtTime(vol, t + Math.max(0.01, dur - 0.012)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(a); o.start(t); o.stop(t + dur + 0.02); }
  campana(f, t, vol, a) { const c = this.s.c; for (const [k, v, d] of [[1, 1, 2.6], [2.02, 0.6, 1.7], [2.76, 0.4, 1.1], [5.4, 0.2, 0.5]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g).connect(a); o.start(t); o.stop(t + d + 0.1); } }
  guitarra(m, t, vol, a) { const c = this.s.c; (this.cu ||= {})[m] ??= this.s.cuerda(hz(m)); const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.cu[m]; g.gain.value = vol; s.connect(g).connect(a); s.start(t); }
  programar(id, t) { // agenda lo que sigue en esa estación y devuelve cuándo volver a preguntar
    const a = this.g[id], i = this.paso[id] = (this.paso[id] ?? -1) + 1, r = Math.random;
    if (id === 'torre') { const L = ['libre', 'reves', 'final', 'nafta', 'lejos', 'linda', 'tren', 'bajito']; const f = L[i % L.length]; if (this.v.b.torre && !this.v.pedir('torre', f)) { this.paso[id]--; return t + 0.3; } const d = this.v.b.torre ? this.v.sonar('torre', f, this.v2(a), 0.1) : 0; return t + d + 5 + r() * 6; }
    if (id === 'milonga') { const AC = [[40, 47, 52, 55, 59], [40, 47, 52, 55, 60], [45, 52, 57, 60, 64], [47, 51, 57, 59, 63]], c = AC[Math.floor(i / 2) % 4], P = [0, 2, 3, 1, 4, 3, 0, 3], T = 0.235; P.forEach((n, k) => { if (r() > 0.06) this.guitarra(c[n], t + k * T + r() * 0.008, k === 0 || k === 3 || k === 6 ? 0.62 : 0.32, a); }); if (i % 4 === 3) [71, 69, 67, 66].forEach((m, k) => this.guitarra(m, t + (k + 4) * T, 0.36, a)); return t + 8 * T; }
    if (id === 'rio') { if (i % 8 === 0 && this.v.b.mundo && !this.v.pedir('mundo', 'rio')) { this.paso[id]--; return t + 0.3; } if (i % 8 === 0 && this.v.b.mundo) return t + this.v.sonar('mundo', 'rio', a, 0.2) + 0.8; const AC = [[41, 57, 60, 64, 67], [43, 58, 62, 65, 69], [48, 55, 59, 62, 64], [45, 55, 58, 61, 66]], c = AC[Math.floor((i % 8) / 2) % 4], T = 0.21; for (const k of [0, 3, 6, 10, 13]) for (const m of c.slice(1)) this.guitarra(m, t + k * T + r() * 0.01, 0.21, a); for (const k of [0, 6, 8, 14]) this.guitarra(k % 8 ? c[0] + 7 : c[0], t + k * T, 0.5, a); return t + 16 * T; }
    if (id === 'roma') { const k = i % 4; if (k === 0 && this.v.b.mundo && !this.v.pedir('mundo', 'roma')) { this.paso[id]--; return t + 0.3; } if (k === 0 && this.v.b.mundo) return t + this.v.sonar('mundo', 'roma', a, 0.2) + 1.2; if (k === 1) { for (let j = 0; j < 6; j++) this.nota(1000, t + j, j === 5 ? 0.5 : 0.1, 0.16, a); return t + 7.2; } const c = this.s.c; for (let j = 0; j < 7; j++) { const o = c.createOscillator(), g = c.createGain(), q = t + j * 0.31 + (j > 3 ? 0.4 : 0), f = 2300 + 260 * Math.sin(j * 2.1); o.frequency.setValueAtTime(f, q); o.frequency.linearRampToValueAtTime(f * 1.28, q + 0.06); o.frequency.linearRampToValueAtTime(f * 0.92, q + 0.2); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(0.10, q + 0.02); g.gain.linearRampToValueAtTime(0, q + 0.22); o.connect(g).connect(a); o.start(q); o.stop(q + 0.25); } return t + 4.4; } // el pajarito mecánico que la radio italiana ponía entre programas
    if (id === 'morse') { const M = '...- ...- ...- / -.. . / -.- .-. -- / -.- .-. -- / ', u = 0.075; let q = t; for (const ch of M) { if (ch === '.') { this.nota(640, q, u, 0.2, a); q += 2 * u; } else if (ch === '-') { this.nota(640, q, 3 * u, 0.2, a); q += 4 * u; } else q += ch === '/' ? 3 * u : 2 * u; } return q + 1.6; }
    if (id === 'moscu') { if (i % 3 === 2 && this.v.b.mundo && !this.v.pedir('mundo', 'moscu')) { this.paso[id]--; return t + 0.3; } if (i % 3 === 2 && this.v.b.mundo) return t + this.v.sonar('mundo', 'moscu', a, 0.3) + 2; const S = [[67, 64, 62, 55], [55, 62, 64, 60]][i % 3 % 2]; S.forEach((m, k) => this.campana(hz(m - 5), t + k * 0.95, 0.20, a)); return t + 5; }
    return t + 1;
  }
  v2(a) { if (!this._v2) { const c = this.s.c, w = c.createWaveShaper(), cu = new Float32Array(129); for (let i = 0; i < 129; i++) cu[i] = Math.tanh((i / 64 - 1) * 1.1); w.curve = cu; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 500; const g = c.createGain(); g.gain.value = 0.5; w.connect(f).connect(g).connect(a); this._v2 = w; } return this._v2; }
  // cerca: 0 en el hangar, 1 parado frente a la radio
  actualizar(dt, dial, cerca, prendida) {
    const s = this.s; if (!s.listo) return; if (!this.lista) this.armar(); this.t += dt; const vol = prendida ? 0.22 + cerca * 0.62 : 0; s.a(this.sal.gain, vol, 0.15); if (!prendida) { s.sintonia = 0; return; } let m = 0, dist = 1, cual = null; const ya = s.c.currentTime;
    for (const e of ESTACIONES) { const d = Math.abs(dial - e.x), q = Math.exp(-((d / 0.021) ** 2)); this.q[e.id] = q; if (d < dist) { dist = d; cual = e.id; } m = Math.max(m, q); s.a(this.g[e.id].gain, q < 0.02 ? 0 : q * (0.82 + 0.18 * Math.sin(this.t * 0.7 + e.x * 30)), 0.04); if (e.id !== 'musica' && q > 0.02) { let p = this.prox[e.id] ?? 0; if (p < ya + 0.25) this.prox[e.id] = this.programar(e.id, Math.max(p, ya + 0.05)); } }
    // Las rarezas son finas: hay que pasar despacio. Oírla tres segundos seguidos la anota
    const M = this.mundo?.(); this.rara = null; if (M && !this.tapada) for (const e of RAREZAS) { const d = Math.abs(dial - e.x), q = d < 0.03 && e.si(M.hora, M.tiempo) ? Math.exp(-((d / 0.0095) ** 2)) : 0; s.a(this.g[e.id].gain, q < 0.03 ? 0 : q, 0.04); if (q < 0.03) continue; m = Math.max(m, q); if (q > 0.4) this.rara = e; const p = this.prox[e.id] ?? 0; if (p < ya + 0.25) this.prox[e.id] = e.toca(this, Math.max(p, ya + 0.05), this.g[e.id], this.paso[e.id] = (this.paso[e.id] ?? -1) + 1); }
    if (this.rara && cerca) { this.oye = this.oida === this.rara ? (this.oye || 0) + dt : 0; this.oida = this.rara; if (this.oye > 3) { this.oye = -1e9; this.alOir?.(this.rara); } } else { this.oye = 0; this.oida = null; }
    if (this.tapada) { const y = Math.exp(-(((dial - this.tapada) / 0.02) ** 2)); m = Math.max(m, y * 0.93); } s.sintonia = this.q.musica; this.cual = this.rara ? null : m > 0.35 ? cual : null; s.a(this.gr.gain, 0.012 + 0.15 * (1 - m) * (0.7 + 0.3 * Math.sin(this.t * 2.3) * Math.sin(this.t * 0.9)), 0.05); const f = dist > 0.008 && dist < 0.045; s.a(this.gSil.gain, f ? 0.018 * (1 - dist / 0.045) : 0, 0.05); s.a(this.sil.frequency, 180 + dist * 52000, 0.03);
  }
  apagar() { if (this.lista) this.s.a(this.sal.gain, 0, 0.1); this.s.sintonia = 0; }
}

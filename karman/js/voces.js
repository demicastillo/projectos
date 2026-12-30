// Las voces por radio en vuelo.
import { FRASES, AUDIO } from './voces-datos.js';

export class Voces {
  constructor(son) { this.s = son; this.b = {}; this.cola = []; this.dicho = {}; this.t = 0; this.libre = 0; this.alHablar = null; this.activa = null; }
  // Primero las voces que se oyen en cualquier vuelo; el resto llega de a una, sin apuro
  async cargar() { const c = this.s.c; if (!c || this._c) return this._c; const trae = async (g) => { try { const r = await fetch(`recursos/voces/${g}.mp3`); if (!r.ok) throw new Error(r.status); this.b[g] = await r.arrayBuffer(); } catch (e) { console.warn('voz', g, e); } }, YA = ['torre', 'meca'].filter((g) => AUDIO[g]); return this._c = Promise.all(YA.map(trae)).then(async () => { for (const g of Object.keys(AUDIO)) if (!this.b[g]) await trae(g); }); }
  // Radio de avión: banda angosta, un poco saturada, con soplido y el chasquido del botón
  canal() {
    if (this.en) return this.en; const c = this.s.c, n = (t, f, q) => { const x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; return x; }, e = c.createGain(), w = c.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 1.1) / Math.tanh(1.1); } w.curve = cu;
    const sal = c.createGain(); sal.gain.value = 1.15; e.connect(n('highpass', 300, 0.7)).connect(n('peaking', 1700, 0.9)).connect(w).connect(n('lowpass', 4200, 0.7)).connect(sal).connect(this.s.sal); this.gSal = sal; e.gain.value = 1;
    this.so = c.createBufferSource(); this.so.buffer = this.s.ruidoB; this.so.loop = true; this.gs = c.createGain(); this.gs.gain.value = 0; this.so.connect(this.gs).connect(e); this.so.start(); return this.en = e;
  }
  claridad(q) { if (this.s.listo) { this.canal(); this.s.a(this.gSal.gain, 1.15 * q, 0.05); } } // cuánto se entiende una señal lejana
  // Los pedazos grabados que forman una frase. El parte del tiempo se arma con palabras sueltas, como lo leería alguien
  partes(g, x0) {
    const x = FRASES[g]?.[x0] || x0, A = AUDIO[g]; if (!A || !this.b[g]) return null; return A[x] ? [[x, 0]] : null;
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


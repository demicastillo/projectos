// Todo el sonido se fabrica acá: motor por explosión de cada cilindro, hélice, viento, ruedas, alarmas y música.
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), paso = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const REG = [850, 1650, 2600]; // vueltas a las que se "graba" cada toma del motor

export class Sonido {
  constructor() { this.listo = false; this.volumen = 1; this.musicaSi = true; this.camDist = 30; }
  // Hay que llamarlo desde un toque: los navegadores no dejan sonar antes
  arrancar() {
    if (this.c) { this.c.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.c = new AC({ latencyHint: 'interactive' }); } catch { return; } const c = this.c; this.sr = c.sampleRate; c.resume?.();
    this.sal = c.createGain(); this.sal.gain.value = 0.8;
    // Mezcla final: sin graves que el parlante no da, un freno suave y un tope que nunca deja pasar de 0,94.
    // El compresor del navegador sube el volumen por su cuenta; "baja" lo compensa
    const corte = c.createBiquadFilter(); corte.type = 'highpass'; corte.frequency.value = 75; corte.Q.value = 0.7; this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -13; this.comp.knee.value = 16; this.comp.ratio.value = 3; this.comp.attack.value = 0.012; this.comp.release.value = 0.22;
    const baja = c.createGain(); baja.gain.value = 0.62; const tope = c.createWaveShaper(), cu = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = i / 2048 - 1, m = Math.abs(x); cu[i] = Math.sign(x) * (m < 0.7 ? m : 0.7 + 0.24 * Math.tanh((m - 0.7) / 0.24)); } tope.curve = cu;
    this.sal.connect(corte).connect(this.comp).connect(baja).connect(tope).connect(c.destination); this.final = tope;
    this.fx = c.createGain(); this.fx.connect(this.sal); this.mus = c.createGain(); this.mus.gain.value = 0; this.directo = c.createGain(); this.mus.connect(this.directo).connect(this.sal);
    this.ruidoB = this.ruido(3); this.eco = c.createConvolver(); this.eco.buffer = this.sala(2.6); const ge = c.createGain(); ge.gain.value = 0.5; this.eco.connect(ge).connect(this.fx);
    // Motor
    this.motor = c.createGain(); this.motor.gain.value = 0; this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = 1500; this.motor.connect(this.filtro).connect(this.fx);
    this.tomas = REG.map((r, i) => { const s = c.createBufferSource(); s.buffer = this.merlin(r, i); s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g).connect(this.motor); s.start(); return { s, g, r }; });
    this.palas = c.createBufferSource(); this.palas.buffer = this.helice(); this.palas.loop = true; this.gPalas = c.createGain(); this.gPalas.gain.value = 0; this.palas.connect(this.gPalas).connect(this.fx); this.palas.start();
    this.silbo = c.createOscillator(); this.silbo.type = 'triangle'; this.gSilbo = c.createGain(); this.gSilbo.gain.value = 0; this.silbo.connect(this.gSilbo).connect(this.fx); this.silbo.start();
    // Aire, ruedas y servos
    this.viento = this.capa('bandpass', 500, 0.5); this.bufeo = this.capa('lowpass', 95, 1.2); this.rueda = this.capa('lowpass', 260, 0.8); this.servo = this.tono('sawtooth', 210, 700); this.bocina = this.tono('square', 415, 1500);
    // Chorro de cohete y de reactor: un trueno grave, un desgarro áspero que sube y baja, y el silbido de la turbina
    this.trueno = this.capa('lowpass', 190, 0.7); this.rasga = this.capa('bandpass', 750, 0.6); this.turbina = this.tono('triangle', 1900, 5200); this.gRasga = c.createGain(); this.lfo = this.capa('lowpass', 26, 0.5); this.lfo.g.disconnect(); this.lfo.g.connect(this.rasga.g.gain);
    this.pulso = 0; this.listo = true; if (this.apagado) this.sal.gain.value = 0; this.musica(); this.alArrancar?.();
  }
  buffer(seg) { const b = this.c.createBuffer(1, Math.floor(seg * this.sr), this.sr); return [b, b.getChannelData(0)]; }
  ruido(seg) { const [b, d] = this.buffer(seg); let u = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; u = 0.55 * u + 0.45 * w; d[i] = u * 1.3; } const n = 2000; for (let i = 0; i < n; i++) d[i] = d[i] * i / n + d[d.length - n + i] * (1 - i / n); return b; }
  sala(seg) { const b = this.c.createBuffer(2, seg * this.sr, this.sr); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let u = 0; for (let i = 0; i < d.length; i++) { const t = i / this.sr; u += ((Math.random() * 2 - 1) - u) * 0.18; d[i] = u * Math.exp(-t * 2.2) * (t < 0.05 ? 0.2 : 1); } } return b; }
  // Doce explosiones cada dos vueltas, ninguna igual a la otra: por eso "ronronea"
  merlin(rpm, k) {
    const ciclos = 14, T = 120 / rpm, [b, d] = this.buffer(ciclos * T), sr = this.sr, N = d.length; const cil = Array.from({ length: 12 }, (_, i) => ({ a: 0.72 + 0.5 * Math.random(), t: (Math.random() - 0.5) * 0.10, f: (i % 2 ? 128 : 152) * (0.94 + Math.random() * 0.12) }));
    for (let c = 0; c < ciclos; c++) for (let j = 0; j < 12; j++) {
      const q = cil[j], t0 = (c + (j + q.t) / 12) * T, amp = q.a * (0.85 + Math.random() * 0.3), dur = k === 0 ? 0.075 : 0.045, n = dur * sr, i0 = Math.floor(t0 * sr), f1 = q.f * (1 + k * 0.16), f2 = q.f * 3.1 * (1 + k * 0.12), f3 = q.f * 6.7; let u = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, e = Math.exp(-t * (k === 0 ? 46 : 70)); u += ((Math.random() * 2 - 1) - u) * 0.42; const s = Math.sin(6.283 * f1 * t) * 0.9 * e + Math.sin(6.283 * f2 * t + 0.6) * 0.42 * Math.exp(-t * 95) + Math.sin(6.283 * f3 * t) * 0.16 * Math.exp(-t * 170) + u * 0.55 * Math.exp(-t * 130); d[(((i0 + i) % N) + N) % N] += s * amp * Math.min(1, i / 14); }
    }
    let m = 0; for (let i = 0; i < N; i++) { d[i] = Math.tanh(d[i] * 0.6); m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < N; i++) d[i] /= m; return b;
  }
  helice() { // una vuelta de hélice a 1000 vueltas por minuto, repetida con variaciones
    const vueltas = 12, T = 0.06, [b, d] = this.buffer(vueltas * T), N = d.length; let u = 0; for (let i = 0; i < N; i++) { const f = (i / N * vueltas * 4) % 1; u += ((Math.random() * 2 - 1) - u) * 0.25; const e = Math.exp(-((f - 0.3) ** 2) / 0.012); d[i] = (Math.sin(f * 6.283) * 0.55 + Math.sin(f * 12.566 + 0.8) * 0.3 + Math.sin(f * 18.85) * 0.14) + u * e * 1.3; } return b;
  }
  capa(tipo, f, q) { const c = this.c, s = c.createBufferSource(); s.buffer = this.ruidoB; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.fx); s.start(0, Math.random() * 2); return { s, fl, g }; }
  tono(tipo, f, corte) { const c = this.c, s = c.createOscillator(); s.type = tipo; s.frequency.value = f; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = corte; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.fx); s.start(); return { s, fl, g }; }
  a(p, v, k = 0.05) { p.setTargetAtTime(v, this.c.currentTime, k); }

  actualizar(a, dt, al) {
    if (!this.listo) return; const vivo = !a.estrellado && !this.adentro, rpm = Math.max(1, a.rpm), pot = lim(a.potencia, 0, 1.2), ias = Math.max(0, a.ias), lejos = 30 / Math.max(22, this.camDist), tapa = lim(lejos * 1.3, 0.25, 1.15);
    const on = vivo && a.kW > 5 ? 1 : 0; this.a(this.motor.gain, on * (0.30 + 0.42 * pot) * tapa, on ? 0.08 : 0.02); this.a(this.filtro.frequency, 700 + 2600 * pot * pot + 900 * pot * tapa, 0.1);
    let w = this.tomas.map((t, i) => { const l = i ? REG[i - 1] : 0, r = REG[i + 1] ?? 9e9, c = t.r; return rpm <= c ? (i === 0 ? 1 : lim((rpm - l) / (c - l), 0, 1)) : i === 2 ? 1 : lim((r - rpm) / (r - c), 0, 1); });
    this.tomas.forEach((t, i) => { this.a(t.s.playbackRate, lim(rpm / t.r, 0.3, 2), 0.04); this.a(t.g.gain, Math.sqrt(w[i]) * (i === 0 ? 0.95 : 0.8)); });
    const vh = rpm * 0.479, punta = Math.hypot(vh * 0.10472 * 1.7, a.va) / (a.aire?.a || 340); this.a(this.palas.playbackRate, lim(vh / 1000, 0.05, 2.2)); this.a(this.gPalas.gain, vivo && !a.roto.helice ? (0.05 + 0.20 * pot + 0.40 * paso(0.78, 0.98, punta)) * paso(150, 500, vh) * tapa : 0);
    this.a(this.silbo.frequency, 600 + rpm * 0.62); this.a(this.gSilbo.gain, on * 0.012 * paso(1600, 3000, rpm) * tapa);
    const q = ias / 100; this.a(this.viento.g.gain, vivo ? lim(q * q * 0.22, 0, 0.75) * (1 + a.tren * 0.35 + a.flaps / 130) : 0); this.a(this.viento.fl.frequency, 260 + ias * 7); if (this.oido) { this.oi ||= this.capa('bandpass', 900, 14); this.a(this.viento.g.gain, vivo ? lim(q * q * 0.5, 0, 0.8) : 0); this.a(this.oi.fl.frequency, 260 + ias * 15); this.a(this.oi.g.gain, vivo && ias > 22 ? lim((ias - 22) / 90, 0, 0.9) : 0); } else if (this.oi) this.a(this.oi.g.gain, 0);
    this.a(this.bufeo.g.gain, vivo && !a.enSuelo ? lim((a._sep || 0) * 2.4, 0, 1.2) : 0); const suelo = vivo && a.enSuelo ? lim(Math.abs(a.vx) / 45, 0, 1) : 0; this.a(this.rueda.g.gain, suelo * 0.5); this.a(this.rueda.fl.frequency, 120 + Math.abs(a.vx) * 9);
    const mt = Math.abs(a.tren - a.mando.tren) > 0.01 && !a.roto.tren, mf = Math.abs(a.flaps - a.d.flaps[a.mando.flaps]) > 0.3 && !a.roto.flaps; this.a(this.servo.g.gain, vivo && (mt || mf) ? 0.022 : 0, 0.03); this.a(this.servo.s.frequency, mt ? 236 : 305, 0.1); if (this._mt && !mt && vivo) this.golpe(0.5, 90); this._mt = mt;
    this.pulso += dt; const b = al === 'tren' ? 1 : al === 'veloc' ? (this.pulso % 0.24 < 0.12 ? 1 : 0) : 0; this.a(this.bocina.g.gain, vivo ? b * 0.035 : 0, 0.008); this.bocina.s.frequency.value = al === 'veloc' ? 760 : 415;
    if (suelo && a.x !== undefined) { const j = Math.floor(a.x / 7.5); if (j !== this._j && Math.abs(a.vx) > 3) { this._j = j; if (a.alturaRuedas < 0.3 && a.rueda.principal.toca) this.golpe(0.10 + suelo * 0.12, 70); } }
    { const T = a.d?.tipoMotor, k = vivo && (T === 'cohete' || T === 'reactor') ? pot : 0; if (T === 'cohete') { this.a(this.motor.gain, 0); this.chorro(k, Math.exp(-(a.y || 0) / 9000), 0, tapa); } else if (T === 'reactor') this.chorro(k > 0.02 ? 0.12 + 0.5 * k * k : 0, 1, k > 0.02 ? 0.35 + 0.65 * k : 0, tapa); else this.chorro(0); if (T && T !== 'helice') for (const g of [this.motor, this.gPalas, this.gSilbo]) this.a(g.gain, 0, 0.05); }
    this.a(this.directo.gain, this.adentro ? 0 : 1, 0.2); if (this.adentro) { this.a(this.viento.g.gain, 0.012 + 0.03 * (this.soplo || 0), 0.5); this.a(this.viento.fl.frequency, 240, 0.5); } this.nMus = this.adentro ? (this.sintonia > 0.02 ? 1.1 : 0) : this.musicaSi ? (a.enSuelo || a.altura < 250 ? 0 : 0.16) : 0; this.a(this.mus.gain, this.nMus, 1.4);
  }
  // k: fuerza del chorro 0..1. aire: cuánto aire queda para que se oiga (en el vacío, solo la vibración de la nave). tur: turbina 0..1
  chorro(k, aire = 1, tur = 0, lejos = 1) { if (!this.listo) return; const v = k * (0.22 + 0.78 * aire) * lejos; this.a(this.trueno.g.gain, v * 1.05, 0.06); this.a(this.trueno.fl.frequency, 70 + 190 * k * (0.3 + 0.7 * aire), 0.1); this.a(this.rasga.g.gain, v * 0.62 * aire, 0.05); this.a(this.rasga.fl.frequency, 420 + 520 * k, 0.1); this.a(this.lfo.g.gain, v * 0.9 * aire, 0.05); this.a(this.turbina.g.gain, tur * 0.018 * lejos, 0.1); this.a(this.turbina.s.frequency, 900 + 2100 * tur, 0.25); }
  quieto() { if (!this.listo) return; for (const g of [this.motor, this.gPalas, this.gSilbo]) this.a(g.gain, 0, 0.05); for (const q of [this.bufeo, this.rueda, this.servo, this.bocina]) this.a(q.g.gain, 0, 0.03); }
  rafaga(dur, tipo, f0, f1, vol, demora = 0, eco = 0, q = 0.8) { if (!this.listo) return; const c = this.c, t = c.currentTime + demora, s = c.createBufferSource(); s.buffer = this.ruidoB; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(fl).connect(g).connect(this.fx); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(this.eco); } s.start(t, Math.random() * 2); s.stop(t + dur + 0.05); }
  golpe(vol, f = 80, demora = 0) { if (!this.listo) return; const c = this.c, t = c.currentTime + demora, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.14); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g).connect(this.fx); o.start(t); o.stop(t + 0.22); }
  toque(vs, v) { const f = lim(Math.abs(vs) / 3, 0.15, 1); this.rafaga(0.16 + f * 0.2, 'bandpass', 1500, 620, 0.35 * lim(v / 45, 0.2, 1), 0, 0.2, 3.5); this.golpe(0.35 + f * 0.7, 62); }
  explosion(dist) { const d = dist / 340; this.rafaga(3.4, 'lowpass', 900, 45, 1.7, d, 0.9); this.rafaga(0.4, 'highpass', 1500, 500, 0.5, d, 0.5); this.golpe(1.5, 62, d); const m = 0.95 * lim(1 - dist / 2600, 0.1, 1); this.rafaga(0.9, 'bandpass', 720, 190, m, d, 0.6, 0.7); this.rafaga(2.2, 'bandpass', 380, 130, m * 0.8, d + 0.05, 0.7, 0.6); for (let i = 0; i < 6; i++) this.rafaga(0.2, 'bandpass', 900 + Math.random() * 2200, 500, 0.14, d + 0.3 + Math.random() * 1.6, 0.2, 5); }
  chapuzon(dist) { const d = dist / 340; this.rafaga(1.8, 'lowpass', 2600, 240, 1.2, d, 0.4); this.golpe(1, 55, d); }
  crujido() { this.rafaga(0.5, 'bandpass', 2600, 300, 0.8, 0, 0.2, 2); this.golpe(0.9, 70); }
  respiro(k = 1) { this.rafaga(1.0, 'bandpass', 500, 1100, 0.10 * k, 0, 0, 0.9); this.rafaga(1.5, 'bandpass', 900, 330, 0.13 * k, 1.25, 0, 0.8); }
  clic() { this.rafaga(0.03, 'bandpass', 2400, 1700, 0.14, 0, 0, 2); }

  // Guitarra pulsada (cuerda simulada) sobre un colchón suave, en compás de zamba
  cuerda(f) { const [b, d] = this.buffer(2.6), n = Math.round(this.sr / f), l = new Float32Array(n); for (let i = 0; i < n; i++) l[i] = Math.random() * 2 - 1; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) l[i] = (l[i] + l[(i + 1) % n]) / 2; let p = 0; for (let i = 0; i < d.length; i++) { const q = (p + 1) % n; d[i] = l[p] * Math.min(1, (d.length - i) / 4000); l[p] = (l[p] * 0.52 + l[q] * 0.48) * 0.9975; p = q; } return b; }
  musica() {
    const hz = (m) => 440 * 2 ** ((m - 69) / 12), AC = [[45, 52, 57, 60, 64, 69], [41, 53, 57, 60, 65, 69], [48, 55, 60, 64, 67, 72], [43, 55, 59, 62, 67, 71], [45, 52, 57, 60, 64, 72], [50, 57, 62, 65, 69, 74], [40, 52, 56, 59, 64, 71], [45, 52, 57, 60, 64, 69]], ARP = [0, 3, 4, 5, 4, 3], cache = {}; let i = 0, t = this.c.currentTime + 0.4;
    const sig = () => { if (!this.c) return; if (this.c.state !== 'running' || !this.nMus) t = Math.max(t, this.c.currentTime + 0.2); while (this.nMus && t < this.c.currentTime + 0.9) {
      const ac = AC[Math.floor(i / 6) % AC.length], k = i % 6, notas = k === 0 ? [ac[0], ac[2]] : Math.random() < 0.14 && k !== 3 ? [] : [ac[ARP[k]]];
      for (const m of notas) { cache[m] ??= this.cuerda(hz(m)); const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = cache[m]; g.gain.value = (k === 0 ? 0.5 : k === 3 ? 0.42 : 0.3) * (0.85 + Math.random() * 0.3); s.connect(g); g.connect(this.mus); const e = this.c.createGain(); e.gain.value = 0.5; g.connect(e); this.ecoM ??= (() => { const v = this.c.createConvolver(); v.buffer = this.eco.buffer; const h = this.c.createGain(); h.gain.value = 0.6; v.connect(h).connect(this.mus); return v; })(); e.connect(this.ecoM); s.start(t + Math.random() * 0.012); }
      if (k === 0) for (const m of ac.slice(2, 5)) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = 'sine'; o.frequency.value = hz(m) * (1 + (Math.random() - .5) * .004); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.6); o.connect(g).connect(this.mus); o.start(t); o.stop(t + 2.7); }
      t += 0.31 + (k === 2 || k === 5 ? 0.02 : 0); i++; } setTimeout(sig, 180); }; sig();
  }
  silenciar(si) { this.callado = si; if (this.listo) this.a(this.sal.gain, si || this.apagado ? 0 : 0.8, 0.03); }
  canon(k, dist) { const d = dist / 340 * (dist > 60 ? 1 : 0); this.rafaga(0.07, 'lowpass', 2100, 380, 0.34 * k, d, 0.12); this.golpe(0.30 * k, 105, d); }
  impacto() { this.rafaga(0.09, 'bandpass', 2300, 700, 0.42, 0, 0.1, 2.5); this.golpe(0.5, 130); }
  cohetazo(k) { this.rafaga(1.3, 'bandpass', 1700, 420, 0.5 * k, 0, 0.3, 0.7); this.rafaga(0.2, 'highpass', 2200, 900, 0.25 * k); }
  llave() { for (let i = 0; i < 4; i++) this.rafaga(0.035, 'bandpass', 3400 + i * 200, 2400, 0.16, i * 0.075, 0.15, 6); this.golpe(0.22, 180, 0.32); }
  obturador() { this.rafaga(0.03, 'highpass', 3000, 2200, 0.2); this.rafaga(0.05, 'bandpass', 1800, 1200, 0.2, 0.07); }
  campanita() { if (!this.listo) return; const c = this.c, t = c.currentTime; for (const [f, v] of [[1318, 0.12], [1976, 0.07]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.7); o.connect(g).connect(this.fx); o.start(t); o.stop(t + 0.72); } }
  aplauso() { for (let i = 0; i < 26; i++) this.rafaga(0.025, 'bandpass', 1100 + Math.random() * 1300, 900, 0.05, Math.random() * 1.7, 0.4, 1.2); }
  hoja() { this.rafaga(0.22, 'bandpass', 1400, 4200, 0.10, 0, 0.1, 0.9); }
  tiza() { for (let i = 0; i < 3; i++) this.rafaga(0.06, 'bandpass', 3200 + Math.random() * 900, 2600, 0.07, i * 0.07, 0.1, 3); }
  sello() { this.golpe(0.5, 95); this.rafaga(0.08, 'lowpass', 1800, 500, 0.3); }
  soplete(seg) { this.rafaga(seg, 'highpass', 2600, 3400, 0.07, 0, 0.1); }
}

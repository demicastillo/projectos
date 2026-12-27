// Buscar una voz en la radio, de oído: hasta que la aguja no está justo, las palabras se pierden.
import { lim, boton } from './comun.js';
import { enHangar } from './comun.js';
import { SUB } from '../voces-datos.js';
const roto = (t, q, s) => (q > 0.9 ? t : [...t].map((c, i) => (c === ' ' || Math.abs(Math.sin(i * 12.9898 + s * 7.7)) < q * 1.05 ? c : '·')).join(''));
// lineas: lo que se dice; donde: 0..1 en el dial. Se repite hasta entenderlo entero una vez
export function sintonizar(H, lineas, { donde = 0.862, hora = 'amanecer', tiempo = 'despejado', antes, despues, texto = 'Girá el dial hasta que se entienda', voz = 'paso', espera: calla = 0 } = {}) {
  const k = H.k; let q = 0, D0, limpio = {}, i = 0, fin = false, dice = '', esp = 0.6 + calla;
  return H.escena(enHangar(H, {
    hora, tiempo, saltar: 'Ya lo entendí', poner(S, D) {
      D0 = D; const han = k.han(); han.foco = 'radio'; han.pose = han.copia(han.P.radio); S.fija = true; const l = (e) => k.ctl().local(e), c = S.cont; let id = null; const mover = (p) => { const u = han.enHoja('dial', p.x / han.w * 2 - 1, 1 - p.y / han.h_ * 2, true); if (u) k.pap().girar(u[0]); };
      c.onpointerdown = (e) => { if (e.target.closest('button')) return; id = e.pointerId; mover(l(e)); }; c.onpointermove = (e) => { if (e.pointerId === id) mover(l(e)); }; c.onpointerup = c.onpointercancel = () => { id = null; }; k.radio.tapada = donde; if (Math.abs(k.pap().dial - donde) < 0.08) k.pap().girar(0.2); D.guia(texto);
    },
    guion: async (D, S) => { if (antes) await antes(D, S); S.anda = true; await new Promise((ok) => { S.ok = ok; }); D.guia(''); k.voces.claridad(1); if (despues) await despues(D, S); return true; },
    paso(dt, t, S) {
      const d = Math.abs(k.pap().dial - donde); q = Math.exp(-((d / 0.02) ** 2)); k.radio.actualizar(dt, k.pap().dial, 1, true); if (!S.anda || S.hecho) return; k.voces.claridad(0.12 + q);
      if (k.voces.hablando && dice) { const x = roto(SUB[dice] || dice, q, i), o = D0.x; if (o.textContent !== x) o.textContent = x; limpio[i] = Math.min(limpio[i] ?? 1, q); D0.guia(q > 0.8 ? '' : q > 0.12 ? 'Cerca. Más despacio' : texto); }
      if (!k.voces.ocupada && (esp -= dt) <= 0) { if (dice && (limpio[i] || 0) > 0.6) limpio['ok' + i] = 1; dice = ''; if (lineas.every((_, j) => limpio['ok' + j])) { S.hecho = true; S.ok(); return; } i = (S.va = (S.va ?? -1) + 1) % lineas.length; if (i === 0 && S.va) esp = 1.2; limpio[i] = 1; dice = lineas[i]; k.voces.di(voz, dice, { pausa: 0.5 }); esp = 0.15; }
    },
    sonido() {}, cerrar(S) { const c = S.cont; c.onpointerdown = c.onpointermove = c.onpointerup = c.onpointercancel = null; k.voces.claridad(1); k.radio.tapada = null; k.radio.apagar(); },
  }));
}

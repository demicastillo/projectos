// Caminar alrededor del avión antes de volar. Lo que no se ve acá, se paga en el aire.
import * as THREE from 'three';
import { suelo } from './mundo/relieve.js';
import { boton, h } from './hoja.js';
import { pinta, unirColor } from './mundo/aeropuerto.js';
import { caja, tubo } from './modelos/formas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), lim = (v, a, b) => Math.min(b, Math.max(a, v));
// dónde: rueda, ala, borde, cola, trompa, tapa, panza
export const FALLAS = {
  goma: { n: 'Goma baja', ok: 'Goma inflada', en: 'rueda', no: (d) => d.flota || d.esquies || d.id === 'planeador', paga: 'La goma estaba baja: por eso no corría' },
  calza: { n: 'Calza puesta', ok: 'Calza afuera', en: 'rueda', no: (d) => d.flota || d.esquies, paga: 'Quedó la calza en la rueda' },
  pitot: { n: 'Funda en la toma de velocidad', ok: 'Funda guardada', en: 'borde', paga: 'La funda tapaba la toma: el reloj de velocidad está muerto' },
  traba: { n: 'Traba en el timón de profundidad', ok: 'Traba afuera', en: 'cola', paga: 'Quedó la traba puesta: la palanca casi no responde' },
  perdida: { n: 'Pérdida de combustible', ok: 'Cañito ajustado', en: 'panza', no: (d) => d.tipoMotor === 'ninguno', paga: 'Había una pérdida: se va la nafta' },
  nido: { n: 'Nido en la toma de aire', ok: 'Nido mudado', en: 'trompa', no: (d) => d.tipoMotor !== 'helice', paga: 'Había un nido en la toma: el motor levanta temperatura' },
  fisura: { n: 'Fisura en el ala', ok: 'Fisura remachada', en: 'ala', paga: 'La fisura del ala seguía ahí: aguanta menos G' },
  tapa: { n: 'Tapa del tanque floja', ok: 'Tapa cerrada', en: 'tapa', no: (d) => d.tipoMotor === 'ninguno', paga: 'El tanque quedó destapado: la nafta se vuela' },
};
const HACER = {
  goma: (R) => [pinta(caja(0, -R * .93, 0, R * 1.9, R * .3, R * .85), 0x0d0d0e), pinta(caja(R * .2, -R * .8, 0, R * 1.5, R * .2, R * 1.05), 0x1b1b1d)],
  calza: (R) => [R * 1.12, -R * 1.12].flatMap((x) => [pinta(caja(x, -R * .8, 0, R * .5, R * .42, .8), 0xe0a020), pinta(tubo([x, -R * .7, .4], [x * .2, -R * .9, .9], .015, .015, 4), 0xe9e2cf)]),
  pitot: () => [pinta(tubo([-.12, 0, 0], [.34, 0, 0], .06, .045, 8), 0xc4200e), pinta(caja(.02, -.36, 0, .13, .66, .015), 0xd02a12), pinta(caja(.02, -.28, .012, .08, .34, .01), 0xf1e9d3)],
  traba: () => [pinta(caja(0, 0, 0, .7, .1, .28), 0xc4200e), pinta(caja(-.1, -.3, .1, .13, .55, .015), 0xd02a12)],
  perdida: () => [pinta((() => { const g = new THREE.CylinderGeometry(.5, .5, .012, 22); g.scale(1.35, 1, .8); return g; })(), 0x101318), pinta((() => { const g = new THREE.CylinderGeometry(.2, .2, .013, 14); g.translate(.7, 0, .2); return g; })(), 0x101318)],
  nido: () => { const L = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .07 + (i % 5) * .017; L.push(pinta(tubo([Math.sin(i * 3.1) * .05, Math.cos(a) * r, Math.sin(a) * r], [Math.sin(i * 1.7) * .09 + .04, Math.cos(a + 1.3) * r * 1.25, Math.sin(a + 1.3) * r * 1.25], .008, .006, 3), i % 3 ? 0xb08a4a : 0x7d5f2c)); } return L; },
  fisura: () => { const L = []; let x = -.5, z = 0; for (let i = 0; i < 9; i++) { const X = x + .11, Z = (i % 2 ? .05 : -.045) + (i % 3) * .012; L.push(pinta(tubo([x, 0, z], [X, 0, Z], .014, .012, 4), 0x17100a)); x = X; z = Z; } L.push(pinta(caja(0, -.004, 0, .9, .006, .2), 0x6b3a1c)); return L; },
  tapa: () => [pinta((() => { const g = new THREE.CylinderGeometry(.13, .13, .02, 16); return g; })(), 0x0a0a0b), pinta((() => { const g = new THREE.CylinderGeometry(.14, .14, .05, 16); g.rotateZ(1.2); g.translate(-.24, .06, .05); return g; })(), 0xd8d2c0)],
};
export function sortear(d, r, desgaste = 0) { const L = Object.keys(FALLAS).filter((k) => !FALLAS[k].no?.(d)), n = r() < 0.25 + desgaste * 0.6 ? 2 : r() < 0.82 ? 1 : 0, S = []; while (S.length < n) { const k = L[Math.floor(r() * L.length)]; if (!S.includes(k) && !(k === 'calza' && S.includes('goma')) && !(k === 'goma' && S.includes('calza'))) S.push(k); } return S; }

// Devuelve las fallas que quedaron sin ver
export function revisar(dia, id, puestas, { sentido = 1, x = 640 } = {}) {
  const k = dia.k; let a, esc, yaw = 0.6, el = 0.16, D = 15, dy = 0, F = [], hechas = [], mat, marca = null, vistas = 0, listo;
  return dia.correr({
    saltar: false,
    async abrir(cont) {
      k.montar(id); esc = k.esc(); a = k.a(); esc.limpiar(); a.reiniciar({ x, sentido, tren: 1, carga: 0, cargaX: 0 }); a.eventos.length = 0; for (let i = 0; i < 120; i++) a.paso(1 / 240); const m = esc.modelo, p = m.p, d = a.d; D = lim((p.largo || 9.8) * 1.45, 11, 38); if (d.triciclo === undefined) d.triciclo = false; esc.nave.dibujar(a, 0.016, 0, null, false); m.raiz.updateMatrixWorld(true); mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .65, side: THREE.DoubleSide, fog: false });
      const ray = new THREE.Raycaster(), inv = m.raiz.matrixWorld.clone().invert(), malla = (o) => o.isMesh && o.visible && !o.userData.disco; const tocar = (o, dir) => { ray.set(o.clone().applyMatrix4(m.raiz.matrixWorld), dir.clone().transformDirection(m.raiz.matrixWorld)); const L = []; m.raiz.traverse((q) => { if (malla(q)) L.push(q); }); const q = ray.intersectObjects(L, false)[0]; return q ? q.point.clone().applyMatrix4(inv) : null; };
      const P = d.tren.principal, pu = p.punta || [-0.4, 0.05, 5.6], largo = p.largo || 9.8, X1 = Math.max(...d.puntos.map((q) => q[0])), X0 = Math.min(...d.puntos.map((q) => q[0])), lado = Math.random() < .5 ? 1 : -1, zR = p.via || (p.trenes?.[0]?.position?.z ? Math.abs(p.trenes[0].position.z) : d.id === 'p51d' ? 1.8 : 1.2);
      for (const f of puestas) {
        const F0 = FALLAS[f], g = unirColor(HACER[f](P.radio)), o = new THREE.Mesh(g, mat); let q = V(0, 0, 0); const z = pu[2];
        if (F0.en === 'rueda') q = V(P.x, P.y, lado * (d.tren.via || zR)); else if (F0.en === 'borde') { const s = tocar(V(pu[0] + 12, pu[1], lado * z * .72), V(-1, 0, 0)) || V(pu[0] + 1, pu[1], lado * z * .72); q = s; } else if (F0.en === 'cola') q = tocar(V(X0 + largo * .07, 9, lado * largo * .12), V(0, -1, 0)) || V(X0 + largo * .08, .4, lado * largo * .12);
        else if (F0.en === 'ala') { for (const kx of [0, .4, -.4, .8, 1.5, 2.4]) { const s = tocar(V(P.x - .4 + kx, 9, lado * z * .34), V(0, -1, 0)); if (s) { q = s; break; } } q.y += .012; } else if (F0.en === 'tapa') { for (const kx of [.2, 0, -.3, .7, 1.4, 2.3]) { const s = tocar(V(P.x + kx, 9, lado * z * .5), V(0, -1, 0)); if (s) { q = s; break; } } q.y += .01; } else if (F0.en === 'trompa') { const h0 = p.discos?.[0] || p.helices?.[0]; const hz = esc.nave.discos[0]?.o.position || V(X1, 0, 0); q = tocar(V(X1 + 3, hz.y - .42, hz.z + .12), V(-1, 0, 0)) || V(X1 - .3, hz.y - .35, hz.z); q.x += .04; }
        if (F0.en === 'panza') { o.position.set(a.x + .2 * sentido, suelo(a.x) + .02, lado * .5); esc.s.add(o); } else { o.position.copy(q); m.raiz.add(o); } o.userData.falla = f; F.push({ f, o });
      }
      cont.append(h('i', { class: 'punto', hidden: true })); marca = cont.querySelector('.punto'); let base = null; const P2 = new Map(); let d0 = 0; const l = (e) => k.ctl().local(e);
      cont.onpointerdown = (e) => { if (e.target.closest('button')) return; k.son.arrancar(); const p = l(e); P2.set(e.pointerId, p); base = { ...p, t: performance.now() }; };
      cont.onpointermove = (e) => { const q = P2.get(e.pointerId); if (!q) return; const p = l(e); P2.set(e.pointerId, p); if (P2.size > 1) { const [A, B] = [...P2.values()], dd = Math.hypot(A.x - B.x, A.y - B.y); if (d0) D = lim(D * d0 / dd, 5, 44); d0 = dd; } else { yaw -= (p.x - q.x) * .0075; el = lim(el + (p.y - q.y) * .004, .03, 1.1); vistas = Math.max(vistas, Math.abs(yaw - .6)); } };
      cont.onpointerup = cont.onpointercancel = (e) => { const p = l(e), si = P2.delete(e.pointerId); d0 = 0; if (!si || !base || Math.hypot(p.x - base.x, p.y - base.y) > 12 || P2.size) return; this.tocar(p); };
    },
    tocar(p) {
      let m = null, dm = 46; const C = esc.camara.c, v = V(0, 0, 0); for (const q of F) { q.o.getWorldPosition(v); const w = v.clone(), [x, y, z] = esc.proyectar(w.x, w.y, w.z); const s = Math.hypot(x - p.x, y - p.y); if (z || s > dm) continue; const r = new THREE.Raycaster(C.position, w.clone().sub(C.position).normalize(), 0, w.distanceTo(C.position) - .55), L = []; esc.modelo.raiz.traverse((o) => { if (o.isMesh && o.visible && !o.userData.falla && !o.userData.disco) L.push(o); }); if (r.intersectObjects(L, false).length) continue; dm = s; m = q; }
      if (!m) { k.son.golpe(.08, 220); return; } m.o.parent.remove(m.o); F = F.filter((q) => q !== m); hechas.push(m.f); k.son.llave(); dia.guia(FALLAS[m.f].ok); this.aviso = 2.4;
    },
    empezar() { dia.guia('Caminá alrededor: arrastrá. Tocá lo que esté mal'); this.aviso = 6; dia.botones(boton('A volar', () => { if (!listo) { listo = 1; dia.fin(F.map((q) => q.f)); } }, true)); },
    paso(dt, t) { if (this.aviso > 0 && (this.aviso -= dt) <= 0) dia.guia(''); const ce = Math.cos(el); dy += ((el < .3 ? -.4 : 0) - dy) * dt; esc.camara.fijo = { rel: [Math.sin(yaw) * ce * D, Math.max(-a.altura + 1.1, Math.sin(el) * D - .3), Math.cos(yaw) * ce * D], fov: 32, mira: [a.x, a.y - .3, 0] }; esc.dibujar(a, dt, k.viento().clima.viento, t); },
    cerrar() { const c = dia.cont; c.onpointerdown = c.onpointermove = c.onpointerup = c.onpointercancel = null; for (const q of F) q.o.parent?.remove(q.o); esc.camara.fijo = null; mat?.dispose(); },
  });
}
// Lo que hacen en vuelo las que quedaron
export function pagar(J, fallas, dt, s) {
  const a = J.a; for (const f of fallas) {
    if (f === 'goma') { if (a.enSuelo && Math.abs(a.vx) > 1) { a.vx -= Math.sign(a.vx) * 1.15 * dt; aviso(f, 6); } } else if (f === 'pitot') { s.sinVel = true; if (a.ias > 20) aviso(f, 0); } else if (f === 'traba') { a.dano.mandos = Math.max(a.dano.mandos, .72); if (Math.abs(a.mando.cabeceo) > .5 && a.va > 15) aviso(f, 0); } else if (f === 'perdida' || f === 'tapa') { a.dano.fuga = Math.max(a.dano.fuga, f === 'tapa' ? .5 : .32); if (a.va > 25) aviso(f, 0); } else if (f === 'nido') { a.temperatura += 4.2 * Math.max(0, a.potencia - .35) * dt; if (a.temperatura > 108) aviso(f, 0); } else if (f === 'fisura') { a.dano.ala = Math.max(a.dano.ala, .5); if ((a.nz ?? 1) > 2.5) aviso(f, 0); } else if (f === 'calza') { if (!s.calza) { if (a.mando.acelerador < .93) { a.vx *= .9; } else { s.tc = (s.tc || 0) + dt; a.vx *= .9; if (s.tc > 1.4) { s.calza = 1; J.son.golpe(.9, 60); J.camara.sacudon += 1.5; } } if (a.mando.acelerador > .5) aviso(f, 0); } }
  }
  function aviso(f) { if (s['a' + f]) return; s['a' + f] = 1; J.decir(FALLAS[f].paga, 5); }
}

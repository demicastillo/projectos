// Lo que comparten las escenas de tierra: los lugares, la gente a contraluz, los papeles y las pequeñas cosas de dibujo.
import * as THREE from 'three';
import { h, boton } from '../hoja.js';
import { Lienzo } from '../dialogo.js';
import { suelo } from '../mundo/relieve.js';
export { h, boton, Lienzo, THREE, suelo };
export const lim = (v, a, b) => Math.min(b, Math.max(a, v)), mez = (a, b, t) => a + (b - a) * t, suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, R = Math.random;
export const TINTA = '#1d2f55', LAPIZ = '#3a3a3e', ROJO = '#b3200e', PAPEL = '#efe6cc';
export const fuentes = () => Promise.all(['24px Letra1', '24px Letra2', '20px Maquina', '20px Plantilla', '700 16px B612', '800 16px Sofia'].map((f) => document.fonts.load(f).catch(() => {})));
export const azarFijo = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ————— La gente: siluetas a contraluz, cada una con lo suyo —————
const GENTE = {
  meca: { alto: 1.72, hombro: .25, gorra: 1, trapo: 1, panza: .04 }, torre: { alto: 1.62, hombro: .19, cola: 1, auric: 1, mujer: 1 }, nora: { alto: 1.76, hombro: .21, ala: 1, abrigo: .55, tabla: 1, mujer: 1 },
  genaro: { alto: 1.58, hombro: .23, sombrero: 1, panza: .08, abrigo: .5, cuaderno: 1 }, ledesma: { alto: 1.79, hombro: .26, militar: 1, abrigo: .72, atras: 1 }, sabattini: { alto: 1.83, hombro: .20, lentes: 1, rollo: 1, abrigo: .42 },
  irina: { alto: 1.70, hombro: .21, corto: 1, abrigo: .4, mujer: 1, atras: 1 }, duda: { alto: 1.75, hombro: .23, corto: 1, guitarra: 1 }, braulio: { alto: 1.70, hombro: .26, sombrero: 1, baston: 1 }, ponce: { alto: 1.68, hombro: .27, sombrero: 1, panza: .12 }, elena: { alto: 1.69, hombro: .20, cola: 1, abrigo: .5, mujer: 1 }, soldado: { alto: 1.76, hombro: .25, militar: 1, abrigo: .3 },
};
export function silueta(quien, { color = '#2a241d', borde = '#c79a5a', lado = 1, espaldas = false } = {}) {
  const g = GENTE[quien] || GENTE.meca, c = document.createElement('canvas'); c.width = 360; c.height = 640; const x = c.getContext('2d'), E = 600 / 1.95, H = g.alto * E, X = 180, Y = 630, p = (u, v) => [X + u * E * lado, Y - v * H];
  const forma = (L, cerr = true) => { x.beginPath(); L.forEach((q, i) => { if (!i) x.moveTo(...p(...q)); else if (q.length === 2) x.lineTo(...p(...q)); else x.quadraticCurveTo(...p(q[0], q[1]), ...p(q[2], q[3])); }); if (cerr) x.closePath(); };
  x.lineJoin = 'round'; const S = g.hombro, cad = g.mujer ? S * .82 : S * .74, pz = g.panza || 0, ab = g.abrigo;
  const cuerpo = () => {
    for (const l of [-1, 1]) { forma([[l * .02, .50], [l * (cad + .01), .50], [l * (cad - .01), .27, l * (cad * .78 + .02), .035], [l * (cad * .95 + .05), .02], [l * (cad * .95 + .06), 0], [l * .055, 0], [l * .035, .28]]); x.fill(); }
    forma([[-S * .32, .845], [-S * .96, .815, -S, .765], [-S * .98, .62, -cad * 1.02 - pz * .4, .47], [cad * 1.02 + pz * .4, .47], [S * .98 + pz, .62, S, .765], [S * .96, .815, S * .32, .845]]); x.fill();
    if (ab) { forma([[-cad * 1.1, .60], [-cad * 1.35, .50 - ab * .2, -cad * 1.42, .50 - ab * .42], [cad * 1.42, .50 - ab * .42], [cad * 1.35, .50 - ab * .2, cad * 1.1, .60]]); x.fill(); }
    x.lineCap = 'round'; x.lineWidth = E * .082; x.strokeStyle = x.fillStyle; const brazo = (l, a, b) => { x.beginPath(); x.moveTo(...p(l * (S - .035), .775)); x.quadraticCurveTo(...p(l * a[0], a[1]), ...p(l * b[0], b[1])); x.stroke(); };
    if (g.atras) { brazo(1, [S + .06, .60], [.05, .53]); brazo(-1, [S + .06, .60], [.05, .53]); } else if (g.tabla || g.cuaderno || g.trapo) { brazo(1, [S + .10, .58], [.03, .635]); brazo(-1, [S + .05, .57], [.10, .60]); } else { brazo(1, [S + .06, .62], [S + .02, .46]); brazo(-1, [S + .05, .62], [S + .03, .46]); }
    forma([[-.045, .87], [-.05, .83], [.05, .83], [.045, .87]]); x.fill(); x.beginPath(); x.ellipse(...p(0, .925), E * .083, E * .108, 0, 0, 7); x.fill();
    if (g.gorra) { forma([[-.10, .955], [-.105, 1.0, 0, 1.005], [.10, 1.0, .10, .955], [.165, .945], [.16, .935], [-.09, .94]]); x.fill(); }
    if (g.sombrero || g.ala) { const a = g.ala ? .20 : .165; forma([[-a, .952], [0, .972, a, .952], [a * .9, .94], [0, .955, -a * .9, .94]]); x.fill(); forma([[-.092, .955], [-.10, 1.03, -.03, 1.028], [0, 1.015, .03, 1.028], [.10, 1.03, .092, .955]]); x.fill(); }
    if (g.militar) { forma([[-.10, .955], [-.15, 1.0, -.13, 1.02], [0, 1.045, .13, 1.02], [.15, 1.0, .10, .955], [.15, .938], [-.09, .94]]); x.fill(); }
    if (g.cola) { forma([[-.09, .97], [-.02, 1.015, .07, .985], [.0, .99, -.085, .95]]); x.fill(); forma([[-.07, .965], [-.19, .95, -.165, .81], [-.125, .88, -.075, .90]]); x.fill(); }
    if (g.corto) { forma([[-.092, .90], [-.11, 1.01, 0, 1.0], [.11, 1.0, .088, .93], [0, .975, -.06, .94]]); x.fill(); }
    if (g.auric) { x.lineWidth = E * .02; x.beginPath(); x.ellipse(...p(0, .865), E * .10, E * .055, 0, 0, 3.1); x.stroke(); x.beginPath(); x.arc(...p(.09, .865), E * .034, 0, 7); x.arc(...p(-.09, .865), E * .034, 0, 7); x.fill(); }
    if (g.tabla) { forma([[-.06, .69], [.12, .72], [.15, .57], [-.03, .54]]); x.fill(); } if (g.cuaderno) { forma([[-.09, .67], [.07, .68], [.08, .585], [-.08, .575]]); x.fill(); } if (g.trapo) { forma([[.0, .64], [.10, .63], [.13, .53, .07, .50], [.03, .55, -.02, .56]]); x.fill(); }
    if (g.rollo) { x.lineWidth = E * .055; x.beginPath(); x.moveTo(...p(S - .03, .66)); x.lineTo(...p(S + .13, .40)); x.stroke(); } if (g.baston) { x.lineWidth = E * .02; x.beginPath(); x.moveTo(...p(S + .03, .47)); x.lineTo(...p(S + .08, .0)); x.stroke(); }
    if (g.guitarra) { x.beginPath(); x.ellipse(...p(-S - .03, .34), E * .10, E * .15, .2, 0, 7); x.fill(); x.lineWidth = E * .03; x.beginPath(); x.moveTo(...p(-S - .01, .4)); x.lineTo(...p(-S + .07, .66)); x.stroke(); }
  };
  x.save(); x.translate(3.2 * lado, -1.5); x.fillStyle = borde; cuerpo(); x.restore(); x.fillStyle = color; cuerpo();
  // Un poco de volumen: la luz entra de un costado y abajo se pierde
  x.save(); x.globalCompositeOperation = 'source-atop'; const lz = x.createLinearGradient(X - S * E * 1.5 * lado, 0, X + S * E * 1.7 * lado, 0); lz.addColorStop(0, '#00000040'); lz.addColorStop(.55, '#a9835610'); lz.addColorStop(1, '#d8ab7270'); x.fillStyle = lz; x.fillRect(0, 0, 360, 640); const ls = x.createLinearGradient(0, 0, 0, 640); ls.addColorStop(0, '#d8b88a26'); ls.addColorStop(.5, '#0000'); ls.addColorStop(1, '#0009'); x.fillStyle = ls; x.fillRect(0, 0, 360, 640);
  x.strokeStyle = '#0007'; x.lineWidth = 3; x.lineCap = 'round'; for (const l of [-1, 1]) { x.beginPath(); x.moveTo(...p(l * (S - .075), .72)); x.quadraticCurveTo(...p(l * (S - .05), .62), ...p(l * (S - .06), .54)); x.stroke(); } if (!espaldas) { x.beginPath(); x.moveTo(...p(-.05, .835)); x.lineTo(...p(0, .74)); x.lineTo(...p(.05, .835)); x.moveTo(...p(0, .74)); x.lineTo(...p(0, .5)); x.stroke(); } x.restore();
  if (g.lentes && !espaldas) { x.strokeStyle = borde; x.lineWidth = 2; for (const l of [-.033, .043]) { x.beginPath(); x.arc(...p(l, .925), E * .024, 0, 7); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.95 * 360 / 600, 1.95 * 640 / 600), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .02, fog: false, side: THREE.DoubleSide })); m.geometry.translate(0, 1.95 * 640 / 600 / 2 - .03, 0); m.userData.t = Math.random() * 9; m.renderOrder = 3; return m;
}

// ————— Dentro del hangar —————
// o: {cam, mira, fov, gente:[[quien,x,z,{…}]], hora, tiempo, poner(han,E), paso(dt,t,E), sonido, guion(D,E)}
export function prepararHangar(k, hora = 'tarde', tiempo = 'despejado') {
  const E = k.esc(), a0 = (k.montar('p51d'), k.a()); E.limpiar(); E.camara.fijo = null; a0.fuerzaExtra = null; a0.reiniciar({ x: 655, carga: 0, cargaX: 0 }); a0.mando.freno = 1; a0.mando.acelerador = 0; a0.eventos.length = 0; k.pap().todo(); k.cielo(hora, tiempo); const han = k.han(); han.entrar(a0); han.libre(true); han.iluminar(); return han;
}
export function enHangar(H, o) {
  const k = H.k, V = (p) => new THREE.Vector3(...p), S = H.S = { H, k, g: new THREE.Group(), gente: {}, tw: null };
  S.camara = (cam, mira, fov = 38, seg = 1.6) => { const han = k.han(), q = han.mirar(V(cam), V(mira), fov); if (!seg) { S.tw = null; han.pose = q; return; } S.tw = { de: han.copia(han.pose), a: q, t: 0, seg }; };
  S.persona = (n, x, z, op = {}) => { const m = silueta(op.como || n, op); m.position.set(x, op.y || 0, z); S.gente[n] = m; S.g.add(m); return m; };
  return {
    saltar: o.saltar, alSaltar: o.alSaltar, telon: o.telon, salir: o.salir,
    async abrir(cont, D) { const han = prepararHangar(k, o.hora, o.tiempo); S.han = han; S.D = D; S.cont = cont; han.s.add(S.g); han.foco = 'cine'; han.desde = null; S.camara(o.cam || [0, 1.7, 12], o.mira || [0, 1.12, 6], o.fov || 38, 0); for (const [n, x, z, op] of o.gente || []) S.persona(n, x, z, op); await fuentes(); await o.poner?.(S, D); },
    async empezar(D) { if (o.guion) { const r = await o.guion(D, S); D.fin(r ?? true); } },
    paso(dt, t) { const han = k.han(); if (S.tw) { const w = S.tw; w.t += dt; const u = suave(0, 1, w.t / w.seg); han.pose.p.lerpVectors(w.de.p, w.a.p, u); han.pose.q.slerpQuaternions(w.de.q, w.a.q, u); han.pose.f = mez(w.de.f, w.a.f, u); if (w.t >= w.seg) S.tw = null; } for (const m of Object.values(S.gente)) { m.quaternion.copy(han.c.quaternion); m.rotation.x = m.rotation.z = 0; m.scale.y = 1 + Math.sin(t * 1.5 + m.userData.t) * .004; } o.paso?.(dt, t, S); han.dibujar(dt, k.viento().clima.viento, t, k.a()); },
    sonido(dt) { k.son.adentro = true; k.son.soplo = .4; k.son.actualizar(k.a(), dt, ''); o.sonido?.(dt, S); },
    cerrar() { o.cerrar?.(S); k.han().s.remove(S.g); S.g.traverse((q) => { q.geometry?.dispose(); if (q.material && !q.material.length) { q.material.map?.dispose?.(); q.material.dispose(); } }); k.son.adentro = false; k.han().salir(); },
  };
}

// ————— Afuera, en cualquier lugar del mundo —————
// o: {p, m, fov, hora, tiempo, viento, gente:[[quien,x,z,op]], poner(S), paso(dt,t,S), guion}
export function enCampo(H, o) {
  const k = H.k, S = { H, k, g: new THREE.Group(), gente: {}, p: o.p, m: o.m, f: o.fov || 36, tw: null, t: 0 };
  S.persona = (n, x, z, op = {}) => { const m = silueta(op.como || n, op); m.position.set(x, (op.y ?? suelo(x)), z); if (op.escala) m.scale.setScalar(op.escala); m.userData.e = op.escala || 1; S.gente[n] = m; S.g.add(m); return m; };
  S.camara = (p, m, f = 36, seg = 2) => { if (!seg) { S.p = p; S.m = m; S.f = f; S.tw = null; } else S.tw = { p0: S.p, m0: S.m, f0: S.f, p, m, f, t: 0, seg }; };
  return {
    saltar: o.saltar, alSaltar: o.alSaltar, telon: o.telon, salir: o.salir,
    async abrir(cont, D) { const E = S.E = k.esc(); S.D = D; S.cont = cont; k.montar(o.avion || 'p51d'); E.limpiar(); k.a().reiniciar({ x: o.xa ?? 400 }); k.a().mando.acelerador = 0; k.cielo(o.hora || 'tarde', o.tiempo || 'despejado'); E.s.add(S.g); for (const [n, x, z, op] of o.gente || []) S.persona(n, x, z, op); await fuentes(); await o.poner?.(S, D); },
    async empezar(D) { if (o.guion) { const r = await o.guion(D, S); D.fin(r ?? true); } },
    paso(dt, t) { S.t += dt; if (S.tw) { const w = S.tw; w.t += dt; const u = suave(0, 1, w.t / w.seg), L = (a, b) => a.map((v, i) => mez(v, b[i], u)); S.p = L(w.p0, w.p); S.m = L(w.m0, w.m); S.f = mez(w.f0, w.f, u); if (w.t >= w.seg) S.tw = null; } o.paso?.(dt, t, S); for (const m of Object.values(S.gente)) { m.rotation.set(0, Math.atan2(S.p[0] - m.position.x, S.p[2] - m.position.z), 0); m.scale.y = m.userData.e * (1 + Math.sin(t * 1.5 + m.userData.t) * .004); } const s = S.suj || { x: S.m[0], y: S.m[1], alto: o.alto || 14 }; S.E.libre(S.p, S.m, S.f, s, dt, o.viento ?? -4, t, o.cerca || .4); },
    sonido(dt) { const q = k.son; if (o.sonido) o.sonido(dt, S); else { q.quieto(); if (q.listo) { q.chorro(0); q.a(q.viento.g.gain, .035 + .02 * Math.sin(S.t * .7), .3); q.a(q.viento.fl.frequency, 320, .3); } } },
    cerrar() { o.cerrar?.(S); S.E.s.remove(S.g); S.g.traverse((q) => { q.geometry?.dispose(); q.material?.map?.dispose?.(); q.material?.dispose?.(); }); S.E.limpiar(); S.E.finLibre(); if (k.son.listo) k.son.a(k.son.viento.g.gain, 0, .2); },
  };
}

// ————— Una hoja de papel a pantalla entera —————
// o: {abrir(S), paso(c,w,h,dt,t,S), abajo, mueve, arriba, guion, fondo}
export function enPapel(H, o) {
  const k = H.k, S = { H, k, t: 0 };
  return {
    saltar: o.saltar, alSaltar: o.alSaltar, telon: o.telon, salir: o.salir,
    async abrir(cont, D) { S.D = D; S.cont = cont; await fuentes(); S.l = new Lienzo(D, cont); for (const q of ['abajo', 'mueve', 'arriba']) if (o[q]) S.l[q] = (p, id) => o[q](p, S, id); await o.abrir?.(S, D); },
    async empezar(D) { if (o.guion) { const r = await o.guion(D, S); D.fin(r ?? true); } },
    paso(dt, t) { S.t += dt; const c = S.l.limpiar(o.fondo ?? '#2a2219'); o.paso?.(c, S.l.w, S.l.h, dt, S.t, S); },
    sonido(dt) { const q = k.son; q.quieto(); if (q.listo && !o.sonido) { q.chorro(0); q.a(q.viento.g.gain, .012, .4); } o.sonido?.(dt, S); }, cerrar() { o.cerrar?.(S); if (k.son.listo) k.son.a(k.son.viento.g.gain, 0, .2); },
  };
}
// Papel con fibra y renglones, dibujado una vez y guardado
const hojas = {};
export function papel(w, hh, { rayas = 0, color = PAPEL, margen = 0, cuadro = 0, viejo = 1 } = {}) {
  const K = [w | 0, hh | 0, rayas, color, margen, cuadro].join(); if (hojas[K]) return hojas[K]; if (Object.keys(hojas).length > 8) for (const q in hojas) delete hojas[q]; const e = Math.min(2, devicePixelRatio || 1), o = document.createElement('canvas'); o.width = w * e; o.height = hh * e; const c = o.getContext('2d'); c.scale(e, e); c.fillStyle = color; c.fillRect(0, 0, w, hh);
  for (let i = 0; i < w * hh / 260; i++) { c.fillStyle = i % 3 ? '#8a6f3a0c' : '#ffffff20'; c.fillRect(R() * w, R() * hh, 1 + R() * 7, .7); } if (viejo) { const m = c.createRadialGradient(w * .5, hh * .5, Math.min(w, hh) * .3, w * .5, hh * .5, Math.max(w, hh) * .72); m.addColorStop(0, '#8a682800'); m.addColorStop(1, '#6b4a1a3a'); c.fillStyle = m; c.fillRect(0, 0, w, hh); }
  if (rayas) { c.strokeStyle = '#5a7fb04d'; c.lineWidth = .8; for (let y = rayas; y < hh; y += rayas) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } } if (cuadro) { c.strokeStyle = '#5a7fb038'; c.lineWidth = .7; for (let y = 0; y < hh; y += cuadro) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let x = 0; x < w; x += cuadro) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, hh); c.stroke(); } }
  if (margen) { c.strokeStyle = '#b3200e66'; c.lineWidth = 1; c.beginPath(); c.moveTo(margen, 0); c.lineTo(margen, hh); c.stroke(); } return hojas[K] = o;
}
export function hojaEn(c, x, y, w, hh, op) { c.save(); c.shadowColor = '#0009'; c.shadowBlur = 16; c.shadowOffsetY = 5; c.fillStyle = op?.color || PAPEL; c.fillRect(x, y, w, hh); c.restore(); c.drawImage(papel(w, hh, op), x, y, w, hh); }
export function renglones(c, texto, x, y, ancho, alto) { let l = '', n = 0; for (const p of texto.split(' ')) { const q = l ? l + ' ' + p : p; if (c.measureText(q).width > ancho && l) { c.fillText(l, x, y + n++ * alto); l = p; } else l = q; } c.fillText(l, x, y + n++ * alto); return n; }
// Madera de la mesa
export function mesa(c, w, hh) { const K = 'm' + w + hh; if (!hojas[K]) { const o = document.createElement('canvas'); o.width = w; o.height = hh; const q = o.getContext('2d'); q.fillStyle = '#4a3522'; q.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 1.5) { q.fillStyle = `rgba(${y % 97 > 94 ? '10,6,3,.7' : (30 + 40 * azarFijo(y)) + ',22,10,.22'})`; q.fillRect(0, y, w, 1.5); } const g = q.createRadialGradient(w * .4, hh * .25, 20, w * .5, hh * .5, w * .75); g.addColorStop(0, '#ffd89030'); g.addColorStop(1, '#000000a0'); q.fillStyle = g; q.fillRect(0, 0, w, hh); hojas[K] = o; } c.drawImage(hojas[K], 0, 0); }

// ————— Piezas de motor —————
let mats = null; const M = () => mats ||= { bronce: new THREE.MeshStandardMaterial({ color: 0xa57a35, metalness: .85, roughness: .38 }), acero: new THREE.MeshStandardMaterial({ color: 0x9a9d9c, metalness: .85, roughness: .36 }), negro: new THREE.MeshStandardMaterial({ color: 0x23211e, metalness: .5, roughness: .6 }), goma: new THREE.MeshStandardMaterial({ color: 0x141312, roughness: .85 }), chapa: new THREE.MeshStandardMaterial({ color: 0x5b6350, metalness: .3, roughness: .65 }), rajo: new THREE.MeshBasicMaterial({ color: 0x0a0604 }) };
const cil = (r1, r2, l, seg = 28) => new THREE.CylinderGeometry(r1, r2, l, seg);
const pieza = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
// La válvula de nafta. fisura: el lado que no se mira primero
export function valvula(fisura = false) {
  const m = M(), g = new THREE.Group(), q = Math.PI / 2; g.add(pieza(cil(.036, .036, .13), m.bronce, [0, 0, 0], [0, 0, q]), pieza(new THREE.SphereGeometry(.049, 32, 22), m.bronce), pieza(cil(.03, .034, .06), m.bronce, [0, .055, 0]), pieza(cil(.042, .042, .02, 6), m.acero, [0, .088, 0]), pieza(cil(.009, .009, .05), m.acero, [0, .115, 0]));
  for (const s of [-1, 1]) { g.add(pieza(cil(.056, .056, .014), m.bronce, [s * .066, 0, 0], [0, 0, q])); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(pieza(cil(.0075, .0075, .024, 6), m.acero, [s * .066, Math.sin(a) * .045, Math.cos(a) * .045], [0, 0, q])); } }
  const pal = new THREE.Group(); pal.position.y = .135; pal.add(pieza(new THREE.BoxGeometry(.10, .012, .02), m.negro, [.042, 0, 0]), pieza(new THREE.SphereGeometry(.013, 14, 10), m.negro, [.095, 0, 0])); g.add(pal); g.userData.palanca = pal;
  if (fisura) { const P = []; for (let i = 0; i <= 9; i++) { const t = i / 9, a = Math.PI + (t - .5) * .9 + (i % 2 ? .05 : -.05), e = (t - .4) * .9 + (i % 3 ? .06 : -.04); P.push(new THREE.Vector3(Math.sin(a) * Math.cos(e) * .0496, Math.sin(e) * .0496, Math.cos(a) * Math.cos(e) * .0496)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .0011, 5), m.rajo)); } return g;
}
export function bomba() { const m = M(), g = new THREE.Group(), q = Math.PI / 2; g.add(pieza(cil(.05, .056, .09), m.acero), pieza(cil(.062, .062, .012), m.acero, [0, -.046, 0]), pieza(cil(.022, .022, .10), m.bronce, [.05, .012, 0], [0, 0, q]), pieza(cil(.022, .022, .10), m.bronce, [-.05, -.012, 0], [0, 0, q]), pieza(cil(.03, .038, .035), m.negro, [0, .062, 0])); for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.add(pieza(cil(.006, .006, .02, 6), m.negro, [Math.cos(a) * .053, -.036, Math.sin(a) * .053])); } return g; }
export function tablero() { const m = M(), g = new THREE.Group(); g.add(pieza(new THREE.BoxGeometry(.95, .5, .025), m.chapa, [0, .25, -.06])); const cano = (P, r = .013, mt = m.acero) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), 40, r, 12), mt)); cano([[-.46, .12, -.02], [-.36, .13, .02], [-.27, .16, .02], [-.255, .16, .02]]); cano([[-.09, .185, .02], [-.02, .19, .03], [.04, .24, .03], [.12, .25, .02], [.135, .25, .02]]); cano([[.265, .25, .02], [.33, .25, .03], [.38, .34, .0], [.45, .38, -.03]]); cano([[-.44, .42, -.03], [-.2, .39, .0], [.1, .43, -.01], [.4, .10, -.02]], .006, m.goma); for (let i = 0; i < 10; i++) g.add(pieza(cil(.006, .006, .01, 6), m.acero, [-.44 + i * .098, .47, -.045], [Math.PI / 2, 0, 0])); g.userData.sitios = { bomba: [-.172, .172, .02], valvula: [.2, .25, .02] }; return g; }

// Tocar o arrastrar una pieza 3D del hangar
export function rayo(han, p) { const r = rayo.r ||= new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(p.x / han.w * 2 - 1, 1 - p.y / han.h_ * 2), han.c); return r; }
export const enPlano = (han, p, punto) => { const n = new THREE.Vector3(); han.c.getWorldDirection(n); const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, punto), v = new THREE.Vector3(); return rayo(han, p).ray.intersectPlane(pl, v) ? v : punto.clone(); };
export function dedos(H, cont, f) { const o = h('div', { class: 'dedos' }), ctl = H.k.ctl(), act = new Map(); cont.append(o); o.addEventListener('pointerdown', (e) => { e.preventDefault(); H.k.son.arrancar(); try { o.setPointerCapture(e.pointerId); } catch { /* sin captura */ } const p = ctl.local(e); act.set(e.pointerId, p); f.abajo?.(p, e.pointerId); }); o.addEventListener('pointermove', (e) => { const a = act.get(e.pointerId); if (!a) return; const p = ctl.local(e); f.mueve?.({ ...p, dx: p.x - a.x, dy: p.y - a.y }, e.pointerId); act.set(e.pointerId, p); }); for (const t of ['pointerup', 'pointercancel']) o.addEventListener(t, (e) => { if (!act.delete(e.pointerId)) return; f.arriba?.(ctl.local(e), e.pointerId); }); return o; }

// Siete notas: una cajita de música, o alguien que las tararea sin darse cuenta
const NOTAS = [[76, 0], [79, .5], [83, 1], [81, 1.75], [79, 2.25], [76, 2.75], [74, 3.5], [71, 4.25]];
export function cajita(H, vol = .05, modo = 'cajita') {
  const s = H.k.son; if (!s.listo) return; const c = s.c, t0 = c.currentTime + .1; for (const [m, d] of NOTAS) { const f = 440 * 2 ** ((m - 69 - (modo === 'tararea' ? 12 : 0)) / 12), t = t0 + d * (modo === 'tararea' ? 1.35 : 1.1), g = c.createGain(), o = c.createOscillator(); g.connect(s.fx);
    if (modo === 'tararea') { o.type = 'triangle'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .12); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.2; lg.gain.value = f * .012; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 1.6, t + .1); g.gain.linearRampToValueAtTime(vol, t + .5); g.gain.linearRampToValueAtTime(0, t + .85); o.connect(g); o.start(t); o.stop(t + .9); }
    else { o.frequency.value = f; const p = c.createOscillator(), pg = c.createGain(); p.frequency.value = f * 4.02; pg.gain.setValueAtTime(vol * .35, t); pg.gain.exponentialRampToValueAtTime(.0004, t + .3); p.connect(pg).connect(s.fx); p.start(t); p.stop(t + .32); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + 1.5); o.connect(g); o.start(t); o.stop(t + 1.52); } }
}

// ————— Un cartelito en medio del negro —————
export const enNegro = (H, L, seg = 2.4) => ({ saltar: 'Seguir', salir: false, async abrir(cont) { await fuentes(); cont.append(h('div', { class: 'negro' }, ...L.map((t, i) => h(i ? 'p' : 'h2', {}, t)))); }, async empezar(D) { await D.espera(seg); D.fin(true); }, sonido() { H.k.son.quieto(); } });

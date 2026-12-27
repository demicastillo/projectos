import { h, boton, enHangar, enCampo, enPapel, lim, suave, mez, THREE, papel, hojaEn, mesa, suelo, tablero, bomba, valvula, prepararHangar, TINTA, LAPIZ, renglones, azarFijo } from './comun.js';
import { Manos, lona } from './manos.js';
import { sintonizar } from './dial.js';
import { reconstruir, pared } from './acta.js';
import { despegar, irA, aterrizar } from '../misiones.js';
import { FLOTA } from '../fisica/flota.js';
export const AVES = ['Chimango', 'Benteveo', 'Hornero', 'Carancho', 'Chingolo', 'Calandria', 'Martineta', 'Biguá'];
const telegrama = (...L) => h('div', { class: 'tele' }, h('h3', {}, 'Correos y Telecomunicaciones'), ...L.map((t) => h('p', {}, t)));

// ————— La llave —————
async function llave(H) {
  const k = H.k, x = H.x; x.pj ||= { nombre: '', hijo: true, ave: 'Chimango', campera: 0, casco: 0 }; const pj = x.pj;
  await H.escena(enCampo(H, {
    p: [2100, 3.1, 34], m: [2140, 9, -400], fov: 44, hora: 'manana', tiempo: 'nublado', saltar: false,
    poner(S) { const c = S.cont; c.append(h('div', { class: 'ventanilla' })); S.x = 2100; },
    paso(dt, t, S) { S.x += dt * 15; const y = suelo(S.x) + 2.7 + Math.sin(t * 9) * .02 + Math.sin(t * 5.3) * .03 + Math.max(0, Math.sin(t * .9) - .93) * 1.2; S.p = [S.x, y, 36]; S.m = [S.x + 40, y + 5 + Math.sin(t * 6.1) * .5, -400]; },
    sonido(dt, S) { const s = H.k.son; s.quieto(); if (!s.listo) return; const b = S.b ||= { a: H.capa('bus', 'lowpass', 120, 1), b: H.capa('ripio', 'bandpass', 700, .5) }; s.a(b.a.g.gain, .5 + .1 * Math.sin(S.t * 2.1), .3); s.a(b.b.g.gain, .07 + .05 * Math.max(0, Math.sin(S.t * 1.7) * Math.sin(S.t * 5.1)), .1); s.a(s.viento.g.gain, .03, .3); if (Math.random() < dt * 1.4) s.golpe(.12 + Math.random() * .2, 60); },
    cerrar(S) { const s = H.k.son; if (s.listo && S.b) for (const q of [S.b.a, S.b.b]) s.a(q.g.gain, 0, .15); },
    guion: async (D, S) => {
      await D.espera(2.4); const T = telegrama('INTERESADO MUSTANG ARRIETA STOP', 'CUARENTA MIL DESARMADO POR KILO STOP', 'PASO JUEVES STOP', 'PONCE CHATARRAS'); S.cont.append(T); k.son.hoja(); D.botones(boton('Guardarlo', () => S.ok(), true)); await new Promise((r) => { S.ok = r; }); T.remove();
      const pinta = () => { const f = (n, ops, v, pon) => [h('b', {}, n), h('div', { class: 'ops' }, ops.map(([q, t]) => h('button', { class: q === v ? 'activo' : '', 'aria-pressed': q === v, on: () => { pon(q); k.son.clic(); pinta(); } }, t)))]; const i = h('input', { value: pj.nombre, maxlength: 14, placeholder: 'Arrieta', 'aria-label': 'Nombre', autocomplete: 'off' }); i.oninput = () => { pj.nombre = i.value.trim(); }; for (const e of ['touchmove', 'pointerdown']) i.addEventListener(e, (q) => q.stopPropagation());
        const o = h('div', { class: 'doc' }, h('b', {}, 'Nombre'), i, ...f('De Elena,', [[true, 'hijo'], [false, 'hija']], pj.hijo, (v) => { pj.hijo = v; }), ...f('Indicativo', AVES.map((a) => [a, a]), pj.ave, (v) => { pj.ave = v; H.canta?.(v); }), ...f('Campera', [[0, 'Cuero'], [1, 'Azul'], [2, 'Lana cruda']], pj.campera, (v) => { pj.campera = v; }), ...f('Casco', [[0, 'Cuero'], [1, 'Blanco'], [2, 'Rojo']], pj.casco, (v) => { pj.casco = v; })); S.o?.remove(); S.cont.append(S.o = o); };
      pinta(); D.botones(boton('Bajar del colectivo', () => S.ok(), true)); await new Promise((r) => { S.ok = r; }); S.o.remove(); H.guardar(); H.vestir(); k.son.rafaga(1.2, 'highpass', 900, 2600, .2); await D.espera(.6);
    },
  }));
}

// ————— Usted es, y armarlo con las manos —————
const PARTES = (p) => [p.timon, ...p.flaps.map((q) => q.o), ...p.alerones.map((q) => q.o), p.elevador, p.palasGrupo];
async function manos(H) {
  const k = H.k; let L, M;
  await H.escena(enHangar(H, {
    hora: 'manana', cam: [-3.4, 1.65, 7.4], mira: [.3, 1.3, -1], fov: 40, gente: [['meca', 2.1, 2.2, {}]], saltar: 'Saltar',
    poner(S, D) { const m = k.esc().modelo, p = S.p = m.p; p.palasGrupo.visible = false; L = lona(m.raiz); for (const o of PARTES(p)) o.visible = false; k.han().lugar.add(L); L.position.y = .02; S.cab = k.a().aleron; M = S.manos = new Manos(H, S, D); S.gente.meca.position.set(2.4, 0, 2.6); },
    paso(dt, t, S) { S.tarea?.(dt, t); const a = k.a(), p = S.p; if (S.libre) { a.aleron += ((S.ga || 0) - a.aleron) * Math.min(1, dt * 12); a.elevador += ((S.ge || 0) - a.elevador) * Math.min(1, dt * 12); if (!S.agarra) { S.ga = (S.ga || 0) * Math.exp(-dt * 2); S.ge = (S.ge || 0) * Math.exp(-dt * 2); } const vis = PARTES(p).map((o) => o.visible); k.esc().modelo.actualizar(a, dt); PARTES(p).forEach((o, i) => { o.visible = vis[i]; }); p.helice.rotation.x = .42; } S.motas?.(dt); },
    cerrar(S) { for (const o of PARTES(S.p)) o.visible = true; k.han().lugar.remove(L); L.geometry.dispose(); k.a().aleron = k.a().elevador = 0; },
    guion: async (D, S) => {
      const p = S.p; await D.espera(1.2); await D.decir('meca', 'Está cerrado, {señor|señorita}.'); const i0 = await D.elegir(['(mostrar la llave)'], null); await D.espera(.5); await D.decir('meca', 'La de Delia.', { pausa: .6 });
      const r = await D.elegir(['Murió en febrero.', 'Vengo a venderlo.']); H.v.llave = r; await D.decir('meca', r === 0 ? 'Me mandaba dulce de membrillo para las fiestas.' : r === 1 ? 'Se deben nueve años de hangar. Con lo de Ponce no llega.' : 'Tiene las manos limpias. Le va a durar poco.', { pausa: .7 });
      await D.decir('meca', 'La lona. Agarrá de allá.'); let son = 0; await M.tirar({ texto: 'Tirá de la lona', largo: 520, paso: (u) => { L.position.set(u * 3.4, .02, u * 5.2); L.scale.set(1 - u * .25, 1 - u * .93, 1 - u * .35); if (u - son > .06) { son = u; k.son.rafaga(.22, 'bandpass', 700 + u * 900, 420, .14, 0, 0, .7); } } }); L.visible = false; k.son.rafaga(.7, 'lowpass', 900, 200, .3); await D.espera(.5);
      // Alerón: el que mira a la cámara
      const W = (o) => o.getWorldPosition(new THREE.Vector3()), ale = p.alerones.map((q) => q.o).sort((a, b) => W(b).z - W(a).z)[0]; const mirar = async (o, off, f = 34) => { const c = o.geometry.boundingSphere ? o.geometry.boundingSphere.center.clone() : (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere.center.clone()); o.updateWorldMatrix(true, false); c.applyMatrix4(o.matrixWorld); S.camara([c.x + off[0], c.y + off[1], c.z + off[2]], [c.x, c.y + .02, c.z], f, 1.5); await D.espera(1.55); };
      S.gente.meca.position.set(-3.9, 0, -2.3); await mirar(ale, [-1.2, 1.25, 3.1]); await M.poner(ale, 'Llevá la pieza a su lugar', { giro: [.5, .25, .2] }); S.libre = true; S.agarra = 1; const mov = (q) => { S.ga = lim((S.ga || 0) - q.dy / 60, -1, 1); }; const pr = M.probar('Movela', mov, 1.7); await D.decir('meca', 'Con esto gira.'); await pr; S.agarra = 0; for (const q of p.alerones) q.o.visible = true;
      // Elevador
      await mirar(p.elevador, [-3.2, 1.5, 3.2], 36); await M.poner(p.elevador, 'El de la cola', { giro: [.3, .2, .5] }); S.agarra = 1; const pe = M.probar('Mové la palanca: arriba y abajo', (q) => { S.ge = lim((S.ge || 0) + q.dy / 160, -.3, .4); if (Math.random() < .06) k.son.golpe(.08, 300); }, 1.9); await D.decir('meca', 'Con esto sube. Despacio.'); await pe; S.agarra = 0;
      // La tarde se va en un corte
      k.telon.classList.add('puesto'); await D.espera(.5); for (const o of [p.timon, ...p.flaps.map((q) => q.o)]) o.visible = true; k.cielo('tarde', 'despejado'); k.han().iluminar(); const T = tablero(); T.position.set(-.6, .98, 6.2); T.rotation.y = .1; T.scale.setScalar(1.25); S.g.add(T); const s = T.userData.sitios, B = bomba(), VA = valvula(); S.camara([-.5, 1.42, 7.75], [-.6, 1.27, 6.2], 34, 0); S.gente.meca.position.set(1.35, 0, 4.6); for (let i = 0; i < 6; i++) k.son.golpe(.2, 200 + i * 40, i * .16); await D.espera(.5); k.telon.classList.remove('puesto');
      const pieza = async (P, sitio, texto) => { P.position.set(...sitio); T.add(P); const ms = []; P.traverse((o) => o.isMesh && ms.push(o)); return ponerGrupo(H, S, D, M, P, texto); };
      await D.espera(.8); await D.decir('meca', 'Esta te la doy yo.', { pausa: .5 }); await pieza(B, s.bomba, 'La bomba de nafta'); let ult = 0; await M.probar('Bombeá', (q) => { ult += Math.abs(q.dy); if (ult > 60) { ult = 0; k.son.rafaga(.12, 'lowpass', 700, 240, .3); k.son.golpe(.2, 110); } B.children[4].position.y = .062 + Math.sin(performance.now() / 70) * .012; }, 2.2);
      await D.decir('meca', 'La válvula. De los dos lados.'); await girar(H, S, D, M, VA); await pieza(VA, s.valvula, 'Ahora sí, a su lugar'); await M.tirar({ texto: 'Girá la llave: que abra y que cierre', largo: 420, paso: (u) => { VA.userData.palanca.rotation.y = Math.sin(u * Math.PI * 2) * 1.5; if (Math.random() < .08) k.son.golpe(.14, 420); } }); k.son.llave();
      k.telon.classList.add('puesto'); await D.espera(.5); S.g.remove(T); p.palasGrupo.visible = true; k.cielo('ocaso', 'despejado'); k.han().iluminar(); S.gente.meca.position.set(2.2, 0, 1.9); S.camara([-3.4, 1.65, 7.4], [.3, 1.3, -1], 40, 0); await D.espera(.6); k.telon.classList.remove('puesto'); await D.espera(1); await D.decir('meca', 'Contá las tuercas. Yo ya las conté.', { pausa: .8 });
    },
  }));
}
// Una pieza hecha de varias mallas: se lleva entera
function ponerGrupo(H, S, D, M, P, texto) {
  return new Promise((ok) => {
    const han = H.k.han(); P.updateWorldMatrix(true, true); const dest = P.getWorldPosition(new THREE.Vector3()), padre = P.parent, loc = P.position.clone(), mats = []; const f = P.clone(true), mat = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .4, depthWrite: false }); f.traverse((o) => { if (o.isMesh) o.material = mat; }); padre.add(f);
    let pos = dest.clone().add(new THREE.Vector3(-.42, -.16, .32)), id = null, listo = 0; D.guia(texto); M.f = { abajo: (p, i) => { id = i; }, mueve: (p, i) => { if (i !== id || listo) return; const a = han.enPantalla([pos.x, pos.y, pos.z]), k = pos.distanceTo(han.c.position) * Math.tan(han.c.fov * Math.PI / 360) * 2 / han.h_; pos.x += p.dx * k; pos.y -= p.dy * k; }, arriba: () => { id = null; } };
    S.tarea = (dt, t) => { const [x, y] = han.enPantalla([pos.x, pos.y, pos.z]), [X, Y] = han.enPantalla([dest.x, dest.y, dest.z]), d = Math.hypot(x - X, y - Y); M.falta = [[x, y], [X, Y]]; mat.opacity = .2 + .25 * Math.sin(t * 4) ** 2; if (!listo && d < 46) { listo = .01; H.k.son.golpe(.4, 150); H.k.son.llave(); } if (listo) { listo += dt * 4; pos.lerp(dest, Math.min(1, dt * 14)); } P.position.copy(padre.worldToLocal(pos.clone())); if (listo > 1.6) { P.position.copy(loc); padre.remove(f); mat.dispose(); S.tarea = null; M.f = null; D.guia(''); ok(); } };
  });
}
// Mirar una pieza de los dos lados. Devuelve cuando se vio el revés. Se usa dos veces en toda la historia
export function girar(H, S, D, M, P, { texto = 'Girala con el dedo. De los dos lados', escala = 1.35, pos = null, tocar = null } = {}) {
  return new Promise((ok) => {
    const han = H.k.han(), c = han.c, w = c.getWorldDirection(new THREE.Vector3()), q = pos || c.position.clone().addScaledVector(w, .95); const g = new THREE.Group(); g.position.copy(q); g.scale.setScalar(escala); g.add(P); P.position.set(0, 0, 0); S.g.add(g); let ry = .25, rx = .1, visto = 0, quieto = 0; D.guia(texto); let mov = 0;
    M.f = { abajo: () => { mov = 0; }, mueve: (p) => { ry += p.dx * .011; rx = lim(rx + p.dy * .008, -1.1, 1.1); mov += Math.hypot(p.dx, p.dy); if (Math.random() < .05) H.k.son.golpe(.05, 900); }, arriba: (p) => { if (tocar && mov < 12) tocar(p, g); } };
    const cerrar = () => { S.g.remove(g); g.remove(P); P.rotation.set(0, 0, 0); P.scale.setScalar(1); S.tarea = null; M.f = null; D.guia(''); }; S.cierraGiro = () => { cerrar(); ok(); };
    S.tarea = (dt) => { g.rotation.set(rx, ry, 0); const c = Math.cos(ry); if (c < -.6) visto += dt; if (visto > .35 && c > .3 && !tocar) S.cierraGiro(); else if (visto > .35 && !tocar) D.guia('Bien. Dala vuelta otra vez'); };
  });
}

// ————— La hoja que falta —————
async function libreta(H) {
  const k = H.k, T = ['13 de julio.', 'Dijeron 2.150 kilos en seco.', 'La balanza dice otra cosa.', 'A. también la vio.']; let lx = .5, ly = .5, leido = 0, listo = null, dedo = false;
  await H.escena(enPapel(H, {
    abrir(S) { lx = .5; ly = .45; }, abajo: (p, S) => { dedo = true; }, mueve: (p, S) => { lx = p.x / S.l.w; ly = p.y / S.l.h; }, arriba: () => { dedo = false; },
    paso(c, w, hh, dt) {
      mesa(c, w, hh); const W = Math.min(620, w * .74), Hp = hh * .9, x = (w - W) / 2, y = (hh - Hp) / 2; hojaEn(c, x, y, W, Hp, { rayas: 27, margen: 52, color: '#e9dfc2' }); c.fillStyle = '#efe6cc'; for (let i = 0; i < 26; i++) { const yy = y + i * Hp / 26, z = 8 + azarFijo(i) * 11; c.beginPath(); c.moveTo(x - 1, yy); c.lineTo(x + z, yy + 3); c.lineTo(x + z * .6, yy + Hp / 26); c.lineTo(x - 1, yy + Hp / 26); c.fill(); }
      const px = lx * w, py = ly * hh, e = Math.min(1.15, Hp / 330); c.font = `${33 * e}px Letra1`; c.textAlign = 'left'; let suma = 0; T.forEach((t, i) => { const tx = x + 76, ty = y + (84 + i * 62) * e, cx = tx + 150, dx = cx - px, dy = ty - py, d = Math.hypot(dx, dy), ra = suave(150, 330, d) * (1 - suave(620, 900, d)); suma += ra; const ux = dx / (d || 1), uy = dy / (d || 1); c.globalAlpha = .04 + ra * .62; c.fillStyle = '#3b2f16'; c.fillText(t, tx + ux * 1.1, ty + uy * 1.1); c.globalAlpha = ra * .8; c.fillStyle = '#fffbe8'; c.fillText(t, tx - ux * 1.1, ty - uy * 1.1); c.globalAlpha = 1; });
      const g = c.createRadialGradient(px, py, 10, px, py, Math.max(w, hh) * .95); g.addColorStop(0, '#fff2c800'); g.addColorStop(.32, '#1a0f0430'); g.addColorStop(.75, '#0a0502b8'); g.addColorStop(1, '#050200f0'); c.fillStyle = g; c.fillRect(0, 0, w, hh); const l = c.createRadialGradient(px, py, 0, px, py, 130); l.addColorStop(0, '#fff6d2e0'); l.addColorStop(.12, '#ffe39a90'); l.addColorStop(1, '#ffd98000'); c.fillStyle = l; c.fillRect(0, 0, w, hh);
      if (suma / T.length > .7) { leido += dt; if (leido > 2.4 && listo) { listo(); listo = null; } } else leido = Math.max(0, leido - dt * .5);
    },
    guion: async (D, S) => {
      D.guia('Detrás del asiento había una libreta. Le arrancaron hojas'); await D.espera(3.2); D.guia('Arrastrá la lámpara: que la luz entre de costado'); await new Promise((r) => { listo = r; if (H.k.manual() && 0) r(); }); D.guia(''); await D.espera(1.2); H.x.paginas.includes('p13') || H.x.paginas.push('p13'); H.v.acta = 1;
      const r = await D.elegir(['¿Quién es A.?', '¿Qué dijo la balanza?', '(guardarla)'], null); H.v.libreta = r; await D.espera(.7); await D.decir('meca', 'Mañana hay que probar los frenos.', { pausa: .8 });
    },
  }));
}

// ————— De oído —————
const oidoVuelo = (H) => ({
  id: 'h1-oido', avion: 'p51d', hora: 'tarde', tiempo: 'despejado', clima: 'brisa', nafta: .5, asistido: true, oido: true, sinConsejo: true, sinAlertas: true, rasante: true, sinBotones: ['tonel'], aviso: '', salida: { x: 60 },
  paso: (J, dt) => { const a = J.a, r = J.r, v = a.ias; if (a.enSuelo || J.e.p < 1) return; r.q = (r.q ?? 4) - dt; if (r.q > 0 || J.voces.ocupada) return; const di = (t, s) => { r.q = s; J.dice('meca', t); }; if (v < 60 && J.e.p !== 2) di('Se calla. Nariz abajo.', 9); else if (v > 150) di('Chilla. Aflojá.', 11); },
  pasos: [
    { voz: ['meca', 'Los relojes están en Buenos Aires. ¿Qué hace el viento?'], cada: (J) => { if (J.a.enSuelo && J.a.ias > 49 && !J.e.ya) { J.e.ya = 1; J.dice('meca', 'Ahí. Tirá.', { urge: true }); } }, texto: (J) => (J.gases < .6 && J.a.enSuelo ? 'Motor a fondo. Escuchá cómo crece el viento' : J.e.ya && J.a.enSuelo ? J.tirar.tirar : ''), listo: (J) => !J.a.enSuelo && J.a.alturaRuedas > 35 },
    { voz: ['meca', 'No mires. Escuchá.'], texto: (J) => (J.a.mando.tren ? 'Guardá el tren' : J.a.y < 420 ? 'Subí con el silbido parejo' : ''), boton: (J) => (J.a.mando.tren ? '#b-tren' : null), listo: (J) => J.a.y > 430 && !J.a.mando.tren },
    { voz: ['meca', 'Sacale motor y no lo dejes bajar. Vas a sentir cuando se canse.'], texto: (J) => (J.e.tembló ? 'Aflojá y nariz abajo' : J.gases > .12 ? 'Motor al mínimo' : 'Sostené la nariz arriba hasta que tiemble'), cada: (J) => { if (!J.e.tembló && (J.a._sep > .22 || J.a.ias < 47 && J.a.vy < -3)) { J.e.tembló = 1; J.dice('meca', 'Eso. Ese temblor. Abajo la nariz.', { urge: true }); } }, listo: (J) => J.e.tembló && J.a._sep < .08 && J.a.ias > 60 },
    { voz: ['meca', 'Ya lo conocés. Volvé.'], entrar: (J) => { J.pista = 'karman'; }, texto: 'Motor y media vuelta: la pista quedó atrás', boton: '#b-vuelta', listo: (J) => { const a = J.a; return (900 - a.x) * a.vx > 0 && Math.abs(a.vx) > 30; } },
    { ...aterrizar('karman'), entrar: (J) => { J.pista = 'karman'; }, cada: (J) => { const a = J.a; if (!J.e.som && a.altura < 140) { J.e.som = 1; J.dice('meca', 'Buscá la sombra. Cuando te alcance, estás en el piso.'); } if (!J.e.tr && !a.mando.tren && Math.abs(a.x - 900) < 3800) { J.e.tr = 1; J.dice('meca', 'Tren.'); } }, texto: (J) => { const a = J.a, d = Math.abs(a.x - 900); return a.enSuelo ? 'Motor al mínimo y freno' : (900 - a.x) * a.vx < 0 && d > 1500 ? 'La pista quedó atrás: media vuelta' : d < 4200 && !a.mando.tren ? 'Tren abajo' : d < 3200 && a.mando.flaps < 2 ? 'Flaps' : ''; }, boton: (J) => { const a = J.a, d = Math.abs(a.x - 900); return a.enSuelo ? null : (900 - a.x) * a.vx < 0 && d > 1500 ? '#b-vuelta' : d < 4200 && !a.mando.tren ? '#b-tren' : null; } },
  ],
  alCumplir: (J) => { const v = J.bit.v; try { localStorage.setItem('karman-cap1', JSON.stringify({ m: v.m, peor: v.peor, atras: v.atras, saltos: v.saltos, paso: .25, hora: 'tarde', tiempo: 'despejado', toque: J.ultimo && { vs: J.ultimo.vs, reb: J.ultimo.rebotes } })); } catch { /* sin lugar */ } },
  fin: (J) => { const bien = J.ultimo && Math.abs(J.ultimo.vs) < 2 && !J.ultimo.rebotes; H.v.toque = bien ? 1 : 0; J.dice('meca', bien ? 'Ella también entraba larga. Me debe dos trenes.' : 'La izquierda, bien. La otra la vemos mañana.'); return { titulo: 'En el piso', texto: '', sigueRadio: true }; },
});
async function oido(H) {
  const k = H.k;
  await H.escena(enCampo(H, { p: [52, 2.1, 17], m: [66, 1.9, 0], fov: 38, hora: 'tarde', xa: 72, gente: [['ponce', 58.5, 6.5, {}], ['meca', 63.5, 6, {}]], poner(S) { k.esc().cosas.poner('camion', 55, null, 1.5, { rotY: -.35 }); S.suj = { x: 62, y: 1, alto: 16, a: k.a() }; }, paso(dt, t, S) { k.a().paso?.(1 / 240); k.esc().nave.dibujar(k.a(), dt, t, null, false); }, guion: async (D) => {
    await D.espera(1.4); await D.decir('ponce', 'Cuarenta mil. Y me llevo hasta la llave inglesa.', { pausa: .4 }); const r = await D.elegir(['No se vende.', '¿Y si vuela?']); H.v.ponce = r; await D.decir('ponce', r === 0 ? 'Todo se vende, {pibe|piba}. Es cuestión de esperar.' : r === 1 ? 'Si eso vuela, me como el sombrero.' : 'Pensalo. El kilo de aluminio no sube todos los días.'); await D.decir('meca', 'Subí. Faltan los relojes.', { pausa: .7 });
  } }));
  await H.vuelo(oidoVuelo(H));
}
async function despues(H) {
  const k = H.k;
  await H.escena(enHangar(H, { hora: 'ocaso', cam: [0, 1.6, 9.8], mira: [0, 1.25, 2], fov: 42, gente: [['meca', 2.6, 1.4], ['torre', -1.1, 4.4]], guion: async (D, S) => {
    await D.espera(1); await D.charla([['meca', 'Ponce se comió la mitad del sombrero. Quedan nueve años de hangar.'], .5, ['torre', '¿Es tuya la lapicera? Escribe horrible. Cien pesos a que no me llevás cuarenta kilos de cartas a El Cóndor. Los cien te los debo.']]); const r = await D.elegir(['Los cuarenta los llevo.', '¿Quién sos?']); H.v.lu = r; await D.decir('torre', r === 1 ? 'Lu. La torre. Todo lo que oigas ahí arriba, soy yo.' : r === 0 ? 'Epa. Dale, ya perdí. Soy Lu, la torre.' : 'No habla. Mejor, hablo yo. Lu, la torre.', { pausa: .6 });
    k.telon.classList.add('puesto'); await D.espera(.6); k.cielo('manana', 'nublado'); k.han().iluminar(); S.gente.torre.visible = false; S.persona('nora', -1.5, 4.2); const c = new THREE.Mesh(new THREE.BoxGeometry(.62, .4, .46), new THREE.MeshStandardMaterial({ color: 0x8a6638, roughness: .9 })); c.position.set(1.05, .2, 5.4); c.rotation.y = .3; S.g.add(c); S.gente.meca.position.set(1.75, 0, 4.4); await D.espera(.5); k.telon.classList.remove('puesto');
    const T = telegrama('REMITO 118', 'UN CAJÓN. RELOJES DE TABLERO, NORTH AMERICAN, NUEVOS.', 'CORTESÍA, CNEL. LEDESMA.'); S.cont.append(T); k.son.hoja(); D.botones(boton('Abrir el cajón', () => S.ok(), true)); await new Promise((r) => { S.ok = r; }); T.remove(); D.botones(); k.son.crujido(); await D.espera(.6);
    const q = await D.elegir(['¿Quién es Ledesma?', '¿Los ponemos?']); H.v.remito = q; await D.decir('meca', q === 0 ? 'Alguien que no regala.' : 'Pasame la de once.', { pausa: .7 });
    await D.charla([['nora', 'Vendelo, darling. A Azul vuelve un micro los viernes. Te lo pago yo.'], .2]); const n = await D.elegir(['Me quedo.', '¿Usted la conoció?']); H.v.nora1 = n; await D.decir('nora', n === 1 ? 'Everybody knew her. Comé algo, estás {flaco|flaca} como un cable.' : n === 0 ? 'Of course you are. Sos {hijo|hija} de quien sos.' : 'Bloody silence. Eso también es de familia.');
  } }));
}

// ————— Cartas a El Cóndor —————
const PARTE1 = ['Paso del Viento, siete horas.', 'Viento del oeste, veinticinco nudos, rachas.', 'Techo, nueve mil pies.', 'Hielo en el carburador de seis mil para arriba.', 'Por el valle se pasa.'];
async function correo(H) {
  await sintonizar(H, PARTE1, {
    antes: async (D) => { await D.decir('meca', 'Las siete. Voy a ver los tanques.', { pausa: .4 }); H.k.son.clic(); await D.espera(.3); },
    despues: async (D) => { await D.charla([['torre', 'Es la viuda de Suárez. Nora le vio el anillo. No contesta: le pedí la hora y me dio la presión.'], .3, ['torre', 'Paso, sale el Pampero para El Cóndor. Lo lleva Arrieta.'], () => { const s = H.k.son; for (let i = 0; i < 5; i++) s.rafaga(.12, 'highpass', 3000, 5200, .07, .2 + i * .33); }, 2.1, ['paso', 'Visibilidad, diez millas.', { aire: false }]]); },
  });
  const d = await H.preparar({ titulo: 'Cuarenta kilos de cartas', sub: 'Hasta El Cóndor, 23 km al este', parte: PARTE1, texto: 'El parte ya lo oíste. Por arriba o por el valle, se decide en el aire. Mil pies son trescientos metros.', avion: 'p51d', dec: [{ k: 'nafta', n: 'Nafta', ops: [[.18, 'Lo justo'], [.4, 'De sobra']], nota: 'De sobra pesa: necesitás más pista y subís más lento' }] }); const F = await H.revisar('p51d', ['calza', 'tapa']);
  const r = await H.vuelo({ id: 'h1-correo', titulo: 'Saca de correo', avion: 'p51d', hora: 'manana', tiempo: 'nublado', nafta: d.nafta, carga: 40, cargaX: -.5, clima: { nombre: 'propio', viento: -9, turbulencia: 1.6 }, salida: { x: 60 }, fallas: F, sinBotones: ['tonel'],
    inicio: (J) => { J.r.t0 = J.viento.clima.turbulencia; }, paso: (J, dt) => { const a = J.a; J.viento.clima.turbulencia = a.y > 1200 ? .5 : a.x > 15500 ? 4.2 : 2.2; if (a.y > 1830) { a.hieloCarb = Math.min(1, (a.hieloCarb || 0) + dt * .035); J.e.arr = (J.e.arr || 0) + dt; } if (a.hieloCarb > .3 && !J.e.av) { J.e.av = 1; J.dice('torre', 'Pampero, te toso en la radio. ¿Vas por arriba? ¡Te dijeron del hielo!'); } if (a.y > 1200) J.e.alto = 1; },
    pasos: [{ ...despegar({ h: 60 }), voz: ['torre', 'Pampero, torre. Cuarenta kilos, noventa y tres cartas. Una es para mí, no la leas.'] }, { meta: { x: 21000, n: 'El Cóndor' }, texto: (J) => (J.e.tp < 9 ? 'Por arriba o por el valle: elegís vos' : ''), cada: (J) => { if (J.a.x > 9500 && !J.e.l) { J.e.l = 1; J.dice('torre', 'Eso de abajo es el lago Tero. Antes se llamaba Largo, nomás. Le cambiaron el nombre en el cincuenta y uno.'); } }, listo: (J) => J.a.x > 19500 }, { ...aterrizar('condor'), voz: ['torre', 'El Cóndor no tiene torre. Hay un señor con una bandera. Saludalo.'] }],
    fin: (J) => ({ titulo: 'Noventa y tres cartas', texto: J.e.alto ? 'Fuiste por arriba.' : 'Fuiste por el valle.', pesos: 100, datos: [] }) });
  H.x.ayudas.includes('condor') || H.k.bit.ayudar('condor'); H.v.correo = r?.e?.alto ? 'arriba' : 'valle'; H.guardar();
}

// ————— Sin sacudirlo —————
function vaso(cont) { const c = document.createElement('canvas'); c.width = 220; c.height = 260; c.className = 'vaso'; cont.append(c); const x = c.getContext('2d'); let a = 0, va = 0, nivel = 1; return { get nivel() { return nivel; }, poner(v) { nivel = v; }, quitar() { c.remove(); }, paso(dt, ax, n) { const meta = lim(ax * .5, -.7, .7); va += (meta - a) * 60 * dt; va *= Math.exp(-3.2 * dt); a += va * dt; const g = Math.max(0, Math.abs(n - 1) - .5); const derrama = g * .22 * dt + Math.max(0, Math.abs(a) - .42) * .5 * dt; nivel = Math.max(0, nivel - derrama); x.clearRect(0, 0, 220, 260); const X0 = 46, X1 = 174, Y0 = 26, Y1 = 236, y = mez(Y1 - 14, Y0 + 34, nivel), d = Math.tan(a) * 64; x.save(); x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X0 + 12, Y1); x.lineTo(X1 - 12, Y1); x.lineTo(X1, Y0); x.closePath(); x.fillStyle = '#e8f2f522'; x.fill(); x.clip(); x.fillStyle = '#8ec7dcc8'; x.beginPath(); x.moveTo(X0, y - d); const t = performance.now() / 90; for (let i = 0; i <= 16; i++) x.lineTo(X0 + i * 8, y - d + d * 2 * i / 16 + Math.sin(t + i) * Math.min(5, Math.abs(va) * 2)); x.lineTo(X1, 260); x.lineTo(X0, 260); x.fill(); x.fillStyle = '#ffffff50'; x.fillRect(X0 + 16, Y0, 9, 210); x.restore(); x.strokeStyle = '#f4f8f8d0'; x.lineWidth = 4; x.beginPath(); x.moveTo(X0, Y0); x.lineTo(X0 + 12, Y1); x.lineTo(X1 - 12, Y1); x.lineTo(X1, Y0); x.stroke(); return derrama > .0006; } }; }
// La bomba de mano: mientras se bombea, esa mano no está en la palanca
export function bombaMano(H, alto = 360) { const o = h('div', { class: 'bombeo' }, h('i', {}, h('b', {}))), k = H.k, p = { v: 0, o, activa: false, tecla: 0 }; let id = null, y0 = 0, my = 0; const m = o.querySelector('b'); o.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { o.setPointerCapture(id); } catch { /* sin captura */ } y0 = k.ctl().local(e).y; p.activa = true; }; o.onpointermove = (e) => { if (e.pointerId !== id) return; const y = k.ctl().local(e).y, d = y - y0; y0 = y; const a = my; my = lim(my + d, -46, 46); m.style.transform = `translateY(${my}px)`; p.v = Math.min(1, p.v + Math.abs(my - a) / alto * .28); if (a * my <= 0 && Math.abs(d) > 1) { k.son.rafaga(.14, 'lowpass', 800, 260, .3); k.son.golpe(.16, 120); } }; o.onpointerup = o.onpointercancel = (e) => { if (e.pointerId === id) { id = null; p.activa = false; } }; o.setAttribute('role', 'button'); o.setAttribute('aria-label', 'Bomba de nafta de mano: arrastrar arriba y abajo'); document.querySelector('#tablero').append(o); p.quitar = () => o.remove(); return p; }
async function braulio(H) {
  const k = H.k; const d = await H.preparar({ titulo: 'Sin sacudirlo', sub: 'Lo pide el puesto de El Cóndor', texto: 'Braulio Paz, domador. La espalda. No pases de 1,5 G. El vaso de agua lo pidió él: dice que si llega lleno, llega él también.', avion: 'p51d', dec: [{ k: 'alto', n: 'Volver', ops: [[0, 'Por el valle, corto'], [1, 'Por arriba, calmo']], nota: 'Más corto sacude más. Más alto da más tiempo si algo falla' }] });
  await H.vuelo({ id: 'h1-braulio', titulo: 'Sin sacudirlo', avion: 'p51d', hora: 'tarde', tiempo: 'despejado', ayuda: 'braulio', nafta: .45, carga: 85, asistido: true, clima: { nombre: 'propio', viento: -4, turbulencia: d.alto ? .7 : 1.5 }, salida: { x: 25200, sentido: -1 }, sinBotones: ['tonel', 'vuelta'],
    inicio: (J) => { J.r.v = vaso(document.querySelector('#tablero')); J.e.n = 1; }, sinc: (J) => { J.r.v.poner(J.e.n); J.r.b?.quitar(); J.r.b = null; J.a.apagado = false; J.r.seco = 0; if (J.e.p === 2) falla(J); }, alGanar: (J) => { limpiar(J); return false; },
    mandos: (J, m) => { if (J.r.b?.activa) m.cabeceo = 0; },
    paso: (J, dt) => { const a = J.a, r = J.r; if (!r.v) return; const ax = (a.vx - (r.vx ?? a.vx)) / Math.max(dt, .001) / 9.8 * a.sentido; r.vx = a.vx; r.ax = (r.ax || 0) + (ax - (r.ax || 0)) * .2; const der = r.v.paso(dt, a.enSuelo ? r.ax * .35 : r.ax, a.enSuelo && a.va < 60 ? 1 : a.nz ?? 1); J.e.n = r.v.nivel; if (der && !(r.q > J.t)) { r.q = J.t + 7; if (!J.voces.ocupada) J.dice('braulio', ['Eso que se cayó era agua. La próxima soy yo.', 'He domado cosas más mansas que usted.', 'Despacito. No me apura nadie.'][(r.nq = (r.nq || 0) + 1) % 3], { aire: true }); } if (J.e.n < .3) J.perder('Movimientos cortos y lentos: no pases de 1,5 G'); if (r.b) { r.b.v = Math.max(0, r.b.v - dt * .075); if (J.ctl.teclas?.has('Enter')) r.b.v = Math.min(1, r.b.v + dt * .5); a.apagado = r.b.v < .12; r.b.o.style.setProperty('--p', r.b.v); } },
    evento: (J, e) => { if (e.tipo === 'toque' && Math.abs(e.vs) > 1.8) { J.e.n = Math.max(0, J.e.n - (Math.abs(e.vs) - 1.8) * .22); J.r.v?.poner(J.e.n); } }, alSalir: null,
    pasos: [{ ...despegar({ h: 60 }), voz: ['braulio', 'Lo que me duele es el orgullo. Arranque.', { aire: true }] }, { texto: (J) => (J.a.mando.tren ? 'Guardá el tren' : d.alto && J.a.y < 1100 ? 'Subí suave' : ''), boton: (J) => (J.a.mando.tren ? '#b-tren' : null), meta: { x: 900, n: 'Kármán' }, listo: (J) => J.a.x < 12300 && J.a.x > 0 },
      { entrar: (J) => falla(J), texto: (J) => (J.r.b?.v < .15 ? 'Se cortó la nafta. Pulgar derecho en la bomba: arriba y abajo' : J.r.b?.v < .4 ? 'Seguí bombeando' : 'Ahora la palanca. Un poco cada cosa'), cada: (J) => { const e = J.e; if (e.tp > 3.2 && !e.a) { e.a = 1; J.dice('braulio', 'Usted siga. Yo le tengo el vaso.', { aire: true }); } if (e.tp > 8 && !e.b) { e.b = 1; J.dice('torre', 'Pampero, contestá.'); } if (e.tp > 13 && !e.c) { e.c = 1; J.dice('torre', 'Contestá, che.'); } }, meta: { x: 900, n: 'Kármán' }, listo: (J) => J.a.x < 5200 && J.e.tp > 14 },
      { ...aterrizar('karman'), voz: ['torre', 'Te veo. Te veo. No digas nada, bajá.'], cada: (J) => { if (J.a.x < -1800 && !J.a.enSuelo) J.perder('Te pasaste de la pista. Llegá más lento: motor al mínimo antes'); }, texto: (J) => (J.a.enSuelo ? 'Freno, de a poco' : J.a.ias > 95 && J.a.x < 6500 ? 'Vas rápido: motor al mínimo' : J.r.b?.v < .3 ? 'Bombeá' : !J.a.mando.tren && J.a.x < 4600 ? 'Tren abajo' : J.a.x < 3400 && J.a.mando.flaps < 2 ? 'Flaps' : ''), boton: (J) => (!J.a.mando.tren && J.a.x < 4600 ? '#b-tren' : null) }],
    fin: (J) => { H.v.vaso = Math.round(J.e.n * 100); return { titulo: 'Llegó', texto: J.e.n > .7 ? 'El vaso, casi lleno.' : 'El vaso, por la mitad. Él, entero.', pesos: 160, datos: [['Agua en el vaso', `${Math.round(J.e.n * 100)} %`]] }; } });
  function falla(J) { if (!J.r.b) { J.r.b = bombaMano(H); if (J.e.tp > 1) J.r.b.v = .4; else { J.a.apagado = true; J.son.golpe(.5, 60); J.son.rafaga(.5, 'lowpass', 500, 90, .4); } } }
  function limpiar(J) { J.r.v?.quitar(); J.r.b?.quitar(); J.r.v = J.r.b = null; }
  document.querySelectorAll('.vaso,.bombeo').forEach((e) => e.remove());
  await H.escena(enHangar(H, { hora: 'ocaso', cam: [-1.2, 1.55, 9], mira: [.4, 1.3, 2], fov: 38, gente: [['meca', 1.1, 3.8, { lado: -1 }]], guion: async (D) => { await D.espera(1.6); await D.decir('meca', 'La bomba te la di yo.', { pausa: .8 }); const r = await D.elegir(['Ya sé.', 'Llegamos.']); H.v.bomba = r; await D.decir('meca', r === 0 ? 'Mañana la cambio. Pasame la linterna.' : r === 1 ? 'Llegaron porque la pusiste derecha.' : 'Bueno. Pasame la linterna.', { pausa: .6 }); } }));
}

// ————— Toda la pista —————
const TERO = FLOTA.tero, EMP = .27;
export const teroDe = (seco, emp = EMP) => ({ ...TERO, masaVacia: seco, empuje: [[0, TERO.empuje[0][1] * emp]] });
const lineaActa = [[60, 0], [500, 0], [1000, 0], [1024, .5], [1100, 5], [1200, 11], [1350, 23], [1500, 37], [1650, 54], [1800, 73], [2000, 100]];
async function pista(H) {
  const k = H.k;
  await H.escena(enHangar(H, { hora: 'tarde', cam: [.2, 1.55, 9.6], mira: [-.2, 1.25, 2], fov: 40, gente: [['genaro', -1.2, 4.6], ['meca', 2.4, 2.2, { lado: -1 }]], guion: async (D) => {
    await D.espera(1); await D.charla([['genaro', 'Permesso. Genaro Pugliese, radio y televisión. Más radio que televisión.'], ['genaro', 'Quel giorno, todos mirando arriba. A me mi fa male il collo. Miré el piso.'], .3]); const r = await D.elegir(['¿Qué día?', '¿Qué vio?']); await D.decir('genaro', r === 0 ? 'Il quattordici luglio. ¿Qué otro?' : 'Lo que vi lo anoté. Porque la memoria es como el cuello.'); await D.charla([['meca', 'El Acta la firmaron cinco.'], ['genaro', 'E a me nessuno me pidió el cuaderno.', { pausa: .7 }]]);
  } }));
  await pared(H, 0, async (D) => { D.guia('Clavada al lado del extinguidor'); await D.espera(5); D.guia(''); });
  await reconstruir(H, {
    titulo: 'El despegue', silueta: 'tero', viento: -5, fino: 2, boton: 'Volar el dibujo', texto: 'Cargá el avión y volá el dibujo hasta pasar por lo que vio Genaro', enVuelo: `${k.op.palanca === 'directa' ? 'Pulgar arriba' : 'Pulgar abajo'}: nariz arriba`, suelo: () => 0, vista: { x0: -40, x1: 1900, y0: -12, y1: 95, mb: 96 }, acta: lineaActa, rotulo: 7,
    variables: [{ k: 'kg', n: 'Peso en seco', min: 2150, max: 2700, paso: 10, suena: 1, fmt: (v) => `${v.toLocaleString('es-AR')} kg` }, { k: 'fl', n: 'Flaps', ini: 1, ops: [[0, 'Arriba'], [1, 'Primer punto'], [2, 'Todo']] }], datos: (v) => teroDe(v.kg), salida: (v) => ({ x: 60, y: null, pf: v.fl }),
    marcas: [{ id: 'poste', n: 'Poste 11: ahí dejó el piso', ev: 'despegue', x: 1146, rx: 22, y: 0, ry: 9, oy: 50, izq: false, dice: (q) => (q ? `Dejó el piso ${Math.abs(Math.round(q.x - 1152))} metros ${q.x < 1152 ? 'antes' : 'después'} del poste 11` : 'No llegó a despegar') }, { id: 'reloj', n: '23 segundos y medio', ev: 'despegue', t: 23.4, rt: .45, px: 1152, py: 46, izq: true, dice: (q) => (q ? `Tardó ${q.t.toFixed(1).replace('.', ',')} segundos. Genaro contó 23 y medio` : '') }, { id: 'antena', n: 'La antena', n2: ['La antena:', 'pasó a 3 metros'], x: 1500, rx: 14, y: 21, ry: 6.5, izq: false, dice: (q) => (q ? `Pasó a ${Math.max(0, Math.round(q.y))} metros sobre la antena. Tenían que ser 21` : 'No llegó hasta la antena') }],
    dibujo: (c, X, Y) => { c.strokeStyle = TINTA; c.lineWidth = 1.5; for (let i = 1; i <= 17; i++) { const x = X(60 + i * 99.3 - 40); c.beginPath(); c.moveTo(x, Y(0)); c.lineTo(x, Y(0) - 7); c.stroke(); if (i % 2) { c.font = '13px Letra2'; c.fillStyle = TINTA; c.textAlign = 'center'; c.fillText(i, x, Y(0) + 26); } } const x = X(1500), y = Y(0); c.beginPath(); c.moveTo(x, y); c.lineTo(x, Y(18)); for (let i = 1; i < 6; i++) { c.moveTo(x - 7, Y(3 * i)); c.lineTo(x + 7, Y(3 * i)); } c.stroke(); c.font = '15px Letra2'; c.textAlign = 'left'; c.fillStyle = '#1d2f55'; c.fillText('Viento de frente, 10 nudos (parte de las 9)', X(-20), Y(88)); },
    acel: (a) => (a.enSuelo && a.va < 45 ? 3 : 1), reloj: (a, t) => `${t.toFixed(1).replace('.', ',')} s   ${Math.round(a.ias * 3.6)} km/h`, fin: (a, t) => a.x > 1750 || t > 45,
    consejo: (m, f) => (m.v.kg < 2500 ? 'Todavía despega antes de lo que vio Genaro: le falta peso' : m.v.kg > 2570 ? 'Demasiado: no llega. Sacale' : m.v.fl !== 1 ? 'Probá con el primer punto de flaps' : f?.id === 'antena' ? 'El peso está bien. Tirá en cuanto deje el piso, suave' : 'Tirá del todo desde los 200 km/h, y sostené'), hecho: (v) => `${v.kg.toLocaleString('es-AR')} kilos en seco. El Acta dice 2.150`,
    cierre: async (D) => { await D.decir('meca', 'Trescientos ochenta y dos.', { pausa: 1 }); },
  });
  await pared(H, 1, async (D) => { await D.espera(.8); await D.decir('genaro', 'E la voce tampoco les interesó.', { pausa: .5 }); await D.elegir(['¿Qué voz?'], null); await D.decir('genaro', 'La de ella. Nueve y cuarenta y uno.', { pausa: .4 }); await D.decir('genaro', "Nell'Acta è morta a las nueve y treinta y cinco.", { pausa: 1.6 }); });
}
export const C1 = { titulo: 'El Pampero', fecha: 'Marzo de 1961', cierre: 'La cinta del loco', escenas: [
  { id: '1.1', t: 'La llave', corre: llave, sinTitulo: false }, { id: '1.3', t: 'Armarlo con las manos', corre: manos }, { id: '1.4', t: 'La libreta', corre: libreta }, { id: '1.5', t: 'De oído', corre: async (H) => { await oido(H); await despues(H); } }, { id: '1.6', t: 'Saca de correo', corre: correo }, { id: '1.7', t: 'Sin sacudirlo', corre: braulio }, { id: '1.8', t: 'Toda la pista', corre: pista } ] };

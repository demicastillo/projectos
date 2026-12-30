// El corazón: carga, bucle, reglas del vuelo y lo que pasa entre un vuelo y otro.
import { Escena, cargarTexturas } from './escena.js';
import { Mando } from './mando.js';
import { Tablero } from './tablero.js';
import { Sonido } from './sonido.js';
import { Voces } from './voces.js';
import { Bitacora, Memoria } from './bitacora.js';
import { objetivo, consejoFinal, nota, CONSEJOS } from './guia.js';
import { Avion, PASO } from './fisica/avion.js';
import { Vuelta, puedeVirar } from './fisica/maniobras.js';
import { FLOTA } from './fisica/flota.js';
import { Hoja } from './hoja.js';
import { Cohetes } from './cohetes.js';
import { Escenario } from './escenario.js';
import { Menu, PINTURAS } from './menu.js';
import { Viento, CLIMAS } from './fisica/viento.js';
import { HORAS, TIEMPOS } from './mundo/cielo.js';
import { PISTAS, pisoFisico, suelo, superficie } from './mundo/relieve.js';
import { VISTAS } from './camara.js';
import { $, h, lim, espera, icono, ICO } from './util.js';

const raiz = $('#juego'), tab = $('#tablero'), aviso = $('#aviso'), alertas = $('#alertas'), vision = $('#vision'), telon = $('#telon');
const fallo = (t) => { raiz.dataset.pantalla = 'carga'; $('#carga-texto').textContent = t; };
const bit = new Bitacora(), op = bit.op, mem = new Memoria();
{ const D = { manejo: 'asistido', avion: 'p51d', lugar: 'pista', clima: 'brisa', hora: 'tarde', tiempo: 'despejado', carga: 0, imagen: 'auto', sonido: 1, musica: 1, voces: 1, pintura: 0, sol: 'gases' }; for (const k in D) op[k] ??= D[k]; if (!HORAS[op.hora]) op.hora = 'tarde'; if (!CLIMAS[op.clima]) op.clima = 'brisa'; if (!TIEMPOS[op.tiempo]) op.tiempo = 'despejado'; if (!FLOTA[op.avion]) op.avion = 'p51d'; }
const calidad = { suavizado: true, sombras: true, arboles: 1, nubes: 46, particulas: 700 };
let esc, a, ctl, ins, viento, hoja, dia, menu, cohetes, mis = null, J = null, id = '', vuelta = null, pantalla = 'carga', t = 0, resto = 0, ap = null, quieto = 0, finT = null, nTxt = '', tAviso = 0, tHumo = 0, puntoChoque = null, tVuelo = 0, ocupado = false, ultima = null, atrasT = 0;
const son = new Sonido(), voces = new Voces(son); voces.alHablar = (x) => { const v = $('#voz'); v.hidden = !x || !op.voces; if (x) v.textContent = x; };
const med = { n: 0, t: 0, js: 0, fps: 60, ms: 0, malos: 0, tope: 1, piso: 0.45, sube: 0, saltar: false, hz: [] };

function medidas() {
  const w = innerWidth, H0 = innerHeight, g = H0 > w, W = g ? H0 : w, H = g ? w : H0; raiz.style.width = W + 'px'; raiz.style.height = H + 'px'; raiz.style.transform = g ? 'rotate(90deg) translateY(-100%)' : 'none'; raiz.classList.toggle('girado', g); raiz.classList.toggle('bajo', H < 370);
  if (ctl) { ctl.girado = g; ctl.enCasa(); } esc?.tamano(W, H, Math.min(3, devicePixelRatio || 1)); ins?.medir(W, H); menu?.medir();
}
// Nitidez: la nativa del teléfono si la aguanta. "Automática" arranca donde ya andaba fluido y sube de a poco
function imagen() { const d = Math.min(3, devicePixelRatio || 1); med.piso = op.imagen === 'nitida' ? 0.72 : 0.42; med.tope = op.imagen === 'fluida' ? Math.min(1, 1.4 / d) : 1; esc.ponerEscala(op.imagen === 'nitida' ? 1 : op.imagen === 'fluida' ? med.tope : lim(op.escala || 2 / d, 0.45, 1)); }
function decir(x, seg = 3) { nTxt = x; tAviso = x ? seg : 0; }
const limpio = (si) => raiz.classList.toggle('sinPanel', si);
function pantallaA(p) { pantalla = p; raiz.dataset.pantalla = p; tab.hidden = !(p === 'vuelo' || p === 'fin'); $('#cartel').hidden = true; $('#menu').hidden = p !== 'menu'; $('#escena').hidden = p !== 'escena'; ctl.activo = p === 'vuelo'; if (p === 'vuelo') { ctl.enCasa(); limpio(false); } }
const barra = (v) => { $('#carga .barra i').style.transform = `scaleX(${v})`; };
let cieloDe = '';
function cielo(hora, q) { const k = hora + q; if (k === cieloDe) return; cieloDe = k; esc.ponerHora(HORAS[hora], TIEMPOS[q]); }

// ————— El avión que se maneja —————
// El piso de la física: el del mundo, salvo donde hay un barco abajo
const entorno = { barco: null, viento: null, hielo: null, suelo: (x) => { const b = entorno.barco; return b && x > b.x0 && x < b.x1 ? b.h : pisoFisico(x); }, superficie: (x) => { const b = entorno.barco; return b && x > b.x0 && x < b.x1 ? b.sup : superficie(x); } };
const hay = { flaps: true, tren: true, freno: true, tonel: true, motor: true }, Vp = () => a.d.velocidades.perdida || a.d.velocidades.aproximacion * 0.78, KM = (v) => String(Math.round(v * 3.6 / 5) * 5);
function montar(k) {
  if (id === k && a) return; id = k; const d = FLOTA[k]; esc.poner(k); a = new Avion(d, entorno); ins.poner(a.d); pintura();
  hay.flaps = a.d.flaps[2] > 0; hay.tren = !a.d.trenFijo; hay.freno = !a.d.flota || !!a.d.anfibio || !a.d.trenFijo; hay.tonel = (a.d.rolido ?? 1) >= 0.9; hay.motor = a.d.tipoMotor !== 'ninguno'; ctl.hayEmer = (a.d.factorEmergencia ?? 1) > 1.01; $('#motor').hidden = !hay.motor; pintado.t = pintado.f = null;
}
const pintura = () => esc.pintar((PINTURAS[op.pintura] || PINTURAS[0])[1]);
// Lo comprado en el hangar. Vale en vuelo libre y en los trabajos; en carreras y desafíos todos salen iguales
function mejorar(si) { const M = (si && bit.x.mejoras?.[id]) || {}, d = FLOTA[id]; Object.assign(a.d, { cd0: d.cd0 * (M.pulido ? 0.93 : 1), parFreno: d.parFreno * (M.frenos ? 1.4 : 1), gLimite: d.gLimite * (M.largueros ? 1.12 : 1), gUltimo: d.gUltimo * (M.largueros ? 1.12 : 1) }); if (d.rendimientoMax) a.d.rendimientoMax = d.rendimientoMax + (M.helice ? 0.025 : 0); }

// Lo que una misión puede mirar y tocar
function armarJ(m) {
  return { get a() { return a; }, get esc() { return esc; }, get cosas() { return esc.cosas; }, get t() { return tVuelo; }, get ap() { return ap; }, get viento() { return viento; }, get gases() { return ctl.gases; }, get vuelta() { return vuelta; }, son, voces, ctl, bit, op, med, entorno, mis: m, e: { p: 0, tp: 0 }, meta: null, marcas: [], flechas: [], pista: null, r: {}, camara: esc.camara, hoja, tirar: { tirar: 'Llevá la palanca hacia arriba' },
    decir, dice: (q, x, o) => voces.di(q, x, o), acciones: (L) => ctl.ponerAcciones(L), ganar, perder, reinicia: (x) => { reintento(x); }, sacarAp: () => { ap = null; quieto = 0; }, papel: (d) => { if (pantalla !== 'vuelo') return; pantalla = 'pausa'; ctl.activo = false; son.silenciar(true); const f = d.alCerrar; hoja.abrir({ ...d, alCerrar: () => { f?.(); seguir(); } }); } };
}

// ————— Salir a volar —————
async function pantallaEntera() { if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement) return; try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* algunos teléfonos no dejan */ } }
async function volar(m) {
  if (ocupado) return; ocupado = true; son.arrancar(); pantallaEntera(); mis = m; ultima = m; hoja.cerrar(true); telon.classList.add('puesto'); await espera(med.manual ? 10 : 300);
  const dado = (k, x) => (m[k] === undefined ? x : m[k]), clima = dado('clima', 'brisa'), hora = dado('hora', 'tarde'), tiempo = dado('tiempo', 'despejado'); esc.finLibre(); cielo(hora, tiempo); montar(m.avion); mejorar(m.modo === 'libre' || m.modo === 'encargo'); viento = new Viento(typeof clima === 'string' ? CLIMAS[clima] : clima); entorno.viento = viento; entorno.hielo = m.hielo || null; entorno.barco = null; a.asistido = m.asistido ?? (op.manejo === 'asistido');
  esc.limpiar(); vuelta = null; ap = null; quieto = 0; finT = null; puntoChoque = null; tVuelo = 0; atrasT = 0; apurar(false); esc.visor = null; J = armarJ(m); ctl.soltar(); ctl.ponerAcciones([]); esc.camara.fijo = null; alAnt = '';
  const s = m.salida || {}, d = a.d, vuela = s.v > 0, tren = d.trenFijo ? 1 : s.tren ?? (vuela ? 0 : 1); m.antes?.(J);
  a.reiniciar({ x: s.x ?? 60, y: vuela ? s.y : null, v: s.v || 0, gama: s.gama || 0, combustible: dado('nafta', 1), tren, flaps: d.flaps[s.flaps || 0], acelerador: s.motor || 0, sentido: s.sentido || 1, carga: m.carga || 0, cargaX: m.cargaX || 0 }); a.fuerzaExtra = null; a.cdExtra = 0; a.motorMuerto = 0; a.apagado = false; a.factorConsumo = m.consumo ?? 1; a.inmune = false; a.camaras = 1; a.z = 0; a.giro = null;
  Object.assign(a.mando, { acelerador: s.motor || 0, cabeceo: 0, punta: { x: 0, y: 0 }, freno: vuela ? 0 : 1, flaps: s.flaps || 0, tren, emergencia: false, calefactor: false }); ctl.poner(s.motor || 0); a.eventos.length = 0; Object.assign(esc.camara, { lado: s.sentido || 1, zoom: 1, corre: undefined, sacudon: 0, vibra: 0 }); if (esc.vida.g) esc.vida.g.visible = true;
  m.inicio?.(J); m.sinc?.(J); await esc.preparar(a); pantallaA('vuelo'); mem.limpiar(); bit.empezar(a, { salida: vuela ? 'aire' : 'pista', cae: esc.cielo.tiempo.cae, noche: !!esc.cielo.hora.noche, clima: 'propio', tiempo, hora, avion: id }); rep.L = []; rep.hay = false; voces.vuelo(); Object.assign(rad, { suave: 0, reves: 0 });
  if (m.modo === 'libre' && !vuela) voces.decir('torre', esc.cielo.tiempo.mojado > 0.5 ? 'mojada' : bit.n % 2 ? 'libre' : 'despegar', { vence: 8 }); decir(m.aviso || '', 4); fijo.x = ''; fijo.t = 0; aviso._t = ''; aviso.textContent = ''; resto = 0; entrarPaso(0); esc.dibujar(a, 0.016, viento.clima.viento, t); telon.classList.remove('puesto'); ocupado = false;
}
// Una misión es una lista de pasos: qué hacer, a dónde ir y cuándo está cumplido
const pasoDe = () => mis?.pasos?.[J.e.p];
const guardado = () => ({ ap: ap && { ...ap }, t: tVuelo, v: bit.v?.t || 0, e: J && JSON.parse(JSON.stringify(J.e)) });
function entrarPaso(p) { if (!J) return; J.e.p = p; J.e.tp = 0; const q = pasoDe(); J.meta = null; if (!q) return; q.entrar?.(J); mem.marcar(a, guardado()); if (p && !q.mudo) son.campanita(); const x = typeof q.voz === 'function' ? q.voz(J) : q.voz; if (x) for (const l of Array.isArray(x[0]) ? x : [x]) J.dice(...l); }
function reglasMision(dt) {
  if (!mis || !J || a.estrellado || finT !== null || ocupado) return; const q = pasoDe(), sigue = () => pasoDe() === q && finT === null && !ocupado && pantalla === 'vuelo'; J.e.tp += dt; mis.paso?.(J, dt); if (!sigue() || !q) return; q.cada?.(J, dt); if (!sigue()) return;
  J.meta = typeof q.meta === 'function' ? q.meta(J) : q.meta || J.meta; if (q.listo?.(J)) { q.salir?.(J); if (J.e.p + 1 >= mis.pasos.length) ganar(); else entrarPaso(J.e.p + 1); }
}

// ————— Volver al menú —————
let entrando = null; const aMenu = () => (entrando = armarMenu());
async function armarMenu() {
  if (ocupado) return; ocupado = true; telon.classList.add('puesto'); await espera(med.manual ? 5 : 280); salirDeVuelo(); await menu.entrar(); pantallaA('menu'); telon.classList.remove('puesto'); ocupado = false;
}
function salirDeVuelo() { mis?.alSalirDe?.(J); esc.limpiar(); voces.callar(); mis = J = null; vuelta = null; finT = null; entorno.barco = null; ctl.ponerAcciones([]); ctl.soltar(); esc.camara.fijo = null; esc.camara.zoom = 1; esc.visor = null; puntoChoque = null; $('#destello').hidden = true; if (a) { a.fuerzaExtra = null; a.giro = null; a.z = 0; } son.silenciar(false); son.quieto(); apurar(false); limpio(false); }

function cartel(titulo, texto, datos, botones) {
  $('#c-titulo').textContent = titulo; $('#c-texto').textContent = texto || ''; $('#c-datos').replaceChildren(...datos.map(([k, v, c]) => h('div', {}, h('dt', {}, k), h('dd', { class: c }, v))));
  $('#c-botones').replaceChildren(...botones.map(([n, f], i) => h('button', { class: i ? '' : 'principal', on: () => { son.clic(); f(); } }, n))); $('#cartel').hidden = false; tab.hidden = true;
}
const repetir = () => volar(ultima);
function pausa() {
  if (pantalla === 'vuelo' && !ocupado) { pantalla = 'pausa'; ctl.activo = false; ctl.soltar(); voces.callar(); son.silenciar(true); cartel('Pausa', mis?.titulo || '', [], [['Seguir', seguir], ['Empezar de nuevo', () => { son.silenciar(false); repetir(); }], ['Ajustes', () => menu.ajustes()], ['Modo foto', modoFoto], ['Salir al menú', () => { son.silenciar(false); aMenu(); }]]); } else if (pantalla === 'pausa' && !hoja.abierta) seguir();
}
function seguir() { hoja.cerrar(true); limpio(false); son.silenciar(false); son.c?.resume?.(); $('#cartel').hidden = true; tab.hidden = false; pantalla = 'vuelo'; ctl.activo = true; }

function accion(que, v) {
  if (que === 'pausa') return pantalla === 'vuelo' || pantalla === 'pausa' ? pausa() : undefined; if (que === 'medidor') { $('#medidor').hidden = !$('#medidor').hidden; return; } if (pantalla !== 'vuelo' || a.estrellado || ocupado) return; const m = a.mando; son.clic();
  if (que === 'camara') { esc.camara.vista = (esc.camara.vista + 1) % VISTAS.length; decir('Cámara: ' + VISTAS[esc.camara.vista].nombre.toLowerCase(), 1.4); if (J) J.r.miro = true; }
  else if (que === 'apuro') apurar(!apuro && sePuedeApurar());
  else if (que === 'tren') { if (!hay.tren) return; if (a.enSuelo && !a.enAgua && m.tren) return decir('El tren se guarda recién en el aire'); if (a.roto.tren) return decir('El tren está roto'); if (!m.tren && a.ias > a.d.vTren * 1.5) return decir(`Muy rápido para el tren: bajá de ${KM(a.d.vTren * 1.15)} km/h`); m.tren = m.tren ? 0 : 1; }
  else if (que === 'flaps') { if (!hay.flaps) return; const f = v === 'mas' ? Math.min(2, m.flaps + 1) : v === 'menos' ? Math.max(0, m.flaps - 1) : v === 'sigue' ? (m.flaps + 1) % 3 : v, tope = f === 2 ? a.d.vFlaps[1] * 1.15 : a.d.vFlaps[0]; if (f > m.flaps && a.ias > tope && a.asistido) { if (m.flaps && v === 'sigue') { m.flaps = 0; return; } return decir(`Muy rápido para flaps: bajá de ${KM(tope)} km/h`); } m.flaps = f; }
  else if (que === 'tonel') { if (vuelta || !hay.tonel) return; if (a.enSuelo || a.altura < 45) return decir('Para darte vuelta necesitás más altura'); a.adrede = !a.invertido; a.medioTonel(); }
  else if (que === 'virar') virar(true);
}
// Dar la vuelta sin subir ni bajar: el avión se inclina, sale del plano y vuelve mirando para el otro lado
function virar(avisa) { if (vuelta) return; if (a.enSuelo) { if (Math.abs(a.vx) < 3) return girarEnTierra(); return avisa && decir('Primero frená'); } const p = puedeVirar(a); if (p) return avisa && decir(p === 'altura' ? 'Primero ganá altura' : p === 'velocidad' ? 'Muy lento para virar' : ''); vuelta = new Vuelta(a); }
async function girarEnTierra() { if (ocupado || a.enAgua && Math.abs(a.vx) > 3) return; ocupado = true; telon.classList.add('puesto'); await espera(med.manual ? 5 : 320); const s = a.sentido, f = a.combustible / Math.max(1, a.d.capacidadCombustible), g = a.mando.flaps, dn = { ...a.dano }, ro = { ...a.roto }; a.reiniciar({ x: a.x, combustible: f, tren: 1, flaps: a.d.flaps[g], sentido: -s, carga: a.carga, cargaX: a.cargaX }); Object.assign(a.dano, dn); Object.assign(a.roto, ro); a.mando.freno = 1; ctl.poner(0); esc.camara.lado = -s; await esc.preparar(a); bit.salto(); telon.classList.remove('puesto'); ocupado = false; }

// ————— Lo que le pasa al avión —————
function eventos() {
  const P = esc.part, C = esc.camara, r = Math.random;
  for (const e of a.eventos) {
    mis?.evento?.(J, e); const enBarco = entorno.barco && a.x > entorno.barco.x0 && a.x < entorno.barco.x1, y = (enBarco ? entorno.barco.h : suelo(a.x)) + 0.1, sup = entorno.superficie(a.x).tipo;
    if (e.tipo === 'toque') {
      const f = Math.abs(e.vs); if (!ap || tVuelo - ap.t > 12) ap = { vs: e.vs, v: e.v, x: e.x, rebotes: 0, sentido: a.sentido, t: tVuelo }; else { ap.rebotes++; ap.vs = Math.min(ap.vs, e.vs); } son.toque(e.vs, e.v); C.sacudon += lim(f * 0.9, 0.3, 4); navigator.vibrate?.(lim(f * 25, 15, 90));
      for (let i = 0; i < 12; i++) P.echar(sup === 'asfalto' ? 'goma' : sup === 'agua' ? 'agua' : 'polvo', a.x + 0.4 * a.sentido - r(), y, (i % 2 ? 1 : -1) * 1.8 + r() * 0.3, a.vx * (0.12 + r() * 0.2), 0.3 + r() * 1.6, r() - 0.5, 0.8 + lim(f / 3, 0, 1.4)); if (tVuelo > 5) { if (f > 2.6) mis.modo === 'libre' && voces.decir('torre', 'fuerte', { otra: 40, urge: true }); else if (f < 1.1) rad.suave = 1.6; }
    } else if (e.tipo === 'choque') choque(e);
    else if (e.tipo === 'raspar') { if (r() < 0.3) P.echar('chispa', e.x, e.y + 0.1, r() - 0.5, a.vx * 0.6 + r() * 4, 2 + r() * 5, r() * 4 - 2); if (r() < 0.12) { P.echar('polvo', e.x, e.y + 0.2, r() - 0.5, a.vx * 0.3, 1, r(), 1); C.sacudon += 0.25; } if (r() < 0.02) son.crujido(); }
    else if (e.tipo === 'helice') { son.crujido(); C.sacudon += 3; decir('La hélice tocó el piso'); for (let i = 0; i < 14; i++) P.echar('chispa', e.x, y + 0.2, 0, a.vx + r() * 12 - 6, 3 + r() * 8, r() * 10 - 5); }
    else if (e.tipo === 'trenRoto') { son.crujido(); C.sacudon += 3; decir('Se rompió el tren'); } else if (e.tipo === 'alaRota') { son.crujido(); C.sacudon += 4; decir(e.porque === 'g' ? 'El ala no aguantó las G' : 'El ala se rompió por la velocidad', 5); } else if (e.tipo === 'flapsRotos') { son.crujido(); decir('Los flaps se rompieron: ibas muy rápido'); }
    else if (e.tipo === 'flapsSolos') decir('Muy rápido: guardé un punto de flaps'); else if (e.tipo === 'trenSolo') decir('Muy rápido: guardé el tren'); else if (e.tipo === 'desmayo') decir('Te desmayaste por las G. Aflojá la palanca', 4); else if (e.tipo === 'motorRoto') { son.crujido(); decir('El motor se fundió. Buscá dónde planear', 5); } else if (e.tipo === 'sinCombustible' && hay.motor) decir('Sin combustible. Planeá hasta la pista', 5);
  } a.eventos.length = 0;
}
function choque(e) {
  const P = esc.part, r = Math.random, d = esc.camara.d, agua = e.causa === 'agua' && !(entorno.barco && a.x > entorno.barco.x0 && a.x < entorno.barco.x1); esc.romper(a); puntoChoque = { x: a.x, y: Math.max(suelo(a.x), -9), t: 0, agua }; vuelta = null; const V = Math.hypot(a.vx, a.vy);
  if (agua) { son.chapuzon(d); for (let i = 0; i < 90; i++) P.echar('agua', a.x + r() * 8 - 4, -8.8, r() * 8 - 4, a.vx * r() * 0.6 + r() * 8 - 4, 6 + r() * 24, r() * 10 - 5, 1 + r() * 2.4); }
  else { if (V > 22) { son.explosion(d); for (let i = 0; i < 40; i++) P.echar('fuego', a.x + r() * 6 - 3, a.y + r() * 2, r() * 4 - 2, a.vx * r() * 0.5 + r() * 14 - 7, 2 + r() * 13, r() * 14 - 7, 1.6 + r() * 3); for (let i = 0; i < 30; i++) P.echar('negro', a.x + r() * 6 - 3, a.y + 1, r() * 4 - 2, a.vx * r() * 0.35 + r() * 8 - 4, 4 + r() * 9, r() * 8 - 4, 1.4 + r() * 2); } else son.crujido(); for (let i = 0; i < 40; i++) P.echar(i % 2 ? 'tierra' : 'chispa', a.x, a.y, 0, a.vx * r() * 0.8 + r() * 14 - 7, 4 + r() * 14, r() * 16 - 8); }
  esc.camara.sacudon += V > 22 ? 9 : 4; navigator.vibrate?.([120, 40, 200]); finT = V > 22 ? 1.9 : 1.5; decir('', 0); voces.callar(); ctl.soltar();
}
function reglas(dt) {
  tVuelo += dt; const m = a.mando, v = ctl.leer(dt); bit.paso(a, dt); mem.paso(a, dt, guardado); if (vuelta?.fin) vuelta = null;
  m.acelerador = ctl.gases; m.emergencia = ctl.emergencia; m.cabeceo = 0; m.punta = v; mis?.mandos?.(J, m, dt); if (a.enSuelo && m.acelerador > 0.12) a._estacionado = false;
  // Empujar para atrás con un avión que no hace rulos es pedirle que vire. También con uno que sí, si no le da la altura
  const dir = Math.sign(a.vx) || 1, atras = v.x * dir < -0.55 && !a.enSuelo && !vuelta && !a.invertido; atrasT = atras ? atrasT + dt : 0; if (atrasT > 0.22 && Math.abs(a.gama) < 0.9 && (a.d.gLimite < 4.6 || a.ias < Vp() * 1.75 && a.asistido)) { virar(false); atrasT = -1; }
  m.freno = ctl.frenando ? 1 : a.enSuelo && !a.enAgua && Math.abs(a.vx) < 0.6 && m.acelerador < 0.12 ? 1 : 0; reglasMision(dt); if (ocupado || pantalla !== 'vuelo') return;
  if (ap && !a.enSuelo && a.tiempoEnAire > 1.25 && tVuelo - ap.t > 4) { ap = null; rad.suave = 0; if (mis.modo === 'libre') voces.decir('torre', 'aire', { otra: 60 }); }
  if (ap && a.enSuelo && Math.abs(a.vx) < (a.enAgua ? 2.5 : 0.7) && (m.acelerador < 0.2 || a.enganchado)) { quieto += dt; if (quieto > 0.8 && finT === null) detenido(); } else quieto = 0;
  if (!ap && a.roto.helice && !a.enSuelo && !a.enAgua && a.tiempoEnAire > 0.4 && finT === null && !mis.vale) { decir('La hélice tocó. Se acabó el motor', 3); finT = 1.4; }
  if (!ap && a.roto.helice && a.enSuelo && Math.abs(a.vx) < 0.7 && finT === null) finT = 1.5; if (finT !== null) { finT -= dt; if (finT <= 0) terminar(); }
}
const puedeSalir = () => hay.motor && a.combustible > 0 && !a.apagado && !a.roto.motor && !a.roto.helice && !a.roto.tren;
function detenido() {
  if (!mis.pasos) { finT = 0.01; return; } const q = pasoDe(); quieto = 0; if (!q?.baja) return; const ok = q.baja(a.x, J);
  if (ok === true && (a.roto.tren || a.roto.helice) && !mis.vale) return void volverAtras('Llegaste, pero roto. Tocá más suave', false, true);
  if (ok === true) { J.ultimo = { ...ap }; J.r.nota = nota(ap, a); q.salir?.(J); if (J.e.p + 1 >= mis.pasos.length) finT = 0.01; else { ap = null; entrarPaso(J.e.p + 1); } } else if (!puedeSalir()) perder(typeof ok === 'string' ? ok : 'Desde ahí ya no se puede salir'); else decir(typeof ok === 'string' ? ok : 'Acá no es. Despegá y seguí la flecha', 4);
}
function alFin() { finT = 1e9; pantalla = 'fin'; ctl.activo = false; ctl.soltar(); ctl.poner(0); $('#visor').hidden = true; }
const botonesFin = (r) => { const s = menu.siguiente(mis), L = [...(s && !r.mal ? [[`Seguir: ${s.titulo}`, () => { menu.elegido(s); volar(s.armar(menu.dec(s))); }]] : []), ['Otra vez', repetir], ...(rep.hay ? [['Ver repetición', verRepeticion]] : []), ['Menú', aMenu]]; return L; };
function ganar(x = {}) {
  if (pantalla !== 'vuelo') return; const f = mis.fin ? mis.fin(J) : {}, r = { ...f, ...x }; alFin(); voces.callar(); const v = bit.cerrar(a, ap || J.ultimo || null, J.r.nota?.n ?? null), pre = bit.premiar(mis, r, J); if (pre.sello) setTimeout(() => son.sello(), 350); else son.hoja();
  cartel(r.titulo || 'Cumplido', r.texto || '', [...(r.estrellas !== undefined ? [['Resultado', '★'.repeat(r.estrellas) + '☆'.repeat(3 - r.estrellas), 'estrellas']] : []), ...(r.datos || []), ...pre.datos], botonesFin(r)); void v;
}
function terminar() {
  if (a.estrellado && mis.unaVida) return ganar(); if (a.estrellado || (!ap && a.roto.helice)) return mis.sinVuelta || mis.modo === 'combate' ? (finT = null, reintento(CONSEJOS[a.roto.ala ? 'alaRota' : a.causa] || 'Mirá las flechas: te dicen de dónde vienen')) : volverAtras(); if (mis.pasos) return ganar();
  const n = nota(ap, a), mejor = bit.mejor; alFin(); voces.callar(); const f = bit.cerrar(a, ap, n.n), pre = bit.premiar(mis, {}, J); if (pre.sello || f.s.length) setTimeout(() => son.sello(), 350); else son.hoja();
  cartel(n.titulo, f.nota > mejor && mejor ? 'Tu mejor nota hasta ahora.' : n.texto, [...n.datos, ['Volaste', `${String(f.km).replace('.', ',')} km`], ...pre.datos], [['Volver a salir', () => despegarOtra()], ['De nuevo desde el principio', repetir], ...(rep.hay ? [['Ver repetición', verRepeticion]] : []), ['Menú', aMenu]]);
}
// En vuelo libre, después de aterrizar se puede seguir desde ahí mismo
function despegarOtra() { if (!puedeSalir()) { return repetir(); } a.combustible = Math.max(a.combustible, a.d.capacidadCombustible * 0.6); $('#cartel').hidden = true; ap = null; finT = null; quieto = 0; pantallaA('vuelo'); ctl.poner(0); bit.empezar(a, { salida: 'pista', cae: esc.cielo.tiempo.cae, noche: !!esc.cielo.hora.noche, clima: 'propio', tiempo: mis.tiempo, hora: mis.hora, avion: id }); mem.limpiar(); decir('Nafta cargada', 2.5); }
// Volver a empezar la misión entera, cuando lo perdido no se puede deshacer
async function reintento(x) { if (finT !== null || ocupado || pantalla !== 'vuelo') return; finT = 1e9; ocupado = true; ctl.activo = false; const o = $('#atras'); o.firstElementChild.textContent = x; o.classList.add('puesto'); son.silenciar(true); await espera(med.manual ? 20 : 1900); o.classList.remove('puesto'); son.silenciar(false); ocupado = false; if (pantalla !== 'vuelo') return; bit.caidas(); await volar(ultima); }
function perder(consejo) { if (finT !== null || ocupado || a.estrellado) return; volverAtras(consejo, true); }
// Estrellarse no termina nada: el vuelo vuelve unos segundos atrás
async function volverAtras(consejo, alPaso = false, entero = false) {
  finT = 1e9; ocupado = true; ctl.activo = false; ctl.soltar(); vuelta = null; const o = $('#atras'), causa = a.roto.ala ? 'alaRota' : a.causa || 'helice', x0 = consejo || CONSEJOS[causa] || CONSEJOS.otro; o.firstElementChild.textContent = x0; o.classList.add('puesto'); son.silenciar(true); voces.callar(); await espera(med.manual ? 20 : 1700); if (pantalla !== 'vuelo') { o.classList.remove('puesto'); ocupado = false; return; }
  esc.restos.forEach((q) => esc.s.remove(q.o)); esc.restos = []; esc.part.limpiar(); esc.estelas.forEach((e) => e.limpiar()); a.giro = null; a.z = 0; const s = alPaso ? mem.alPaso(a) : mem.volver(a, entero); if (!s) { o.classList.remove('puesto'); son.silenciar(false); ocupado = false; finT = null; return repetir(); }
  const x = s.extra; ap = x.ap && { ...x.ap }; tVuelo = x.t; if (J && x.e) { const antes = J.e.p; J.e = JSON.parse(JSON.stringify(x.e)); if (antes !== J.e.p || alPaso) { J.meta = null; pasoDe()?.entrar?.(J, true); } mis.sinc?.(J); } bit.atras(x.v); puntoChoque = null; quieto = 0; resto = 0; ctl.poner(a.mando.acelerador, a.mando.emergencia); esc.camara.sacudon = 0; await esc.preparar(a); finT = null; son.silenciar(false); o.classList.remove('puesto'); ctl.activo = true; ocupado = false; bit.caidas(); decir(consejo ? '' : 'Unos segundos atrás. Es tuyo', 2.5);
}

// ————— Lo que dice la torre, según lo que hacés —————
const rad = { suave: 0, reves: 0 };
function hablan(dt) {
  if (a.estrellado || mis.modo !== 'libre' || !op.voces) return; const hh = a.alturaRuedas, T = (k, o) => voces.decir('torre', k, o), base = Math.abs(a.x - 900) < 3200; if (rad.suave > 0 && a.enSuelo && (rad.suave -= dt) <= 0 && ap && !ap.rebotes) T('linda', { otra: 60 }); if (a.enSuelo) { rad.reves = 0; return; }
  if (Math.abs(a.x - 900) > 16000 && (a.x - 900) * a.vx > 0 && tVuelo > 45) T('lejos', { otra: 400 }); if (hay.motor && a.combustible < a.d.capacidadCombustible * 0.12) T('nafta', { otra: 200 }); if (base && hh < 22 && a.va > 88 && a.mando.tren === 0) T('bajito', { otra: 60, urge: true }); rad.reves = a.invertido && !vuelta ? rad.reves + dt : 0; if (rad.reves > 4) T('reves', { otra: 120 });
  if (a.mando.tren === 1 && a.tren > 0.9 && a.vy < -0.8 && hh > 40 && hh < 330 && !base && Math.abs(a.x - 900) < 5600 && (900 - a.x) * a.vx > 0 && tVuelo > 6) T(esc.cielo.tiempo.mojado > 0.5 ? 'mojada' : 'final', { otra: 140 });
}
let alAnt = '', alarma = '';
function pintarAlertas() {
  const L = []; alarma = ''; const hh = a.alturaRuedas, sup = Math.sign(a.vx);
  if (!a.estrellado && !a.enSuelo) {
    if (a._sep > 0.35) L.push(['Pérdida', 1]); else if (hh > 3 && !vuelta && !a.d.rcs && a.ias < Vp() * (a.flaps > a.d.flapsMax * 0.7 ? 1.0 : 1.08)) L.push(['Muy lento', 1]); if (a.ias > a.d.vne * 0.97) { L.push(['Demasiado rápido', 1]); alarma = 'veloc'; }
    if (hay.tren && a.tren < 0.95 && !a.mando.tren && hh < 200 && a.vy < -0.5 && a.mando.acelerador < 0.25 && a.ias < Vp() * 1.8 && !entorno.superficie(a.x).agua) { L.push(['Falta el tren', 1]); alarma = 'tren'; }
    const pend = suelo(a.x + sup * Math.abs(a.vx) * 6), y6 = a.y + a.vy * 6; if (y6 < pend + 5 && a.vy < -4 && !(a.tren > 0.9 && hh < 260 && a.vy > -9) && a.va > 40 && !mis?.rasante) L.push(['Subí', 1]); else if (a.va > 25 && !(a.tren > 0.9 && !a.d.trenFijo) && [1.5, 3, 4.5].some((s) => { const p = suelo(a.x + a.vx * s); return p > 0 && p - suelo(a.x) > 12 && a.y + a.vy * s < p + 5; })) L.push(['Loma adelante', 1]);
  } if (a.hielo > 0.25) L.push(['Hielo en las alas', a.hielo > 0.5]); if (a.dano.fuga) L.push(['Pierde nafta']); if (a.dano.motor > 0.3) L.push(['Motor dañado']); if (a.temperatura > 114) L.push(['Motor caliente']); if (hay.motor && a.combustible < a.d.capacidadCombustible * 0.1 && a.d.tipoMotor !== 'cohete') L.push(['Poca nafta']);
  const k = JSON.stringify(L); if (k !== alAnt) { alAnt = k; alertas.replaceChildren(...L.slice(0, 2).map(([x, g]) => h('b', { class: g ? 'grave' : '' }, x))); }
}
const fijo = { x: '', t: 0 }, pintado = {}; let vAnt = '', sugAnt = null, dedoAnt = null;
const pone = (s, si) => { const e = pone[s] ||= $(s); if (e.hidden === si) e.hidden = !si; }, clase = (s, c, si) => { const e = pone[s] ||= $(s), k = s + c; if (pintado[k] !== si) { pintado[k] = si; e.classList.toggle(c, si); } };
const pistaDe = () => (J.barco ? J.barco.pista : J.pista ? PISTAS.find((p) => p.id === J.pista) : null);
function interfaz(dt) {
  ctl.pintar(); const q = pasoDe(), enPista = J.pista || J.barco, ob = enPista ? pistaDe() : q && !q.baja || mis.modo === 'combate' ? null : mis.modo === 'libre' && !(a.mando.tren && !a.enSuelo && !a.d.trenFijo) ? null : objetivo(a); pone('#visor', !!esc.visor); const Q = J.meta?.x !== undefined ? { x: J.meta.x, y: J.meta.y ?? Math.max(-9, suelo(J.meta.x)) + 45, n: J.meta.n || '', meta: 1 } : enPista && !a.enSuelo ? { x: (ob.x0 + ob.x1) / 2, y: (ob.h || 0) + 20, n: ob.nombre, meta: 1 } : null;
  for (const b of ctl.ac) if (b.sub) { const x = b.sub(); if (b._s !== x) { b._s = x; $('#ac-' + b.id + ' small').textContent = x; } }
  ins.dibujar(a, dt, { ctl, esc, meta: J.meta, pista: ob, marcas: J.marcas, flechas: Q ? [...J.flechas, Q] : J.flechas, mira: a.estrellado ? null : J.mira ? J.mira() : J.r.C?.mira(), rosa: !a.estrellado && !esc.camara.fijo, sinRelojes: !!esc.camara.fijo }); pintarAlertas(); if (pantalla === 'vuelo') hablan(dt); let texto = ''; tAviso -= dt; const s = a.enSuelo, v = Math.abs(a.vx), m = a.mando;
  if (!a.estrellado) { if (q) texto = (typeof q.texto === 'function' ? q.texto(J) : q.texto) || ''; if (!texto && ob && (m.tren || a.d.trenFijo) && !s && a.vy < 0.5 && (!q || q.baja) && !mis.sinConsejo) { const c = (ob.x0 + ob.x1) / 2, d = Math.abs(c - a.x); if (d < 5200 && tVuelo > 3 && (c - a.x) * a.vx > -600 * v && (!a.d.trenFijo || a.altura < 260 && a.ias < a.d.velocidades.aproximacion * 1.5)) texto = consejoFinal(a, ob); } if (!texto && ap && s && v > 5 && !a.enganchado) texto = m.acelerador > 0.1 ? 'Motor al mínimo' : hay.freno && !a.enAgua ? 'Mantené apretado el freno' : ''; if (!texto && !q && s && !ap && v < 2 && ctl.gases < 0.3 && tVuelo > 2.5 && hay.motor) texto = 'Subí el motor con el pulgar izquierdo'; if (!texto && !q && s && !ap && a.ias > a.d.velocidades.rotacion && !a.d.rcs) texto = J.tirar.tirar; }
  if (tAviso > 0 && nTxt) texto = nTxt; else if (texto && fijo.x && texto !== fijo.x && fijo.t > 0) texto = fijo.x; if (texto !== fijo.x) { fijo.x = texto; fijo.t = 1.3; } fijo.t -= dt; if (aviso._t !== texto) { aviso._t = texto; aviso.textContent = texto; }
  const sug = (typeof q?.boton === 'function' ? q.boton(J) : q?.boton) || null; if (sug !== sugAnt) { document.querySelectorAll('.sugerido').forEach((e) => e.classList.remove('sugerido')); if (sug) $(sug)?.classList.add('sugerido'); sugAnt = sug; }
  const d = pantalla === 'vuelo' && !a.estrellado ? (typeof q?.dedo === 'function' ? q.dedo(J) : q?.dedo) || null : null; if (d !== dedoAnt) { dedoAnt = d; const e = $('#dedo'), H = raiz.offsetHeight; e.hidden = !d; if (d) { const izq = d[0] === 'i', an = { arriba: [0, -1], abajo: [0, 1], atras: [-1, 0], adelante: [1, 0], sube: [0.8, -0.6], baja: [0.8, 0.6] }[d.slice(2)] || [0, -1], L = izq ? H * 0.38 : 52; e.style.cssText = `left:${izq ? 'calc(var(--iz) + 19px)' : raiz.offsetWidth - 98 + 'px'};top:${izq ? H * 0.8 : H - 92}px;--dx:${an[0] * L}px;--dy:${an[1] * L}px`; } }
  // Los botones aparecen solo si el avión los tiene
  const no = mis.sinBotones || []; pone('#b-tren', hay.tren && !no.includes('tren')); pone('#b-flaps', hay.flaps && !no.includes('flaps')); pone('#b-tonel', hay.tonel && !no.includes('tonel')); pone('#b-virar', !no.includes('virar')); pone('#b-freno', s && hay.freno && !a.enAgua && !a.estrellado && (v > 1 || ctl.frenando) && m.acelerador < 0.5);
  const tr = a.roto.tren ? 'roto' : a.tren > 0.98 ? 'abajo' : a.tren < 0.02 ? 'arriba' : 'moviendo'; if (tr !== pintado.t) { pintado.t = tr; const b = $('#b-tren'); b.className = tr === 'abajo' ? 'activo' : tr; } if (m.flaps !== pintado.f) { pintado.f = m.flaps; $('#b-flaps small').textContent = m.flaps ? `${a.d.flaps[m.flaps]}°` : ''; $('#b-flaps').classList.toggle('activo', m.flaps > 0); }
  clase('#b-virar', 'activo', !!vuelta); clase('#b-freno', 'activo', ctl.frenando); clase('#b-tonel', 'activo', a.invertido && !vuelta); const vv = lim(1 - (a.vision ?? 1), 0, 1), kv = (a.desmayado ? 1 : vv).toFixed(2) + (a.rojo > 0.05 ? 'r' : ''); if (kv !== vAnt) { vAnt = kv; vision.style.opacity = parseFloat(kv); vision.classList.toggle('rojo', a.rojo > 0.05); }
}

// ————— Humo, polvo y agua —————
function humos(dt) {
  const P = esc.part, r = Math.random, s = a.sentido, ct = Math.cos(a.theta), st = Math.sin(a.theta), en = (x, y) => [a.x + x * ct - y * s * st, a.y + x * st + y * s * ct], T = a.d.tipoMotor, p51 = a.d.id === 'p51d';
  if (a.estrellado) { const c = puntoChoque; if (c && !c.agua) { c.t += dt; tHumo -= dt; if (tHumo < 0) { tHumo = 0.07 + c.t * 0.006; P.echar('negro', c.x + r() * 3 - 1.5, c.y + 0.6, r() * 2 - 1, viento.clima.viento * 0.4, 3 + r() * 3, 0, 1.2 + r()); if (c.t < 25) P.echar('fuego', c.x + r() * 3 - 1.5, c.y + 0.4, r() * 2 - 1, 0, 1, 0, 1 + r()); } } return; }
  tHumo -= dt; if (tHumo < 0 && !a.giro) {
    tHumo = T === 'cohete' && a.potencia > 0.1 ? 0.02 : 0.11; if (T === 'cohete' && a.potencia > 0.1 && a.y < 26000) { const [x, y] = en(-7, 0); for (let i = 0; i < 2; i++) P.echar('vapor', x, y, r() - 0.5, a.vx * 0.4 - 30 * ct, a.vy * 0.4 - 30 * st, 0, 2 + r() * 2); } else if (T === 'helice' && a.kW > 5 && (a.va < 55 || tVuelo < 3 || a.temperatura > 116)) { if (p51) { const [x, y] = en(0.8, 0.45); for (const z of [0.7, -0.7]) P.echar('escape', x, y, z, a.vx * 0.55 - 4 * ct, a.vy * 0.5, z, 0.9); } else for (const q of esc.nave.discos) { const [x, y] = en(q.o.position.x - 1.4, q.o.position.y - 0.3); P.echar('escape', x, y, q.o.position.z, a.vx * 0.55, a.vy * 0.5, 0, 0.8); } }
    if (a.dano.motor > 0.2 || a.roto.motor || a.roto.ala) { const [x, y] = en(0.5, 0.2); P.echar('negro', x, y, 0, a.vx * 0.4, a.vy * 0.4, 0, 1); }
  }
  const sup = a.enSuelo ? entorno.superficie(a.x).tipo : '', v = Math.abs(a.vx); if (a.enAgua && v > 5 && r() < dt * 40) { const [x] = en(0, 0); for (const z of [1.4, -1.4]) P.echar('agua', x - 1, -8.8, z, a.vx * 0.5 + r() * 2, 1 + v * 0.12 * r(), z * (1 + r() * 2), 0.8 + r()); }
  else if (a.enSuelo && sup !== 'asfalto' && v > 7 && r() < dt * v * 0.6) { const [x] = en(a.d.tren?.principal?.x || 0.5, 0); P.echar(sup === 'nieve' || sup === 'sal' ? 'nieve' : 'polvo', x, entorno.suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.25, 0.6, r() - 0.5, 0.7); }
  else if (a.enSuelo && a.rueda.principal.toca && Math.abs(a.rueda.principal.desliza || 0) > 2.5 && v > 6 && r() < dt * 30) { const [x] = en(0.4, -1.6); P.echar('goma', x, entorno.suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.2, 0.5, 0, 0.5); }
  // Volando a ras, el aire del ala levanta agua, nieve o polvo
  if (!a.enSuelo && a.alturaRuedas < 7 && v > 55 && !vuelta && r() < dt * v * 0.35) { const q = entorno.superficie(a.x), x = a.x - s * (6 + r() * 8); P.echar(q.agua ? 'agua' : q.tipo === 'nieve' || q.tipo === 'sal' ? 'nieve' : 'polvo', x, entorno.suelo(x) + 0.2, (r() < 0.5 ? 1 : -1) * (2 + r() * 3), a.vx * 0.22, 1.5 + r() * 2.5, 0, 1.2); }
  if (a.dano.fuga && r() < dt * 25) { const [x, y] = en(-2, 0); P.echar('vapor', x, y, 0, a.vx * 0.7, a.vy * 0.7, 0, 0.5); }
  esc.camara.vibra = a.enSuelo ? (a.enAgua ? lim(v / 30, 0, 1) * 0.3 : lim(v / 60, 0, 1) * (sup === 'asfalto' ? 0.12 : 0.45)) : lim((a._sep || 0) * 1.6, 0, 1.2) + (a.ias > a.d.vne * 0.95 ? 0.5 : 0) + lim((Math.abs(a.nz ?? 1) - 4.5) * 0.06, 0, 0.3) + (T === 'cohete' ? a.potencia * 0.5 * Math.exp(-a.y / 25000) : 0);
}

// ————— Repetición con cámaras de cine y modo foto —————
const rep = { L: [], t: 0, hay: false }, CR = ['x', 'y', 'theta', 'phi', 'z', 'vx', 'vy', 'rpm', 'potencia', 'tren', 'flaps', 'elevador', 'aleron', 'kW'];
function grabar(dt) { if (pantalla !== 'vuelo' || a.estrellado) return; rep.t -= dt; if (rep.t > 0) return; rep.t = 0.1; const o = [tVuelo]; for (const k of CR) o.push(a[k] || 0); o.push(a.giro ? { ...a.giro } : null); rep.L.push(o); if (rep.L.length > 6000) rep.L.splice(0, 1000); rep.hay = rep.L.length > 40; }
let cine = null, foto = null;
function verRepeticion() { if (!rep.hay) return; const vista = esc.camara.vista, L = rep.L, fin = L.at(-1)[0], ini = Math.max(L[0][0], fin - 75), f = Object.create(a); pantalla = 'cine'; limpio(true); $('#cartel').hidden = true; Object.assign(f, { estrellado: false, giro: null, rueda: a.rueda, roto: a.roto, mando: { ...a.mando } }); esc.camara.zoom = 1; cine = { t: ini, fin, L, i: 0, f, cam: -1, tc: 0, vista }; $('#b-cine').hidden = false; }
function finCine() { if (!cine) return; esc.camara.vista = cine.vista; esc.camara.fijo = null; cine = null; $('#b-cine').hidden = true; limpio(false); pantalla = 'fin'; tab.hidden = true; $('#cartel').hidden = false; }
function pasoCine(dt) {
  const c = cine, L = c.L; c.t += dt; c.tc -= dt; if (c.t > c.fin) return finCine(); while (c.i < L.length - 2 && L[c.i + 1][0] < c.t) c.i++; const p = L[c.i], q = L[c.i + 1], k = lim((c.t - p[0]) / Math.max(1e-3, q[0] - p[0]), 0, 1), f = c.f; if (q[0] - p[0] > 2 || q[0] < p[0]) c.t = q[0]; CR.forEach((n, i) => { f[n] = p[i + 1] + (q[i + 1] - p[i + 1]) * (Math.abs(q[i + 1] - p[i + 1]) > 5 && (n === 'theta' || n === 'phi') ? 0 : k); }); f.giro = q.at(-1); f.actualizarAire(); f.estrellado = false; f.enSuelo = f.alturaRuedas < 0.4;
  if (c.tc <= 0) { c.cam = (c.cam + 1) % 4; c.tc = [7, 6, 8, 6][c.cam]; const s = Math.sign(f.vx || 1), T = esc.camara.talla; esc.camara.fijo = [{ p: [f.x + f.vx * 3.4, Math.max(-9, suelo(f.x + f.vx * 3.4)) + 2.2, 26], fov: 24 }, { rel: [-16 * s * T, 4 * T, 9 * T], fov: 38 }, { p: [f.x + f.vx * 4, f.y + 18, 95], fov: 14 }, { rel: [14 * s * T, 1.5, 13 * T], fov: 32 }][c.cam]; }
  esc.dibujar(f, dt, viento.clima.viento, t); son.camDist = 30; son.actualizar(f, dt, '');
}
function modoFoto() { pantalla = 'foto'; $('#cartel').hidden = true; tab.hidden = false; limpio(true); foto = { yaw: 0.35, el: 0.12, d: 24 * esc.camara.talla }; $('#foto').hidden = false; $('#foto p').textContent = 'Arrastrá para girar, dos dedos para acercar'; pintarFoto(); }
function pintarFoto() { const Q = foto; if (!Q) return; const ce = Math.cos(Q.el); esc.camara.fijo = { rel: [Math.sin(Q.yaw) * ce * Q.d, Math.sin(Q.el) * Q.d, Math.cos(Q.yaw) * ce * Q.d], fov: 30 }; esc.dibujar(a, 0.0001, viento.clima.viento, t); }
function salirFoto() { foto = null; esc.camara.fijo = null; $('#foto').hidden = true; limpio(false); pantalla = 'vuelo'; pausa(); }
async function sacarFoto() { pintarFoto(); son.obturador?.(); const b = await new Promise((ok) => $('#mundo').toBlob(ok, 'image/jpeg', 0.92)); if (!b) return; bit.foto(await achicar(b)); try { const f = new File([b], 'karman.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files: [f] }); } catch { /* sin compartir */ } $('#foto p').textContent = 'Quedó en la bitácora'; }
async function achicar(b) { const i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = 360; c.height = Math.round(360 * i.height / i.width); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7); }
function mandosFoto() {
  $('#b-cine').onclick = finCine; $('#f-saca').onclick = sacarFoto; $('#f-sale').onclick = salirFoto; const l = $('#mundo'), P = new Map(); let d0 = 0; l.addEventListener('pointerdown', (e) => { if (foto) P.set(e.pointerId, ctl.local(e)); }); for (const q of ['pointerup', 'pointercancel']) l.addEventListener(q, (e) => { P.delete(e.pointerId); d0 = 0; });
  l.addEventListener('pointermove', (e) => { if (!foto || !P.has(e.pointerId)) return; const p = ctl.local(e), q = P.get(e.pointerId); P.set(e.pointerId, p); if (P.size > 1) { const [x, y] = [...P.values()], d = Math.hypot(x.x - y.x, x.y - y.y); if (d0) foto.d = lim(foto.d * d0 / d, 7, 220); d0 = d; } else { foto.yaw -= (p.x - q.x) * 0.006; foto.el = lim(foto.el + (p.y - q.y) * 0.005, -0.5, 1.3); } pintarFoto(); }); l.addEventListener('wheel', (e) => { if (foto) { foto.d = lim(foto.d * (1 + e.deltaY * 0.001), 7, 220); pintarFoto(); } }, { passive: true });
}

// ————— Bucle: la física va a 240 pasos por segundo, el dibujo a lo que dé el teléfono —————
let ult = 0;
function ajustar(dtReal, js) {
  med.n++; med.t += dtReal; med.js += js; if (med.t < 1) return; med.fps = med.n / med.t; med.ms = med.js / med.n * 1000; med.n = med.t = med.js = 0; const q = $('#medidor'); if (!q.hidden) q.textContent = `${Math.round(med.fps)} cuadros/s\n${med.ms.toFixed(1)} ms, nitidez ${Math.round(esc.escala * 100)} %\n${esc.r.info.render.calls} piezas, ${Math.round(esc.r.info.render.triangles / 1000)} mil caras`; if (med.fijo || document.hidden || pantalla === 'carga' || ocupado) return; const e = esc.escala;
  if (med.fps < 53) { med.sube = 0; if (e > med.piso + 0.005) { if (pantalla === 'vuelo') med.tope = Math.min(med.tope, e - 0.02); esc.ponerEscala(Math.max(med.piso, e - (med.fps < 40 ? 0.18 : 0.08))); } else if (++med.malos === 4 && calidad.sombras) { calidad.sombras = false; esc.r.shadowMap.enabled = false; esc.cielo.luz.castShadow = false; esc.s.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } } else if (med.fps > 57 && ++med.sube > 3 && e < med.tope - 0.005) { med.sube = 0; esc.ponerEscala(Math.min(med.tope, e + 0.07)); } if (op.imagen === 'auto' && pantalla === 'vuelo') op.escala = Math.round(esc.escala * 100) / 100;
}
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const bruto = (ahora - ult) / 1000; if (med.hz.length < 40) { med.hz.push(bruto); if (med.hz.length === 40) med.saltar = [...med.hz].sort((x, y) => x - y)[20] < 0.0125; } if (med.saltar && bruto < 0.0125) return; ult = ahora; const dt = Math.min(0.08, Math.max(0.001, bruto)); if (pantalla === 'carga' || pantalla === 'pausa' || med.manual) return; const j0 = performance.now(); simular(dt); ajustar(bruto, (performance.now() - j0) / 1000);
}
// En los tramos largos y tranquilos el viaje se puede apurar. Se corta solo al acercarse a algo
let apuro = false; const VECES = 4;
function sePuedeApurar() {
  if (pantalla !== 'vuelo' || ocupado || finT !== null || vuelta || a.giro || a.estrellado || a.enSuelo || a.enAgua || !mis || !['libre', 'encargo', 'bombardero', 'portaaviones', 'escuela', 'aterrizaje'].includes(mis.modo) || a.d.tipoMotor === 'cohete' || J?.r?.sinApuro) return false;
  if (a.tiempoEnAire < 4 || a.alturaRuedas < 80 || Math.abs(a.gama) > 0.35 || a._sep > 0.2 || alarma || J.r.C?.vivos?.().length || a.vision < 0.95 || ctl.fuerza > 0.85) return false; for (const s of [4, 8, 14]) if (a.y + a.vy * s < Math.max(-9, suelo(a.x + a.vx * s)) + 45) return false;
  const q = pasoDe(); if (q?.viaje) return q.viaje(J); const p = J.pista || J.barco ? pistaDe() : null; if (p) return Math.abs((p.x0 + p.x1) / 2 - a.x) > 5600; if (J.meta?.x !== undefined) return Math.abs(J.meta.x - a.x) > 2700; return mis.modo === 'libre';
}
function apurar(si) { apuro = si; const b = $('#b-apuro'); b.classList.toggle('activo', si); b.setAttribute('aria-pressed', String(si)); }
function simular(dt, ver = true) { const si = sePuedeApurar(); if (apuro && !si) apurar(false); pone('#b-apuro', si); if (apuro) for (let i = 1; i < VECES && apuro; i++) { avanzar(dt, false); if (!sePuedeApurar()) apurar(false); } avanzar(dt, ver); }
function avanzar(dt, ver = true) {
  t += dt; if (pantalla === 'menu') { if (ver) menu.dibujar(dt, t); return; } if (pantalla === 'escena') { dia.escena?.paso?.(dt, t, ver); voces.actualizar(dt); dia.escena?.sonido?.(dt); return; } if (pantalla === 'cine') return pasoCine(dt); if (pantalla !== 'vuelo' && pantalla !== 'fin') return;
  if (pantalla === 'vuelo' && !ocupado) reglas(dt); if (pantalla !== 'vuelo' && pantalla !== 'fin' || !mis) return; if (pantalla === 'fin' && !a.estrellado) { a.mando.freno = a.enSuelo ? 1 : 0; a.mando.punta = { x: 0, y: 0 }; if (!a.enSuelo) a.mando.acelerador = Math.max(a.mando.acelerador, 0.6); }
  resto += dt; while (resto >= PASO) { resto -= PASO; if (vuelta && !vuelta.fin) vuelta.paso(PASO); else a.paso(PASO); mis.fisica?.(J, PASO); } if (!a.estrellado) grabar(dt); if (a.z && !a.giro) a.z *= Math.exp(-dt * 0.7); eventos(); if (a.estrellado && puntoChoque) { a.vx *= 0.97; a.vy = 0; } esc.camara.corre = pantalla === 'fin' && !a.estrellado ? 3 : undefined;
  humos(dt); const x = a.x, y = a.y, q = a.theta; if (!a.estrellado) { a.x += a.vx * resto; a.y += a.vy * resto; a.theta += a.omega * resto; } if (ver) esc.dibujar(a, dt, viento.clima.viento, t); else esc.cosas.actualizar(dt, t, a, esc.camara.c, viento.clima.viento); a.x = x; a.y = y; a.theta = q; if (pantalla === 'vuelo' && ver) interfaz(dt); voces.actualizar(dt); son.camDist = esc.camara.d; son.actualizar(a, dt, pantalla === 'vuelo' ? alarma : '');
}
function cambio(k) { bit.guardar(); if (k === 'sonido') { son.apagado = !op.sonido; son.silenciar(pantalla === 'pausa'); } if (k === 'musica') son.musicaSi = !!op.musica; if (k === 'imagen') { delete op.escala; imagen(); } if (k === 'pintura') pintura(); if (k === 'manejo' && a && mis && mis.asistido === undefined) a.asistido = op.manejo === 'asistido'; }

async function iniciar() {
  try {
    for (const [k, i] of [['tren', 'tren'], ['flaps', 'flaps'], ['virar', 'virar'], ['tonel', 'rolar'], ['camara', 'camara'], ['pausa', 'pausa']]) $('#b-' + k).innerHTML = icono(ICO[i]) + '<small></small>'; ctl = new Mando(raiz, accion); ins = new Tablero(); medidas(); son.apagado = !op.sonido; son.musicaSi = !!op.musica; son.alArrancar = () => voces.cargar();
    const [tex] = await Promise.all([cargarTexturas((v) => barra(v * 0.6)), document.fonts?.load?.('700 20px B612').catch(() => {}), document.fonts?.load?.('800 20px Sofia').catch(() => {}), document.fonts?.load?.('100px Plantilla').catch(() => {})]); await espera(30);
    try { esc = new Escena($('#mundo'), tex, calidad); } catch (e) { console.error(e); return fallo('Este navegador no puede mostrar gráficos 3D. Probá con Chrome o Safari actualizado.'); } if (location.hash.includes('prueba')) med.fijo = true;
    cielo(op.hora, op.tiempo); viento = new Viento(CLIMAS[op.clima]); entorno.viento = viento; hoja = new Hoja(son, (e) => ctl.local(e));
    const k = { ctl: () => ctl, a: () => a, viento: () => viento, esc: () => esc, bit, op, med, son, voces, raiz, hoja, telon, cielo, montar, volar, cambio, entorno, prepararJ: armarJ, pantalla: () => pantalla, pantallaA, manual: () => med.manual, aMenu, salirDeVuelo, imagen };
    dia = new Escenario(k); k.dia = dia; cohetes = new Cohetes(k); k.cohetes = cohetes; menu = new Menu(k); medidas(); imagen(); mandosFoto(); await menu.entrar((v) => barra(0.65 + v * 0.35)); esc.arte(op.dibujo || 0, 0);
    $('#mundo').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallo('El teléfono cortó los gráficos. Recargá la página para seguir.'); pantalla = 'carga'; }); addEventListener('resize', medidas); addEventListener('orientationchange', () => setTimeout(medidas, 300));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pantalla === 'vuelo') pausa(); son.silenciar(true); bit.guardar(); } else if (pantalla !== 'pausa') { son.silenciar(false); son.c?.resume?.(); } });
    window.karman = { get a() { return a; }, get J() { return J; }, get mis() { return mis; }, get esc() { return esc; }, get menu() { return menu; }, get dia() { return dia; }, get pantalla() { return pantalla; }, get finT() { return finT; }, get vuelta() { return vuelta; }, get ocupado() { return ocupado; }, get ap() { return ap; }, get id() { return id; }, ctl, ins, son, voces, med, bit, mem, op, hoja, volar, aMenu, simular, accion, cohetes, rep, sePuedeApurar, apurar, entorno };
    pantallaA('menu'); requestAnimationFrame(cuadro);
  } catch (e) { console.error(e); fallo('Algo falló al cargar. Recargá la página para probar de nuevo.'); }
}
iniciar();

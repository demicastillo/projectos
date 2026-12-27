import { Escena, cargarTexturas } from './escena.js';
import { Controles } from './controles.js';
import { Instrumentos } from './instrumentos.js';
import { Sonido } from './sonido.js';
import { Guia, objetivo, consejoFinal, nota, CAUSAS } from './guia.js';
import { Avion, PASO } from './fisica/avion.js';
import { MediaVuelta, puedeGirar } from './fisica/maniobras.js';
import { P51D } from './fisica/p51d.js';
import { Viento, CLIMAS } from './fisica/viento.js';
import { HORAS } from './mundo/cielo.js';
import { pisoFisico, suelo, superficie } from './mundo/relieve.js';
import { VISTAS } from './camara.js';

const $ = (s) => document.querySelector(s), raiz = $('#juego'), tab = $('#tablero'), aviso = $('#aviso'), alertas = $('#alertas'), vision = $('#vision');
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const memoria = { leer() { try { return JSON.parse(localStorage.getItem('karman') || '{}'); } catch { return {}; } }, guardar(o) { try { localStorage.setItem('karman', JSON.stringify(o)); } catch { /* sin memoria: no pasa nada */ } } };
const fallo = (t) => { raiz.dataset.pantalla = 'carga'; $('#carga-texto').textContent = t; };

const calidad = { suavizado: true, sombras: true, arboles: 1, nubes: 46, particulas: 500 };
let esc, a, ctl, ins, son = new Sonido(), viento, guia = null, vuelta = null, pantalla = 'carga', t = 0, resto = 0, ap = null, quieto = 0, finT = null, nTxt = '', tAviso = 0, op = {}, estelaHumo = 0, puntoChoque = null, tVuelo = 0;

function medidas() {
  const w = innerWidth, h = innerHeight, g = h > w, W = g ? h : w, H = g ? w : h; raiz.style.width = W + 'px'; raiz.style.height = H + 'px'; raiz.style.transform = g ? 'rotate(90deg) translateY(-100%)' : 'none';
  raiz.classList.toggle('bajo', H < 370); raiz.classList.toggle('angosto', W < 760); if (ctl) ctl.girado = g; esc?.tamano(W, H, Math.min(2, devicePixelRatio || 1));
}
function textosPalanca() { const inv = op.palanca === 'directa'; return { tirar: inv ? 'Empujá la palanca hacia arriba' : 'Tirá de la palanca hacia abajo', empujar: inv ? 'Llevá la palanca hacia abajo' : 'Empujá la palanca hacia arriba' }; }
function leerOpciones() { const mejor = memoria.leer().mejor; op = Object.fromEntries(new FormData($('#opciones'))); if (mejor) op.mejor = mejor; memoria.guardar(op); ctl.invertida = op.palanca === 'directa'; const inv = ctl.invertida; $('#palanca .alta').textContent = inv ? 'Nariz arriba' : 'Nariz abajo'; $('#palanca .baja').textContent = inv ? 'Nariz abajo' : 'Nariz arriba'; }
function decir(x, seg = 3) { nTxt = x; tAviso = seg; }
function pantallaA(p) { pantalla = p; raiz.dataset.pantalla = p; tab.hidden = !(p === 'vuelo' || p === 'fin'); $('#cartel').hidden = true; ctl.activo = p === 'vuelo'; son.menu = p === 'menu'; }

async function empezar(modo) {
  leerOpciones(); son.arrancar(); if (matchMedia('(pointer:coarse)').matches) { try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* algunos teléfonos no dejan */ } }
  const s = modo === 'guia' ? 'pista' : op.salida; viento = new Viento(CLIMAS[op.clima]); a.e.viento = viento; a.asistido = op.manejo === 'asistido' || modo === 'guia'; op.modo = modo;
  if (esc.cielo.hora !== HORAS[op.hora]) esc.ponerHora(HORAS[op.hora]);
  esc.limpiar(); vuelta = null; ap = null; quieto = 0; finT = null; puntoChoque = null; tVuelo = 0; guia = modo === 'guia' ? new Guia(textosPalanca()) : null;
  if (s === 'pista') { a.reiniciar({ x: 60 }); Object.assign(a.mando, { acelerador: 0, cabeceo: 0, freno: 1, flaps: 0, tren: 1 }); ctl.poner(0); }
  else if (s === 'vuelo') { a.reiniciar({ x: 3000, y: 900, v: 115, tren: 0, acelerador: 0.6 }); Object.assign(a.mando, { acelerador: 0.6, cabeceo: 0, freno: 0, flaps: 0, tren: 0 }); ctl.poner(0.6); }
  else { a.reiniciar({ x: -4400, y: 246, v: 56, gama: -0.052, tren: 1, flaps: 50, acelerador: 0.3, combustible: 0.5 }); Object.assign(a.mando, { acelerador: 0.3, cabeceo: 0, freno: 0, flaps: 2, tren: 1 }); ctl.poner(0.3); }
  a.mando.emergencia = false; a.eventos.length = 0; pantallaA('carga'); $('#carga-texto').textContent = 'Preparando el vuelo'; barra(0); await esc.preparar(a, barra); pantallaA('vuelo'); decir(s === 'final' ? 'Seguí la línea celeste hasta la pista' : s === 'vuelo' ? 'El avión es tuyo' : modo === 'guia' ? '' : 'Motor a fondo cuando quieras', 4); resto = 0;
}
function barra(v) { $('#carga .barra i').style.transform = `scaleX(${v})`; }
function menu() { esc.limpiar(); a.reiniciar({ x: 700 }); a.mando.freno = 1; a.mando.flaps = 0; a.mando.tren = 1; a.mando.acelerador = 0; ctl.poner(0); guia = null; vuelta = null; finT = null; puntoChoque = null; a.eventos.length = 0; esc.camara.lado = 1; pantallaA('menu'); return esc.preparar(a); }

function cartel(titulo, texto, datos, botones) {
  $('#c-titulo').textContent = titulo; $('#c-texto').textContent = texto; $('#c-datos').replaceChildren(...datos.flatMap(([k, v]) => { const d = document.createElement('dt'), e = document.createElement('dd'); d.textContent = k; e.textContent = v; return [d, e]; }));
  $('#c-botones').replaceChildren(...botones.map(([nombre, f], i) => { const b = document.createElement('button'), s = document.createElement('strong'); s.textContent = nombre; b.append(s); if (!i) b.className = 'principal'; b.onclick = () => { son.clic(); f(); }; return b; })); $('#cartel').hidden = false; tab.hidden = true;
}
const repetir = () => empezar(op.modo);
function pausa() { if (pantalla === 'vuelo') { pantalla = 'pausa'; ctl.activo = false; son.silenciar(true); cartel('Pausa', op.modo === 'guia' ? 'Primer vuelo' : 'Vuelo libre', [], [['Seguir', seguir], ['Empezar de nuevo', () => { son.silenciar(false); repetir(); }], [$('#medidor').hidden ? 'Ver fluidez' : 'Ocultar fluidez', () => { $('#medidor').hidden = !$('#medidor').hidden; seguir(); }], ['Volver al menú', () => { son.silenciar(false); menu(); }]]); } else if (pantalla === 'pausa') seguir(); }
function seguir() { son.silenciar(false); son.c?.resume?.(); $('#cartel').hidden = true; tab.hidden = false; pantalla = 'vuelo'; ctl.activo = true; }

function accion(que, v) {
  if (que === 'pausa') return pausa(); if (que === 'medidor') { $('#medidor').hidden = !$('#medidor').hidden; return; } if (pantalla !== 'vuelo' || a.estrellado) return; const m = a.mando; son.clic();
  if (que === 'camara') { esc.camara.vista = (esc.camara.vista + 1) % VISTAS.length; decir('Cámara: ' + VISTAS[esc.camara.vista].nombre.toLowerCase(), 1.5); }
  else if (que === 'tren') { if (a.enSuelo && m.tren) return decir('El tren se guarda recién en el aire'); if (a.roto.tren) return decir('El tren está roto'); if (!m.tren && a.ias > a.d.vTren * 1.5) return decir('Muy rápido para bajar el tren: bajá de 410 km/h'); m.tren = m.tren ? 0 : 1; }
  else if (que === 'flaps') { const f = v === 'mas' ? Math.min(2, m.flaps + 1) : v === 'menos' ? Math.max(0, m.flaps - 1) : v; const tope = f === 2 ? a.d.vFlaps[1] * 1.15 : a.d.vFlaps[0]; if (f > m.flaps && a.ias > tope && a.asistido) return decir(f === 2 ? 'Muy rápido para 50: bajá de 305 km/h' : 'Muy rápido para sacar flaps'); m.flaps = f; }
  else if (que === 'tonel') { if (vuelta) return; if (a.enSuelo || a.altura < 45) return decir('Para girar panza arriba necesitás más altura'); a.medioTonel(); }
  else if (que === 'vuelta') { if (vuelta) { vuelta.terminar(); vuelta = null; ctl.poner(a.mando.acelerador); return decir('Mando tuyo'); } const p = puedeGirar(a); if (!p.ok) return decir(p.porque === 'altura' ? 'Primero ganá altura' : 'Necesitás 375 km/h, o 1.150 metros de altura'); vuelta = new MediaVuelta(a, p.modo); decir(p.modo === 'arriba' ? 'Media vuelta por arriba' : 'Media vuelta hacia abajo', 3); }
}

function eventos() {
  const P = esc.part, C = esc.camara, r = Math.random;
  for (const e of a.eventos) {
    const y = suelo(a.x) + 0.1, sup = superficie(a.x).tipo;
    if (e.tipo === 'toque') { const f = Math.abs(e.vs); if (!ap || tVuelo - ap.t > 12) ap = { vs: e.vs, v: e.v, x: e.x, rebotes: 0, sentido: a.sentido, t: tVuelo }; else { ap.rebotes++; ap.vs = Math.min(ap.vs, e.vs); } son.toque(e.vs, e.v); C.sacudon += lim(f * 0.9, 0.3, 4); navigator.vibrate?.(lim(f * 25, 15, 90)); for (let i = 0; i < 9; i++) P.echar(sup === 'asfalto' ? 'goma' : 'polvo', a.x + 0.4 * a.sentido - r(), y, (i % 2 ? 1 : -1) * 1.8 + r() * 0.3, a.vx * (0.12 + r() * 0.2), 0.3 + r() * 1.2, r() - 0.5, 0.7 + lim(f / 3, 0, 1)); if (f > 2.6) decir('Tocaste fuerte', 2); }
    else if (e.tipo === 'despegue') { if (!guia) decir('En el aire', 1.6); if (ap && tVuelo - ap.t > 4) ap = null; }
    else if (e.tipo === 'choque') choque(e);
    else if (e.tipo === 'raspar') { son.raspa = 0.2; if (r() < 0.25) P.echar('chispa', e.x, e.y + 0.1, r() - 0.5, a.vx * 0.6 + r() * 4, 2 + r() * 5, r() * 4 - 2); if (r() < 0.12) { P.echar('polvo', e.x, e.y + 0.2, r() - 0.5, a.vx * 0.3, 1, r(), 1); C.sacudon += 0.25; } if (r() < 0.02) son.crujido(); }
    else if (e.tipo === 'helice') { son.crujido(); C.sacudon += 3; decir('La hélice tocó el piso'); for (let i = 0; i < 14; i++) P.echar('chispa', e.x, y + 0.2, 0, a.vx + r() * 12 - 6, 3 + r() * 8, r() * 10 - 5); }
    else if (e.tipo === 'trenRoto') { son.crujido(); C.sacudon += 3; decir('Se rompió el tren'); } else if (e.tipo === 'alaRota') { son.crujido(); C.sacudon += 4; decir(e.porque === 'g' ? 'El ala no aguantó las G' : 'El ala se rompió por la velocidad', 5); } else if (e.tipo === 'flapsRotos') { son.crujido(); decir('Los flaps se rompieron: ibas muy rápido'); }
    else if (e.tipo === 'flapsSolos') decir('Muy rápido: guardé un punto de flaps'); else if (e.tipo === 'trenSolo') decir('Muy rápido: guardé el tren'); else if (e.tipo === 'desmayo') decir('Te desmayaste por las G. Aflojá la palanca', 4); else if (e.tipo === 'motorRoto') { son.crujido(); decir('El motor se fundió. Buscá dónde planear', 5); } else if (e.tipo === 'sinCombustible') decir('Sin nafta. Planeá hasta la pista', 5);
  } a.eventos.length = 0;
}
function choque(e) {
  const P = esc.part, r = Math.random, d = esc.camara.d, agua = e.causa === 'agua'; esc.romper(a); puntoChoque = { x: a.x, y: Math.max(suelo(a.x), -9), t: 0, agua }; vuelta = null; const V = Math.hypot(a.vx, a.vy);
  if (agua) { son.chapuzon(d); for (let i = 0; i < 70; i++) P.echar('agua', a.x + r() * 8 - 4, -8.8, r() * 8 - 4, a.vx * r() * 0.6 + r() * 8 - 4, 6 + r() * 20, r() * 10 - 5, 1 + r() * 2); }
  else { if (V > 22) { son.explosion(d); for (let i = 0; i < 34; i++) P.echar('fuego', a.x + r() * 6 - 3, a.y + r() * 2, r() * 4 - 2, a.vx * r() * 0.5 + r() * 14 - 7, 2 + r() * 13, r() * 14 - 7, 1.4 + r() * 2.6); for (let i = 0; i < 26; i++) P.echar('negro', a.x + r() * 6 - 3, a.y + 1, r() * 4 - 2, a.vx * r() * 0.35 + r() * 8 - 4, 4 + r() * 9, r() * 8 - 4, 1.3 + r() * 1.6); } else son.crujido(); for (let i = 0; i < 40; i++) P.echar(i % 2 ? 'tierra' : 'chispa', a.x, a.y, 0, a.vx * r() * 0.8 + r() * 14 - 7, 4 + r() * 14, r() * 16 - 8); }
  esc.camara.sacudon += V > 22 ? 9 : 4; navigator.vibrate?.([120, 40, 200]); finT = 3.4; decir('', 0);
}

function reglas(dt) {
  tVuelo += dt; const m = a.mando; ctl.leer(dt);
  if (vuelta) { if (ctl.tocaPalanca) { vuelta.terminar(); vuelta = null; ctl.poner(m.acelerador); decir('Mando tuyo', 1.5); } else if (vuelta.fin) { vuelta = null; ctl.poner(m.acelerador); } }
  if (!vuelta) { m.acelerador = ctl.gases; m.emergencia = ctl.emergencia; m.cabeceo = ctl.cabeceo; } if (a.enSuelo && m.acelerador > 0.12) a._estacionado = false; m.freno = ctl.frenando ? 1 : a.enSuelo && Math.abs(a.vx) < 0.6 && m.acelerador < 0.12 ? 1 : 0;
  // Fin del vuelo: detenido después de haber aterrizado
  if (ap && a.enSuelo && Math.abs(a.vx) < 0.7) { quieto += dt; if (quieto > 1.1 && finT === null) { finT = 0.01; } } else quieto = 0;
  if (!ap && a.roto.helice && a.enSuelo && Math.abs(a.vx) < 0.7 && finT === null) finT = 1.5;
  if (finT !== null) { finT -= dt; if (finT <= 0) terminar(); }
}
function terminar() {
  finT = 1e9; pantalla = 'fin'; ctl.activo = false; const otra = [['Empezar de nuevo', repetir], ['Volver al menú', menu]];
  if (a.estrellado || (!ap && a.roto.helice)) { const c = CAUSAS[a.causa] || (a.causa ? CAUSAS.otro : ['La hélice tocó el piso', 'Con la nariz muy baja, la hélice pega contra la pista. Frená con la cola apoyada.']); cartel(c[0], c[1], [], otra); }
  else { const n = nota(ap, a); const rec = memoria.leer(); const mejor = Math.max(rec.mejor || 0, n.n); op.mejor = mejor; memoria.guardar({ ...op }); cartel(n.titulo, n.texto, [...n.datos, ['Tu mejor nota', String(mejor)]], [['Despegar otra vez', () => { op.modo === 'guia' ? repetir() : empezar(op.modo); }], ['Volver al menú', menu]]); }
}

let alAnt = '', alarma = '';
function pintarAlertas() {
  const L = []; alarma = ''; const h = a.alturaRuedas, sup = Math.sign(a.vx);
  if (!a.estrellado && !a.enSuelo) {
    if (a._sep > 0.35) L.push(['Pérdida: bajá la nariz', 1]); else if (a.ias < 46 && h > 3 && a.flaps < 40) L.push(['Muy lento', 1]); else if (a.ias < 42 && h > 3) L.push(['Muy lento', 1]);
    if (a.ias > a.d.vne * 0.97) { L.push(['Demasiado rápido', 1]); alarma = 'veloc'; } if (a.tren < 0.95 && !a.mando.tren && h < 200 && a.mando.acelerador < 0.25 && a.ias < 95) { L.push(['Falta el tren', 1]); alarma = 'tren'; }
    const pend = suelo(a.x + sup * Math.abs(a.vx) * 6), y6 = a.y + a.vy * 6; if (y6 < pend + 5 && a.vy < -4 && !(a.tren > 0.9 && h < 260 && a.vy > -9) && a.va > 40) L.push(['Tierra: subí', 1]);
  } if (a.temperatura > 114) L.push(['Motor caliente: bajá la potencia']); if (a.combustible < a.d.capacidadCombustible * 0.1) L.push(['Poca nafta']); if ((a.nz ?? 1) > 6) L.push(['Muchas G']);
  const k = JSON.stringify(L); if (k !== alAnt) { alAnt = k; alertas.replaceChildren(...L.slice(0, 3).map(([x, g]) => { const b = document.createElement('b'); b.textContent = x; if (g) b.className = 'grave'; return b; })); }
}
let sugAnt = null, trenAnt = '', fAnt = -1, vAnt = '';
function interfaz(dt) {
  ctl.pintar(); ins.actualizar(a, dt, objetivo(a, guia)); pintarAlertas(); let texto = '', bot = null; tAviso -= dt;
  if (guia && !a.estrellado) { const g = guia.paso(a, dt, !!vuelta); texto = g.texto; bot = g.boton || null; } else if (!a.estrellado && a.asistido && a.mando.tren && !a.enSuelo && a.vy < -0.5 && !guia) { const o = objetivo(a), d = Math.abs((o.x0 + o.x1) / 2 - a.x); if (d < 5200 && tVuelo > 4) texto = consejoFinal(a, o, textosPalanca().tirar); } else if (ap && a.enSuelo && Math.abs(a.vx) > 5) texto = a.mando.acelerador > 0.1 ? 'Motor al mínimo' : 'Mantené apretado el freno';
  if (tAviso > 0 && nTxt) texto = nTxt; if (aviso._t !== texto) { aviso._t = texto; aviso.textContent = texto; } if (bot !== sugAnt) { document.querySelectorAll('.sugerido').forEach((e) => e.classList.remove('sugerido')); if (bot) $(bot)?.classList.add('sugerido'); sugAnt = bot; }
  const tr = a.roto.tren ? 'rota' : a.tren > 0.98 ? 'abajo' : a.tren < 0.02 ? '' : 'moviendo'; if (tr !== trenAnt) { trenAnt = tr; $('#b-tren .luz').className = 'luz ' + tr; } if (a.mando.flaps !== fAnt) { fAnt = a.mando.flaps; document.querySelectorAll('#b-flaps button').forEach((b, i) => b.classList.toggle('activo', i === fAnt)); }
  $('#b-vuelta').classList.toggle('activo', !!vuelta); $('#b-freno').classList.toggle('activo', ctl.frenando);
  const vv = lim(1 - (a.vision ?? 1), 0, 1), kv = (a.desmayado ? 1 : vv).toFixed(2) + (a.rojo > 0.05 ? 'r' : ''); if (kv !== vAnt) { vAnt = kv; vision.style.opacity = parseFloat(kv); vision.classList.toggle('rojo', a.rojo > 0.05); }
}

function humos(dt) {
  const P = esc.part, r = Math.random; if (a.estrellado) { if (puntoChoque && !puntoChoque.agua) { puntoChoque.t += dt; estelaHumo -= dt; if (estelaHumo < 0) { estelaHumo = 0.07 + puntoChoque.t * 0.006; P.echar('negro', puntoChoque.x + r() * 3 - 1.5, puntoChoque.y + 0.6, r() * 2 - 1, viento.clima.viento * 0.4, 3 + r() * 3, 0, 1.2 + r()); if (puntoChoque.t < 25) P.echar('fuego', puntoChoque.x + r() * 3 - 1.5, puntoChoque.y + 0.4, r() * 2 - 1, 0, 1, 0, 1 + r()); } } return; }
  estelaHumo -= dt; const s = a.sentido, ct = Math.cos(a.theta), st = Math.sin(a.theta), en = (x, y) => [a.x + x * ct - y * s * st, a.y + x * st + y * s * ct];
  if (estelaHumo < 0 && a.kW > 5) { const arranque = tVuelo < 3 || a.temperatura > 116; estelaHumo = arranque ? 0.05 : 0.11; if (a.va < 60 || arranque) { const [x, y] = en(0.8, 0.45); for (const z of [0.7, -0.7]) P.echar('escape', x, y, z, a.vx * 0.55 - 4 * ct, a.vy * 0.5, z, arranque ? 1.3 : 0.8); } if (a.roto.motor || a.roto.ala) { const [x, y] = en(1, 0.4); P.echar('negro', x, y, 0, a.vx * 0.4, a.vy * 0.4, 0, 0.8); } }
  if (a.enSuelo) { const v = Math.abs(a.vx), sup = superficie(a.x).tipo, w = a.rueda.principal; if (sup !== 'asfalto' && v > 8 && r() < dt * v * 0.7) { const [x] = en(0.5, -1.6); P.echar('polvo', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.25, 0.6, r() - 0.5, 0.7); } if (sup === 'asfalto' && w.toca && Math.abs(w.desliza) > 2.5 && v > 6 && r() < dt * 30) { const [x] = en(0.4, -1.6); P.echar('goma', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.2, 0.5, 0, 0.5); } }
  esc.camara.vibra = a.enSuelo ? lim(Math.abs(a.vx) / 60, 0, 1) * (superficie(a.x).tipo === 'asfalto' ? 0.12 : 0.5) : lim((a._sep || 0) * 1.6, 0, 1.2) + (a.ias > a.d.vne * 0.95 ? 0.5 : 0);
}

// ————— Bucle: la física va a 240 pasos por segundo, el dibujo a lo que dé el teléfono —————
const med = { n: 0, t: 0, js: 0, fps: 60, ms: 0, malos: 0, tope: 1, sube: 0, saltar: false, hz: [] }; let ult = 0, par = false;
function ajustar(dtReal, js) {
  med.n++; med.t += dtReal; med.js += js; if (med.t < 1 || med.fijo) return; med.fps = med.n / med.t; med.ms = med.js / med.n * 1000; med.n = med.t = med.js = 0; if (document.hidden || pantalla === 'carga') return; const e = esc.escala;
  if (med.fps < 53) { med.sube = 0; if (e > 0.5) { med.tope = Math.min(med.tope, e - 0.02); esc.ponerEscala(Math.max(0.5, e - (med.fps < 40 ? 0.2 : 0.1))); } else if (++med.malos === 4 && calidad.sombras) { calidad.sombras = false; esc.r.shadowMap.enabled = false; esc.cielo.luz.castShadow = false; esc.s.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } } else if (med.fps > 58 && ++med.sube > 5 && e < med.tope) { med.sube = 0; esc.ponerEscala(Math.min(med.tope, e + 0.08)); }
  const q = $('#medidor'); if (!q.hidden) q.textContent = `${Math.round(med.fps)} cuadros/s\n${med.ms.toFixed(1)} ms, nitidez ${Math.round(esc.escala * 100)} %\n${esc.r.info.render.calls} piezas, ${Math.round(esc.r.info.render.triangles / 1000)} mil caras`;
}
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const bruto = (ahora - ult) / 1000; if (med.hz.length < 40) { med.hz.push(bruto); if (med.hz.length === 40) med.saltar = [...med.hz].sort((x, y) => x - y)[20] < 0.0125; } if (med.saltar && bruto < 0.0125) return; ult = ahora; const dt = Math.min(0.08, Math.max(0.001, bruto)); if (pantalla === 'carga' || pantalla === 'pausa' || med.manual) return; const j0 = performance.now(); simular(dt); ajustar(bruto, (performance.now() - j0) / 1000);
}
function simular(dt, ver = true) {
  t += dt; const vuela = pantalla === 'vuelo' || pantalla === 'fin'; if (vuela && pantalla === 'vuelo') reglas(dt); if (pantalla === 'fin' && !a.estrellado) a.mando.freno = 1;
  if (pantalla === 'pausa') return; resto += dt; while (resto >= PASO) { resto -= PASO; if (vuelta && !vuelta.fin) vuelta.paso(PASO); a.paso(PASO); } eventos(); if (a.estrellado && puntoChoque) { a.vx *= 0.97; a.vy = 0; }
  esc.camara.zoom = pantalla === 'menu' ? 0.95 : 1; esc.camara.corre = pantalla === 'menu' ? 1.3 : pantalla === 'fin' && !a.estrellado ? 5 : undefined;
  humos(dt); const x = a.x, y = a.y, q = a.theta; if (!a.estrellado) { a.x += a.vx * resto; a.y += a.vy * resto; a.theta += a.omega * resto; } if (ver) esc.dibujar(a, dt, viento.clima.viento, t); a.x = x; a.y = y; a.theta = q;
  if (vuela) interfaz(dt); son.camDist = esc.camara.d; son.actualizar(a, dt, pantalla === 'vuelo' ? alarma : '');
}

async function iniciar() {
  try {
    ctl = new Controles(raiz, accion); medidas(); const g = memoria.leer(); for (const [k, v] of Object.entries(g)) { const i = document.querySelector(`#opciones input[name="${CSS.escape(k)}"][value="${CSS.escape(String(v))}"]`); if (i) i.checked = true; } leerOpciones();
    const tex = await cargarTexturas((v) => barra(v * 0.6)); await document.fonts?.load?.('700 20px B612').catch(() => {}); $('#carga-texto').textContent = 'Armando el paisaje'; await new Promise((r) => setTimeout(r, 30));
    try { esc = new Escena($('#mundo'), tex, calidad); } catch (e) { console.error(e); return fallo('Este navegador no puede mostrar gráficos 3D. Probá con Chrome o Safari actualizado.'); }
    esc.ponerHora(HORAS[op.hora]); viento = new Viento(CLIMAS[op.clima]); a = new Avion(P51D, { suelo: pisoFisico, superficie, viento }); ins = new Instrumentos(P51D); a.reiniciar({ x: 700 }); a.mando.freno = 1; medidas(); await esc.preparar(a, (v) => barra(0.6 + v * 0.4));
    $('#mundo').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallo('El teléfono cortó los gráficos. Recargá la página para seguir.'); pantalla = 'carga'; });
    $('#m-guia').onclick = () => empezar('guia'); $('#m-libre').onclick = () => empezar('libre'); $('#opciones').addEventListener('change', (e) => { leerOpciones(); son.arrancar(); if (e.target.name === 'hora') esc.ponerHora(HORAS[op.hora]); if (e.target.name === 'clima') viento = a.e.viento = new Viento(CLIMAS[op.clima]); });
    addEventListener('resize', medidas); addEventListener('orientationchange', () => setTimeout(medidas, 300)); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pantalla === 'vuelo') pausa(); son.silenciar(true); } else if (pantalla !== 'pausa') { son.silenciar(false); son.c?.resume?.(); } }); $('#menu').addEventListener('pointerdown', () => son.arrancar());
    pantallaA('menu'); window.karman = { get a() { return a; }, get esc() { return esc; }, ctl, son, med, empezar, menu, simular, accion, get pantalla() { return pantalla; }, get guia() { return guia; }, get vuelta() { return vuelta; } }; requestAnimationFrame(cuadro);
  } catch (e) { console.error(e); fallo('Algo falló al cargar. Recargá la página para probar de nuevo.'); }
}
iniciar();

import { Escena, cargarTexturas } from './escena.js';
import { Controles } from './controles.js';
import { Instrumentos } from './instrumentos.js';
import { Sonido } from './sonido.js';
import { Voces, Radio } from './radio.js';
import { Bitacora, Memoria, SELLOS } from './bitacora.js';
import { Papeles, ESTACIONES } from './papeles.js';
import { Hangar, cargarHangar, EN_MUNDO } from './hangar.js';
import { Guia, objetivo, consejoFinal, nota, CONSEJOS, dedoDe, sePaso } from './guia.js';
import { Avion, PASO } from './fisica/avion.js';
import { MediaVuelta, Viraje, puedeGirar } from './fisica/maniobras.js';
import { FLOTA } from './fisica/flota.js';
import { Hoja } from './hoja.js';
import { Paneles } from './paneles.js';
import { basicas, ESCUELA, CARRERAS, carrera } from './misiones.js';
import { COMBATES } from './combate.js';
import { BOMBARDEOS } from './bombardero.js';
import { Dialogo } from './dialogo.js';
import { Historia } from './historia.js';
import { pagar } from './revision.js';
import { Viento, CLIMAS } from './fisica/viento.js';
import { HORAS, TIEMPOS } from './mundo/cielo.js';
import { PISTAS, pisoFisico, suelo, superficie } from './mundo/relieve.js';
import { VISTAS } from './camara.js';

const $ = (s) => document.querySelector(s), raiz = $('#juego'), tab = $('#tablero'), aviso = $('#aviso'), alertas = $('#alertas'), vision = $('#vision'), telon = $('#telon');
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), espera = (ms) => new Promise((r) => setTimeout(r, ms));
const fallo = (t) => { raiz.dataset.pantalla = 'carga'; $('#carga-texto').textContent = t; };

const bit = new Bitacora(), op = bit.op, mem = new Memoria(); { const D = { salida: 'pista', manejo: 'asistido', avion: 'p51d', panel: 'completo', mano: 'derecha', clima: 'brisa', hora: 'tarde', tiempo: 'despejado', nafta: 1, palanca: 'avion', imagen: 'auto', sonido: 1, musica: 1, pintura: 0 }; for (const k in D) op[k] ??= D[k]; if (!HORAS[op.hora]) op.hora = 'tarde'; if (!CLIMAS[op.clima]) op.clima = 'brisa'; if (!TIEMPOS[op.tiempo]) op.tiempo = 'despejado'; if (!['pista', 'aire', 'final', 'condor'].includes(op.salida)) op.salida = 'pista'; if (!FLOTA[op.avion]) op.avion = 'p51d'; }
const calidad = { suavizado: true, sombras: true, arboles: 1, nubes: 46, particulas: 500 };
let hoja, pan, dia, mis = null, J = null, id = '', esc, han, pap, a, ctl, ins, viento, guia = null, vuelta = null, pantalla = 'carga', modo = 'libre', t = 0, resto = 0, ap = null, quieto = 0, finT = null, nTxt = '', tAviso = 0, estelaHumo = 0, puntoChoque = null, tVuelo = 0, ocupado = false;
const son = new Sonido(), voces = new Voces(son), radio = new Radio(son, voces);
voces.alHablar = (x, g) => dia?.alHablar(x, g);

function medidas() {
  const w = innerWidth, h = innerHeight, g = h > w, W = g ? h : w, H = g ? w : h; raiz.style.width = W + 'px'; raiz.style.height = H + 'px'; raiz.style.transform = g ? 'rotate(90deg) translateY(-100%)' : 'none';
  raiz.classList.toggle('bajo', H < 370); raiz.classList.toggle('angosto', W < 760); if (ctl) ctl.girado = g; esc?.tamano(W, H, Math.min(3, devicePixelRatio || 1)); han?.tamano(W, H); ins?.medir(); if (pantalla === 'hangar') tarjetas();
}
// Nitidez: la nativa del teléfono si la aguanta. "Sola" arranca donde ya andaba fluido y sube de a poco
function imagen() { const d = Math.min(3, devicePixelRatio || 1); med.piso = op.imagen === 'nitida' ? 0.72 : 0.45; med.tope = op.imagen === 'fluida' ? Math.min(1, 1.4 / d) : 1; esc.ponerEscala(op.imagen === 'nitida' ? 1 : op.imagen === 'fluida' ? med.tope : lim(op.escala || 2 / d, 0.5, 1)); }
function textosPalanca() { const inv = op.palanca === 'directa'; return { tirar: inv ? 'Llevá el pulgar derecho hacia arriba' : 'Tirá del pulgar derecho hacia abajo', empujar: inv ? 'Llevá el pulgar derecho hacia abajo' : 'Empujá el pulgar derecho hacia arriba', tirarCorto: inv ? 'Empujá' : 'Tirá' }; }
function decir(x, seg = 3) { nTxt = x; tAviso = seg; }
function pantallaA(p) { pantalla = p; raiz.dataset.pantalla = p; tab.hidden = !(p === 'vuelo' || p === 'fin'); $('#cartel').hidden = true; $('#hangar').hidden = p !== 'hangar'; $('#escena').hidden = p !== 'escena'; ctl.activo = p === 'vuelo'; son.adentro = p === 'hangar'; if (!tab.hidden) ins.medir(); }
function barra(v) { $('#carga .barra i').style.transform = `scaleX(${v})`; }

// El primer vuelo es siempre de tarde y despejado; los demás, con lo que diga la pizarra
let cieloDe = '';
function cielo(h, q) { const k = h + q; if (k === cieloDe) return; cieloDe = k; esc.ponerHora(HORAS[h], TIEMPOS[q]); }

// ————— El avión que se maneja —————
const entorno = { suelo: pisoFisico, superficie, viento: null };
function montar(k) {
  if (id === k) return; id = k; const d = FLOTA[k]; esc.poner(k); entorno.hielo = null; a = new Avion(d, entorno); ins.poner(a.d); esc.pintar((pap.pinturas[op.pintura] || pap.pinturas[0]).c);
  document.querySelectorAll('#b-flaps button').forEach((b, i) => { b.textContent = a.d.flaps[i]; b.setAttribute('aria-label', `Flaps en ${a.d.flaps[i]}`); }); hay.flaps = a.d.flaps[2] > 0; hay.tren = !a.d.trenFijo; hay.freno = !a.d.flota || !!a.d.anfibio || !a.d.trenFijo; hay.tonel = (a.d.rolido ?? 1) >= 0.9; hay.motor = a.d.tipoMotor !== 'ninguno'; trenAnt = fAnt = -1; $('#gases').hidden = !hay.motor;
}
const hay = { flaps: true, tren: true, freno: true, tonel: true, motor: true }, Vp = () => a.d.velocidades.perdida || a.d.velocidades.aproximacion * 0.78, KM = (v) => String(Math.round(v * 3.6 / 5) * 5).replace(/\B(?=(\d{3})+$)/, '.');

// Lo que una misión puede mirar y tocar
function armarJ(m) {
  return { get a() { return a; }, get esc() { return esc; }, get cosas() { return esc.cosas; }, get t() { return tVuelo; }, get ap() { return ap; }, get viento() { return viento; }, get gases() { return ctl.gases; }, son, voces, ctl, bit, op, mis: m, e: { p: 0, tp: 0 }, meta: null, marcas: [], flechas: [], pista: null, r: {},
    reinicia: (x) => { reintento(x); }, decir, dice: (q, x, o) => voces.di(q, x, o), acciones: (L) => ctl.ponerAcciones(L), ganar, perder, soltarAp: () => { ap = null; quieto = 0; }, camara: esc.camara, dia, montar, hoja, papel: (d) => { if (pantalla !== 'vuelo') return; pantalla = 'pausa'; ctl.activo = false; son.silenciar(true); const f = d.alCerrar; hoja.abrir({ ...d, alCerrar: () => { f?.(); seguir(); } }); }, tirar: textosPalanca() };
}
// ————— Salir a volar —————
async function pantallaEntera() { if (!matchMedia('(pointer:coarse)').matches) return; try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* algunos teléfonos no dejan */ } }
// Lo comprado en el taller. No corre en carreras, escuela ni historia: ahí todos salen iguales
function mejorar(si) { if (id !== 'p51d') return; const M = si ? bit.x.mejoras || {} : {}, d = FLOTA.p51d; Object.assign(a.d, { cd0: d.cd0 * (M.pulido ? 0.94 : 1), parFreno: d.parFreno * (M.frenos ? 1.35 : 1), rendimientoMax: d.rendimientoMax + (M.helice ? 0.02 : 0), rendimientoEstatico: d.rendimientoEstatico + (M.helice ? 0.05 : 0) }); }
async function volar(q) {
  if (ocupado) return; ocupado = true; son.arrancar(); pantallaEntera(); await entrando; const m = mis = typeof q === 'string' ? basicas[q](op) : q; modo = typeof q === 'string' ? q : 'mision'; ultima = q; hoja.cerrar(true); telon.classList.add('puesto');
  await espera(med.manual ? 10 : 300); if (han.adentro) han.salir(); radio.apagar(); const dado = (k, x) => (m[k] === undefined ? x : m[k]), hora = dado('hora', op.hora), tiempo = dado('tiempo', op.tiempo), clima = dado('clima', op.clima); cielo(hora, tiempo); montar(m.avion || op.avion); mejorar(modo === 'libre' || m.modo === 'encargo'); viento = new Viento(typeof clima === 'string' ? CLIMAS[clima] : clima); entorno.viento = viento; entorno.hielo = m.hielo || null; a.asistido = m.asistido ?? (op.manejo === 'asistido'); ctl.invertida = op.palanca === 'directa';
  esc.limpiar(); vuelta = null; ap = null; quieto = 0; finT = null; puntoChoque = null; tVuelo = 0; apurar(false); simular.aviso = -99; esc.visor = null; fallas = {}; ins.sinVel = false; guia = modo === 'guia' ? new Guia(textosPalanca()) : null; J = armarJ(m); ctl.ponerAcciones([]); ins.marcas = J.marcas; ins.sinAvisos = !!m.sinAlertas; ins.meta = null; pintarMira(null); esc.camara.fijo = null; pintarFlechas([]);
  const s = m.salida || {}, nafta = dado('nafta', op.nafta), carga = m.carga || 0, cargaX = m.cargaX || 0, d = a.d, vuela = s.v > 0;
  a.reiniciar({ x: s.x ?? 60, y: vuela ? s.y : null, v: s.v || 0, gama: s.gama || 0, combustible: nafta, tren: d.trenFijo ? 1 : s.tren ?? (vuela ? 0 : 1), flaps: d.flaps[s.flaps || 0], acelerador: s.motor || 0, sentido: s.sentido || 1, carga, cargaX }); a.fuerzaExtra = null; a.cdExtra = 0; a.motorMuerto = 0; a.factorConsumo = m.consumo ?? 1; a.inmune = !!m.inmune; a.camaras = m.camaras ?? 1; son.oido = !!m.oido; raiz.classList.toggle('sinRelojes', !!m.oido); raiz.classList.remove('sinPanel'); a.z = 0; a.giro = null;
  Object.assign(a.mando, { acelerador: s.motor || 0, cabeceo: 0, freno: vuela ? 0 : 1, flaps: s.flaps || 0, tren: d.trenFijo ? 1 : s.tren ?? (vuela ? 0 : 1), emergencia: false, calefactor: false }); ctl.poner(s.motor || 0); a.eventos.length = 0; esc.camara.lado = s.sentido || 1; esc.camara.zoom = 1; esc.camara.corre = undefined; esc.vida.g && (esc.vida.g.visible = true); m.inicio?.(J); m.sinc?.(J); await esc.preparar(a); pantallaA('vuelo'); mem.limpiar(); bit.empezar(a, { salida: vuela ? 'aire' : 'pista', cae: esc.cielo.tiempo.cae, noche: !!esc.cielo.hora.noche, clima: typeof clima === 'string' ? clima : 'propio', tiempo, hora, avion: id });
  rep.L = []; rep.hay = false; voces.vuelo(); Object.assign(rad, { paso: -1, final: 0, reves: 0 }); if (modo === 'libre' && !vuela && a.x === 60) voces.decir('torre', esc.cielo.tiempo.mojado > 0.5 ? 'mojada' : bit.n % 2 ? 'libre' : 'despegar', { vence: 8 });
  decir(m.aviso ?? (guia ? '' : vuela ? 'El avión es tuyo' : hay.motor ? 'Pulgar izquierdo arriba: motor a fondo' : ''), 4); resto = 0; entrarPaso(0); telon.classList.remove('puesto'); ocupado = false;
}
// Una misión es una lista de pasos. Cada paso dice qué hacer, a dónde ir y cuándo está cumplido
let ultima = 'libre', fallas = {};
const pasoDe = () => mis?.pasos?.[J.e.p];
function entrarPaso(p) { if (!J) return; J.e.p = p; J.e.tp = 0; const q = pasoDe(); J.meta = null; if (!q) return; q.entrar?.(J); mem.marcar(a, guardado()); const x = typeof q.voz === 'function' ? q.voz(J) : q.voz; if (x) for (const l of [].concat(x[0]?.pop ? x : [x])) J.dice(...l); }
const guardado = () => ({ guia: guia && [guia.e, guia.t], ap: ap && { ...ap }, t: tVuelo, v: bit.v?.t || 0, e: J && JSON.parse(JSON.stringify(J.e)) });
function reglasMision(dt) {
  if (!mis || !J || a.estrellado || finT !== null || ocupado) return; const q = pasoDe(); J.e.tp += dt; mis.paso?.(J, dt); if (pasoDe() !== q || finT !== null || ocupado || pantalla !== 'vuelo') return; if (!q) return; q.cada?.(J, dt); if (finT !== null || ocupado || pantalla !== 'vuelo') return;
  J.meta = typeof q.meta === 'function' ? q.meta(J) : q.meta || J.meta; if (q.listo?.(J)) { q.salir?.(J); if (J.e.p + 1 >= mis.pasos.length) ganar(); else entrarPaso(J.e.p + 1); }
}
// ————— Hangar —————
const SITIOS = [['avion', 'Volar', [0.75, 0.95, 0.1], -2], ['libreta', 'Libreta', [-0.32, 0.86, 9.72], -1.5], ['mapa', 'Mapa', [-3.55, 2.22, 5], 1.5], ['banco', 'Taller', [4.0, 1.02, 5.0], 1], ['radio', 'Radio', [0.83, 1.06, 9.6], 1.5]];
const ROTULO = { libreta: '', mapa: '', avion: '', radio: '', banco: 'Elegí un tarro' };
let entrando = null; // un vuelo nunca arranca mientras el hangar todavía se está armando
function hangar(foco) { return entrando = armarHangar(foco); }
async function armarHangar(foco = 'general') {
  telon.classList.add('puesto'); await espera(300); esc.limpiar(); voces.callar(); mis = J = null; ctl.ponerAcciones([]); pintarMira(null); fallas = {}; ins.sinVel = false; esc.camara.fijo = null; montar('p51d'); pintarFlechas([]); a.fuerzaExtra = null; a.reiniciar({ x: EN_MUNDO.x, carga: 0, cargaX: 0 }); a.mando.freno = 1; a.mando.acelerador = 0; a.eventos.length = 0; ctl.poner(0); son.oido = false; raiz.classList.remove('sinRelojes', 'sinPanel'); a.motorMuerto = 0; a.factorConsumo = 1; a.inmune = false; a.camaras = 1; guia = vuelta = null; finT = null; puntoChoque = null; pap.todo(); han.entrar(a);
  cielo(op.hora, op.tiempo); han.iluminar(); han.foco = foco; han.desde = null; han.pose = han.copia(han.P[foco]); pantallaA('hangar'); await esc.preparar(a); ir(foco, true); telon.classList.remove('puesto');
}
function ir(k, ya = false) {
  if (!ya) { if (!han.quieta && han.foco === k) return; han.ir(k); son.clic(); } raiz.dataset.foco = k; $('#b-volver').hidden = k === 'general'; $('#rotulo').textContent = ROTULO[k] || ''; if (k === 'libreta') { pap.pagina = 0; pap.libreta(); } if (k === 'avion') pap.pizarra(); toques(); if (k === 'general') tarjetas(); if (!ya && k !== 'radio' && k !== 'general') setTimeout(() => { if (han.foco === k && pantalla === 'hangar') pan.abrir(k); }, med.manual ? 0 : 420);
}
function tarjetas() {
  const c = $('#tarjetas'); if (!c.children.length) for (const [k, n, , g] of SITIOS) { const b = document.createElement('button'), s = document.createElement('span'); b.dataset.ir = k; s.textContent = n; s.style.setProperty('--g', g + 'deg'); b.append(s); b.onclick = () => { son.arrancar(); ir(k); }; c.append(b); }
  const P = han.copia(han.pose); han.aplicar(han.P.general); [...c.children].forEach((b, i) => { const [x, y] = han.enPantalla(SITIOS[i][2]); b.style.transform = `translate(${lim(x, 52, han.w - 52).toFixed(0)}px,${lim(y, 26, han.h_ - 26).toFixed(0)}px) translate(-50%,-50%)`; b.classList.toggle('llama', SITIOS[i][0] === 'avion' && !bit.sellos.solo); }); han.aplicar(P);
}
const HOJAS = { avion: ['pizarra'], libreta: ['pagI', 'pagD'], mapa: ['mapa'], radio: ['dial', 'teclas'] };
// Los mismos lugares que se tocan en la escena, como botones para teclado y lector de pantalla
function toques() {
  const L = []; for (const h of HOJAS[han.foco] || []) for (const z of pap.hojas[h].zonas) L.push([z.nombre, () => { z.f(); toques(); }, z.activo]); if (han.foco === 'banco') pap.pinturas.forEach((p, i) => L.push([p.n, () => pintar(i), op.pintura === i])); if (han.foco === 'radio') for (const e of ESTACIONES) L.push([`Sintonizar ${e.n || 'otra señal'}`, () => { pap.girar(e.x); }, false]);
  const F = document.activeElement?.parentNode === $('#toques') ? document.activeElement.textContent.split(':')[0] : null; $('#toques').replaceChildren(...L.map(([n, f, si]) => { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', si); b.onclick = () => { son.arrancar(); f(); }; return b; })); if (F) [...$('#toques').children].find((b) => b.textContent.startsWith(F))?.focus();
}
let pintando = null;
function pintar(i) { if (pintando) return; if (i === op.pintura) { $('#rotulo').textContent = pap.pinturas[i].n; return; } op.pintura = i; bit.guardar(); han.ir('pintar', 0.8); raiz.dataset.foco = 'pintar'; $('#rotulo').textContent = pap.pinturas[i].n; pintando = { i, t: -0.75 }; esc.pintar(pap.pinturas[i].c, 9); toques(); }
function pintura(dt) {
  if (!pintando) return; const q = pintando, antes = q.t; q.t += dt; if (antes < 0 && q.t >= 0) son.soplete(1.9); const X = 6 - Math.max(0, q.t) / 1.9 * 12; esc.pint.uFrente.value = X; if (q.t > 2.4) { pintando = null; esc.pintar(pap.pinturas[q.i].c); han.iluminar(); if (raiz.dataset.foco === 'pintar') { han.ir('banco', 0.8); raiz.dataset.foco = 'banco'; } }
}
function cambio(k) {
  bit.guardar(); if (['hora', 'tiempo'].includes(k)) { son.tiza(); requestAnimationFrame(() => { cielo(op.hora, op.tiempo); han.iluminar(); }); } else if (k === 'clima') { son.tiza(); viento = a.e.viento = new Viento(CLIMAS[op.clima]); } else if (k === 'nafta' || k === 'manejo') son.tiza(); else son.clic();
  if (k === 'sonido') { son.apagado = !op.sonido; son.silenciar(false); } if (k === 'musica') son.musicaSi = !!op.musica; if (k === 'imagen') { delete op.escala; imagen(); } if (k === 'palanca') ctl.invertida = op.palanca === 'directa'; if (k === 'panel' || k === 'mano') aspecto(); toques();
}
const aspecto = () => { raiz.classList.toggle('limpio', op.panel === 'limpio'); raiz.classList.toggle('zurdo', op.mano === 'izquierda'); };
function mandosHangar() {
  const l = $('#mundo'), nd = (p) => [p.x / han.w * 2 - 1, 1 - p.y / han.h_ * 2]; let dial = false, ini = null;
  const mover = (p) => { const u = han.enHoja('dial', ...nd(p), true); if (u) pap.girar(u[0]); };
  l.addEventListener('pointerdown', (e) => { if (pantalla !== 'hangar' || !han.quieta) return; son.arrancar(); const p = ctl.local(e); ini = p; if (han.foco === 'radio' && han.enHoja('dial', ...nd(p))) { dial = true; try { l.setPointerCapture(e.pointerId); } catch { /* sin captura */ } mover(p); } });
  l.addEventListener('pointermove', (e) => { if (dial) mover(ctl.local(e)); });
  l.addEventListener('pointerup', (e) => {
    if (dial) { dial = false; ini = null; bit.guardar(); return; } if (pantalla !== 'hangar' || !ini || !han.quieta) return; const p = ctl.local(e), q = ini; ini = null; const dx = p.x - q.x, [x, y] = nd(p);
    if (han.foco === 'general') { const k = han.objeto(x, y); if (k) ir(k); return; } if (han.foco === 'libreta' && Math.abs(dx) > 46) return pap.pasar(dx < 0 ? 1 : -1), toques();
    if (Math.hypot(dx, p.y - q.y) > 24) return; if (han.foco === 'banco') { const i = han.pote(x, y); if (i >= 0) pintar(i); return; } for (const h of HOJAS[han.foco] || []) { const u = han.enHoja(h, x, y); if (!u) continue; const z = pap.hojas[h].en(...u); if (z) { z.f(); toques(); } return; } ir('general');
  });
  $('#b-volver').onclick = () => { if (!pintando) ir('general'); }; addEventListener('keydown', (e) => { if (e.code === 'Escape' && pantalla === 'hangar' && han.foco !== 'general' && !pintando) ir('general'); });
}

function cartel(titulo, texto, datos, botones) {
  $('#c-titulo').textContent = titulo; $('#c-texto').textContent = texto; $('#c-datos').replaceChildren(...datos.flatMap(([k, v]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = k; d.textContent = v; return [t, d]; }));
  $('#c-botones').replaceChildren(...botones.map(([nombre, f], i) => { const b = document.createElement('button'); b.textContent = nombre; if (!i) b.className = 'principal'; b.onclick = () => { son.clic(); f(); }; return b; })); $('#cartel').hidden = false; tab.hidden = true;
}
const repetir = () => volar(ultima), salirAlHangar = () => { const f = mis?.alSalir; if (f) return f(); hangar(); };
function pausa() { if (pantalla === 'vuelo' && !ocupado) { pantalla = 'pausa'; ctl.activo = false; voces.callar(); son.silenciar(true); cartel('Pausa', mis?.titulo && modo === 'mision' ? mis.titulo : '', [], [['Seguir', seguir], ['Empezar de nuevo', () => { son.silenciar(false); repetir(); }], ['Modo foto', modoFoto], ['Opciones', () => pan.opciones()], [mis?.alSalir ? 'Salir' : 'Al hangar', () => { son.silenciar(false); salirAlHangar(); }]]); } else if (pantalla === 'pausa') seguir(); }
function seguir() { hoja.cerrar(true); limpio(false); son.silenciar(false); son.c?.resume?.(); $('#cartel').hidden = true; tab.hidden = false; pantalla = 'vuelo'; ctl.activo = true; }

function accion(que, v) {
  if (que === 'pausa') return pantalla === 'vuelo' || pantalla === 'pausa' ? pausa() : undefined; if (que === 'medidor') { $('#medidor').hidden = !$('#medidor').hidden; return; } if (pantalla !== 'vuelo' || a.estrellado) return; const m = a.mando; if (que !== 'accion') son.clic();
  if (que === 'camara') { esc.camara.vista = (esc.camara.vista + 1) % VISTAS.length; if (guia) guia.miro = true; decir('Cámara: ' + VISTAS[esc.camara.vista].nombre.toLowerCase(), 1.5); }
  else if (que === 'accion') { const x = ctl.ac?.[v]; if (x) x.f(true); }
  else if (que === 'tren') { if (!hay.tren) return; if (a.enSuelo && !a.enAgua && m.tren) return decir('El tren se guarda recién en el aire'); if (a.roto.tren) return decir('El tren está roto'); if (!m.tren && a.ias > a.d.vTren * 1.5) return decir(`Muy rápido para bajar el tren: bajá de ${KM(a.d.vTren * 1.15)} km/h`); m.tren = m.tren ? 0 : 1; }
  else if (que === 'flaps') { if (!hay.flaps) return; const f = v === 'mas' ? Math.min(2, m.flaps + 1) : v === 'menos' ? Math.max(0, m.flaps - 1) : v; const tope = f === 2 ? a.d.vFlaps[1] * 1.15 : a.d.vFlaps[0]; if (f > m.flaps && a.ias > tope && a.asistido) return decir(`Muy rápido para flaps en ${a.d.flaps[f]}: bajá de ${KM(f === 2 ? a.d.vFlaps[1] : a.d.vFlaps[0])} km/h`); m.flaps = f; }
  else if (que === 'tonel') { if (vuelta || !hay.tonel) return; if (a.enSuelo || a.altura < 45) return decir('Para girar panza arriba necesitás más altura'); a.medioTonel(); }
  else if (que === 'vuelta') { if (vuelta) { if (vuelta.propio) return; vuelta.terminar(); vuelta = null; ctl.poner(a.mando.acelerador); return decir('Mando tuyo'); } if (a.enSuelo && Math.abs(a.vx) < 3) return girarEnTierra(); const p = puedeGirar(a); if (!p.ok) return decir(p.porque === 'altura' ? 'Primero ganá altura' : 'Primero juntá velocidad'); vuelta = p.modo === 'plano' ? new Viraje(a) : new MediaVuelta(a, p.modo); if (!guia) decir(p.modo === 'plano' ? 'Viraje' : p.modo === 'arriba' ? 'Media vuelta por arriba' : 'Media vuelta hacia abajo', 2); }
}
// Detenido en la pista, dar vuelta el avión: medio círculo rodando, que acá pasa en un pestañeo
async function girarEnTierra() { if (ocupado) return; ocupado = true; telon.classList.add('puesto'); await espera(med.manual ? 5 : 320); const s = a.sentido, f = a.combustible / Math.max(1, a.d.capacidadCombustible), g = a.mando.flaps, dn = { ...a.dano }, ro = { ...a.roto }; a.reiniciar({ x: a.x, combustible: f, tren: 1, flaps: a.d.flaps[g], sentido: -s, carga: a.carga, cargaX: a.cargaX }); Object.assign(a.dano, dn); Object.assign(a.roto, ro); a.mando.freno = 1; ctl.poner(0); esc.camara.lado = -s; await esc.preparar(a); bit.salto(); telon.classList.remove('puesto'); ocupado = false; }

const callada = () => modo !== 'libre';
function eventos() {
  const P = esc.part, C = esc.camara, r = Math.random;
  for (const e of a.eventos) { mis?.evento?.(J, e);
    const y = suelo(a.x) + 0.1, sup = superficie(a.x).tipo;
    if (e.tipo === 'toque') { const f = Math.abs(e.vs); if (f > 1.7 && modo !== 'guia') gastar((f - 1.7) * 7); if (!ap || tVuelo - ap.t > 12) ap = { vs: e.vs, v: e.v, x: e.x, rebotes: 0, sentido: a.sentido, t: tVuelo }; else { ap.rebotes++; ap.vs = Math.min(ap.vs, e.vs); } son.toque(e.vs, e.v); C.sacudon += lim(f * 0.9, 0.3, 4); navigator.vibrate?.(lim(f * 25, 15, 90)); for (let i = 0; i < 9; i++) P.echar(sup === 'asfalto' ? 'goma' : 'polvo', a.x + 0.4 * a.sentido - r(), y, (i % 2 ? 1 : -1) * 1.8 + r() * 0.3, a.vx * (0.12 + r() * 0.2), 0.3 + r() * 1.2, r() - 0.5, 0.7 + lim(f / 3, 0, 1)); if (tVuelo > 5) { if (f > 2.6) !callada() && voces.decir('torre', 'fuerte', { otra: 40, urge: true }); else if (f < 1.1 && a.asistido !== null) rad.suave = 1.6; } }
    else if (e.tipo === 'despegue') { if (!guia && modo === 'libre') decir('En el aire', 1.6); }
    else if (e.tipo === 'choque') choque(e);
    else if (e.tipo === 'raspar') { son.raspa = 0.2; if (r() < 0.25) P.echar('chispa', e.x, e.y + 0.1, r() - 0.5, a.vx * 0.6 + r() * 4, 2 + r() * 5, r() * 4 - 2); if (r() < 0.12) { P.echar('polvo', e.x, e.y + 0.2, r() - 0.5, a.vx * 0.3, 1, r(), 1); C.sacudon += 0.25; } if (r() < 0.02) son.crujido(); }
    else if (e.tipo === 'helice') { son.crujido(); C.sacudon += 3; decir('La hélice tocó el piso'); for (let i = 0; i < 14; i++) P.echar('chispa', e.x, y + 0.2, 0, a.vx + r() * 12 - 6, 3 + r() * 8, r() * 10 - 5); }
    else if (e.tipo === 'trenRoto') { son.crujido(); C.sacudon += 3; decir('Se rompió el tren'); } else if (e.tipo === 'alaRota') { son.crujido(); C.sacudon += 4; decir(e.porque === 'g' ? 'El ala no aguantó las G' : 'El ala se rompió por la velocidad', 5); } else if (e.tipo === 'flapsRotos') { son.crujido(); decir('Los flaps se rompieron: ibas muy rápido'); }
    else if (e.tipo === 'flapsSolos') decir('Muy rápido: guardé un punto de flaps'); else if (e.tipo === 'trenSolo') decir('Muy rápido: guardé el tren'); else if (e.tipo === 'desmayo') decir('Te desmayaste por las G. Aflojá la palanca', 4); else if (e.tipo === 'motorRoto') { son.crujido(); decir('El motor se fundió. Buscá dónde planear', 5); } else if (e.tipo === 'sinCombustible') decir('Sin combustible. Planeá hasta la pista', 5);
  } a.eventos.length = 0;
}
function choque(e) {
  const P = esc.part, r = Math.random, d = esc.camara.d, agua = e.causa === 'agua'; esc.romper(a); puntoChoque = { x: a.x, y: Math.max(suelo(a.x), -9), t: 0, agua }; vuelta = null; const V = Math.hypot(a.vx, a.vy);
  if (agua) { son.chapuzon(d); for (let i = 0; i < 70; i++) P.echar('agua', a.x + r() * 8 - 4, -8.8, r() * 8 - 4, a.vx * r() * 0.6 + r() * 8 - 4, 6 + r() * 20, r() * 10 - 5, 1 + r() * 2); }
  else { if (V > 22) { son.explosion(d); for (let i = 0; i < 34; i++) P.echar('fuego', a.x + r() * 6 - 3, a.y + r() * 2, r() * 4 - 2, a.vx * r() * 0.5 + r() * 14 - 7, 2 + r() * 13, r() * 14 - 7, 1.4 + r() * 2.6); for (let i = 0; i < 26; i++) P.echar('negro', a.x + r() * 6 - 3, a.y + 1, r() * 4 - 2, a.vx * r() * 0.35 + r() * 8 - 4, 4 + r() * 9, r() * 8 - 4, 1.3 + r() * 1.6); } else son.crujido(); for (let i = 0; i < 40; i++) P.echar(i % 2 ? 'tierra' : 'chispa', a.x, a.y, 0, a.vx * r() * 0.8 + r() * 14 - 7, 4 + r() * 14, r() * 16 - 8); }
  esc.camara.sacudon += V > 22 ? 9 : 4; navigator.vibrate?.([120, 40, 200]); finT = V > 22 ? 2.1 : 1.6; decir('', 0); voces.callar();
}

function reglas(dt) {
  tVuelo += dt; const m = a.mando; ctl.leer(dt); bit.paso(a, dt); mem.paso(a, dt, guardado); if (a.motorTrabado) mis?.trabado?.(J, ctl);
  if (vuelta) { if (!ctl.tocaPalanca) vuelta.libre = true; if (!vuelta.propio && ctl.tocaPalanca && vuelta.libre) { vuelta.terminar(); vuelta = null; ctl.poner(m.acelerador); decir('Mando tuyo', 1.5); } else if (vuelta.fin) { vuelta = null; ctl.poner(m.acelerador); } }
  if (!vuelta) { m.acelerador = ctl.gases; m.emergencia = ctl.emergencia; m.cabeceo = ctl.cabeceo; if (mis?.mandos) mis.mandos(J, m, dt); } if (a.enSuelo && m.acelerador > 0.12) a._estacionado = false; m.freno = ctl.frenando ? 1 : a.enSuelo && !a.enAgua && Math.abs(a.vx) < 0.6 && m.acelerador < 0.12 ? 1 : 0;
  if (guia && guia.e >= 8 && guia.e <= 11 && !vuelta && finT === null && !a.estrellado && !ocupado && sePaso(a, PISTAS[0])) otraVuelta();
  if (mis?.fallas?.length) pagar(J, mis.fallas, dt, fallas); reglasMision(dt); if (ocupado || pantalla !== 'vuelo') return;
  if (ap && !a.enSuelo && a.tiempoEnAire > 1.25 && tVuelo - ap.t > 4) { ap = null; rad.suave = 0; if (!callada()) voces.decir('torre', 'aire', { otra: 60 }); }
  // Detenido después de haber aterrizado
  const lento = a.enAgua ? 2.5 : 0.7;
  if (ap && a.enSuelo && Math.abs(a.vx) < lento && m.acelerador < 0.2) { quieto += dt; if (quieto > 0.9 && finT === null) detenido(); } else quieto = 0;
  if (!ap && a.roto.helice && a.enSuelo && Math.abs(a.vx) < 0.7 && finT === null) finT = 1.5;
  if (finT !== null) { finT -= dt; if (finT <= 0) terminar(); }
}
// Los golpes en la pista se pagan en el taller. Lo prestado de la historia no gasta el avión propio
const gastar = (n) => { if (mis?.modo === 'historia' || mis?.sinLibreta) return; const T = bit.x.taller; T[id] = Math.min(100, (T[id] || 0) + n); };
const puedeSalir = () => hay.motor && a.combustible > 0 && !a.apagado && !a.roto.motor && !a.roto.helice && !a.roto.tren;
const pistaEn = (x) => PISTAS.find((p) => x > p.x0 - 70 && x < p.x1 + 70);
function detenido() {
  if (!mis || !mis.pasos) { finT = 0.01; return; } const q = pasoDe(); quieto = 0; if (!q?.baja) { if (q?.pista && !q.paro) { q.paro = 1; } return; }
  const ok = q.baja(a.x, J); if (ok === true && (a.roto.tren || a.roto.helice) && ['escuela', 'encargo'].includes(mis.modo)) return void volverAtras('Llegaste, pero roto. Tocá más suave', false, true); if (ok === true) { J.ultimo = { ...ap }; J.r.nota = nota(ap, a); q.salir?.(J); if (J.e.p + 1 >= mis.pasos.length) finT = 0.01; else { ap = null; entrarPaso(J.e.p + 1); } } else if (!puedeSalir()) perder(typeof ok === 'string' ? ok : 'Desde ahí ya no se puede salir'); else decir(typeof ok === 'string' ? ok : 'Acá no es. Despegá y seguí la flecha', 4);
}
// Cumplida
function ganar(x = {}) {
  if (pantalla !== 'vuelo') return; finT = 1e9; pantalla = 'fin'; ctl.activo = false; pintarFlechas([]); const f = mis.fin ? mis.fin(J) : {}, r = { ...f, ...x }; if (!r.sigueRadio) voces.callar();
  const mudo = mis.sinLibreta, v = mudo ? (bit.v = null) : bit.cerrar(a, ap || J.ultimo || null, J.r.nota?.n ?? null), pre = mudo ? { datos: [] } : bit.premiar(mis, r, J); if (pre.sello || v?.s?.length) setTimeout(() => son.sello(), 350); else if (!mudo) son.hoja(); if (mis.alGanar?.(J, r, v)) return;
  cartel(r.titulo || 'Cumplido', r.texto || '', [...(r.datos || []), ...pre.datos], (() => { const o = [...(mis.alSalir ? [] : loQueSigue()), ...(r.botones || []), ...(rep.hay ? [['Ver repetición', verRepeticion]] : []), [r.otra || 'Otra vez', repetir]], s = [mis.alSalir ? 'Seguir' : 'Al hangar', salirAlHangar]; return mis.alSalir ? [s, ...o] : [...o, s]; })());
}
// Después de cumplir, el primer botón propone algo nuevo
function loQueSigue() {
  const L = { escuela: ESCUELA, carrera: CARRERAS, combate: COMBATES, bombardero: BOMBARDEOS }[mis.modo]; if (mis.modo === 'encargo') return [['Otro encargo', async () => { await hangar(); pan.mapa('enc'); }]]; if (!L) return [];
  const i = L.findIndex((e) => e.id === mis.id), n = [...L.slice(i + 1), ...L.slice(0, i)].find((e) => !e.basica && !bit.x.hechos[e.id]); if (i < 0 || !n) return []; return [[`Seguir: ${n.titulo}`, async () => { if (mis.modo === 'escuela') return volar({ ...n }); if (mis.modo === 'carrera') return volar(carrera(n, bit)); await hangar(); pan.preparar(n); }]];
}
// Volver a empezar la misión entera, cuando lo perdido no se puede deshacer
async function reintento(x) { if (finT !== null || ocupado || pantalla !== 'vuelo') return; finT = 1e9; ocupado = true; ctl.activo = false; const o = $('#atras'); o.firstElementChild.textContent = 'No. Así no.'; o.classList.add('puesto'); son.silenciar(true); await espera(med.manual ? 20 : 1700); o.classList.remove('puesto'); son.silenciar(false); ocupado = false; bit.caidas(); await volar(ultima); decir(x, 5); }
// Fallada: el mismo telón que un choque, y se vuelve al principio de este paso
function perder(consejo) { if (finT !== null || ocupado || a.estrellado) return; volverAtras(consejo, true); }
// Lo que falta estampar en la libreta, a un toque de distancia
const RETOS = {
  noche: { b: 'Aterrizar de noche', o: { hora: 'noche', salida: 'pista' }, d: 'Las luces de la pista te guían a la vuelta' }, rulo: { b: 'Hacer un rulo', o: { salida: 'aire' }, d: 'Motor a fondo y tirá hasta dar la vuelta entera' }, agua: { b: 'Aterrizar con lluvia', o: { tiempo: 'lluvia', salida: 'aire' }, d: 'Pista mojada: frená antes' },
  condor: { b: 'Ir a El Cóndor', o: { salida: 'aire' }, d: 'El Cóndor queda derecho, a 21 km' }, setec: { b: 'Pasar los 700 km/h', o: { salida: 'aire' }, d: 'Ganá altura y picá con motor a fondo' }, pluma: { b: 'Que ni se sienta', o: { salida: 'final' }, d: 'Tocá a menos de 1 m/s' }, planeo: { b: 'Aterrizar sin motor', o: { salida: 'aire' }, d: 'Motor al mínimo hasta la pista' }, techo: { b: 'Subir a 8.000 metros', o: { salida: 'aire' }, d: 'Subí suave: arriba el aire sostiene menos' },
};
const proximo = () => Object.keys(RETOS).map((id) => SELLOS.find((s) => s.id === id)).find((s) => s && !bit.sellos[s.id] && s.id !== ultReto) || null; let ultReto = '';
async function reto(id) { ultReto = id; Object.assign(op, { hora: op.hora === 'noche' ? 'tarde' : op.hora, tiempo: 'despejado', nafta: 1 }, RETOS[id].o); bit.guardar(); pap.todo(); await volar('libre'); decir(RETOS[id].d, 6); }
// Otra vuelta: el instructor la da por vos y te deja de nuevo frente a la pista
async function otraVuelta() {
  ocupado = true; ctl.activo = false; decir('Te pasaste. Damos otra vuelta', 3); telon.classList.add('puesto'); await espera(med.manual ? 20 : 700); if (pantalla !== 'vuelo') { ocupado = false; telon.classList.remove('puesto'); return; }
  const seg = a.combustible, s = Math.sign(a.vx) || 1, p = PISTAS[0], x = s < 0 ? p.x0 - 4400 : p.x1 + 4400; a.reiniciar({ x, y: 246, v: 56, gama: -0.052, tren: 1, flaps: 50, acelerador: 0.3, sentido: -s }); a.combustible = seg; Object.assign(a.mando, { acelerador: 0.3, cabeceo: 0, freno: 0, flaps: 2, tren: 1, emergencia: false }); ctl.poner(0.3); ctl.tactil = ctl.crudo = 0; a.eventos.length = 0; vuelta = null; ap = null; guia.e = 10; guia.t = 0; mem.limpiar(); bit.salto(); esc.camara.lado = 1; await esc.preparar(a); telon.classList.remove('puesto'); ctl.activo = true; ocupado = false; decir('Otra vuelta. Seguí la línea celeste', 4);
}
function terminar() {
  if (a.estrellado && mis?.unaVida) return ganar(); if (a.estrellado || (!ap && a.roto.helice)) return mis?.sinVuelta || modo === 'mision' && mis?.modo === 'combate' ? (finT = null, reintento(CONSEJOS[a.roto.ala ? 'alaRota' : a.causa] || 'Mirá las flechas: te dicen de dónde vienen')) : volverAtras(); if (mis?.pasos) return ganar();
  finT = 1e9; pantalla = 'fin'; ctl.activo = false; voces.callar(); const n = nota(ap, a), mejor = bit.mejor, f = bit.cerrar(a, ap, n.n), pre = bit.premiar(mis, {}, J); if (f.s.length) setTimeout(() => son.sello(), 350); else son.hoja(); const q = proximo(); if (guia) voces.decir('meca', 'bueno', { vence: 9 });
  cartel(n.titulo, f.nota > mejor && mejor ? 'Tu mejor nota hasta ahora.' : n.texto, [...n.datos, ...(f.s.length ? [['Sello nuevo', f.s.map((id) => SELLOS.find((x) => x.id === id).t).join(', ')]] : []), ...pre.datos, ['Aníbal', f.m]], [...(q ? [[RETOS[q.id].b, () => reto(q.id)]] : []), [modo === 'guia' ? 'Salir sin instructor' : 'Otra vez', () => { if (modo === 'guia') { op.salida = 'pista'; volar('libre'); } else repetir(); }], ...(rep.hay ? [['Ver repetición', verRepeticion]] : []), ['Al hangar', () => hangar()]]);
}
// Estrellarse no termina nada: el vuelo vuelve unos segundos atrás
async function volverAtras(consejo, alPaso = false, entero = false) {
  finT = 1e9; ocupado = true; ctl.activo = false; vuelta = null; const o = $('#atras'); o.firstElementChild.textContent = 'No. Así no.'; o.classList.add('puesto'); son.silenciar(true); voces.callar(); await espera(med.manual ? 20 : 1500); if (pantalla !== 'vuelo') { o.classList.remove('puesto'); ocupado = false; return; }
  const causa = a.roto.ala ? 'alaRota' : a.causa || 'helice'; esc.restos.forEach((q) => esc.s.remove(q.o)); esc.restos = []; esc.part.limpiar(); esc.estelas.forEach((e) => e.limpiar()); a.giro = null; a.z = 0; const s = alPaso ? mem.alPaso(a) : mem.volver(a, entero); if (!s) { o.classList.remove('puesto'); son.silenciar(false); ocupado = false; finT = null; return repetir(); } const x = s.extra; ap = x.ap && { ...x.ap }; tVuelo = x.t; if (guia && x.guia) [guia.e, guia.t] = x.guia; if (J && x.e) { const antes = J.e.p; J.e = JSON.parse(JSON.stringify(x.e)); if (antes !== J.e.p || alPaso) { J.meta = null; pasoDe()?.entrar?.(J, true); } mis.sinc?.(J); } bit.atras(x.v); puntoChoque = null; quieto = 0; resto = 0; ctl.poner(a.mando.acelerador, a.mando.emergencia); ctl.tactil = 0; ctl.crudo = 0; esc.camara.sacudon = 0; await esc.preparar(a);
  await espera(med.manual ? 0 : 500); finT = null; son.silenciar(false); o.classList.remove('puesto'); ctl.activo = true; ocupado = false; bit.caidas(); decir(consejo || CONSEJOS[causa] || CONSEJOS.otro, 4.5);
}

// ————— Lo que dicen por radio, según lo que hacés —————
const rad = { paso: -1, final: 0, reves: 0, suave: 0, eco: 0 };
function hablan(dt) {
  if (a.estrellado || callada() && !guia) return; const h = a.alturaRuedas, T = (id, o) => voces.decir('torre', id, o), base = Math.abs(a.x - 900) < 3200;
  if (guia) { if (guia.e !== rad.paso) { rad.paso = guia.e; const f = { 0: 'fondo', 2: 'guarda', 4: 'nivela', 8: 'minimo', 9: 'flaps', 11: 'frena' }[guia.e]; if (f) voces.decir('meca', f, { vence: 5, otra: 25, urge: true }); } if (guia.e === 1 && a.ias > 46 && a.enSuelo) voces.decir('meca', 'tira', { vence: 1, otra: 25, urge: true }); }
  if (rad.suave > 0 && a.enSuelo && (rad.suave -= dt) <= 0 && ap && !ap.rebotes) T('linda', { otra: 60 }); if (a.enSuelo) { rad.reves = 0; return; }
  if (!guia && a.mando.tren === 0 && h < 170 && a.ias < 88 && a.vy < -1 && a.mando.acelerador < 0.5 && objetivo(a) && Math.abs(a.x - (objetivo(a).x0 + objetivo(a).x1) / 2) < 5000) T('tren', { otra: 45, urge: true });
  if (Math.abs(a.x - 900) > 16000 && (a.x - 900) * a.vx > 0 && tVuelo > 45) T('lejos', { otra: 240 }); if (a.combustible < a.d.capacidadCombustible * 0.12) T('nafta', { otra: 200 }); if (base && h < 22 && a.va > 88 && a.mando.tren === 0) T('bajito', { otra: 60, urge: true });
  rad.reves = a.invertido && !vuelta ? rad.reves + dt : 0; if (rad.reves > 4) T('reves', { otra: 75 });
  if (a.mando.tren === 1 && a.tren > 0.9 && a.vy < -0.8 && h > 40 && h < 330 && base === false && Math.abs(a.x - 900) < 5600 && (900 - a.x) * a.vx > 0 && tVuelo > 6) T(esc.cielo.tiempo.mojado > 0.5 ? 'mojada' : 'final', { otra: 100 });
}

let alAnt = '', alarma = '';
function pintarAlertas() {
  const L = []; alarma = ''; const h = a.alturaRuedas, sup = Math.sign(a.vx);
  if (!a.estrellado && !a.enSuelo) {
    if (a._sep > 0.35) L.push(['Pérdida: bajá la nariz', 1]); else if (h > 3 && !vuelta && !a.d.rcs && a.ias < Vp() * (a.flaps > a.d.flapsMax * 0.7 ? 1.0 : 1.1)) L.push(['Muy lento', 1]);
    if (a.ias > a.d.vne * 0.97) { L.push(['Demasiado rápido', 1]); alarma = 'veloc'; } if (hay.tren && a.tren < 0.95 && !a.mando.tren && h < 200 && a.mando.acelerador < 0.25 && a.ias < Vp() * 2 && !superficie(a.x).agua) { L.push(['Falta el tren', 1]); alarma = 'tren'; }
    const pend = suelo(a.x + sup * Math.abs(a.vx) * 6), y6 = a.y + a.vy * 6; if (y6 < pend + 5 && a.vy < -4 && !(a.tren > 0.9 && h < 260 && a.vy > -9) && a.va > 40 && !mis?.rasante) L.push(['Tierra: subí', 1]);
    else if (a.va > 25 && !(a.tren > 0.9 && !a.d.trenFijo) && [1.5, 3, 4.5].some((s) => { const p = suelo(a.x + a.vx * s); return p > 0 && p - suelo(a.x) > 12 && a.y + a.vy * s < p + 5; })) L.push(['Loma adelante: subí', 1]);
  } if (a.hielo > 0.25) L.push(['Hielo en las alas', a.hielo > 0.5]); if (a.hieloCarb > 0.25) L.push(['Se engela el carburador']); if (a.dano.fuga) L.push(['Pierde nafta']); if (a.dano.motor > 0.3) L.push(['Motor dañado']); if (a.temperatura > 114) L.push(['Motor caliente: bajá la potencia']); if (hay.motor && a.combustible < a.d.capacidadCombustible * 0.1 && a.d.tipoMotor !== 'cohete') L.push(['Poca nafta']); if ((a.nz ?? 1) > 6) L.push(['Muchas G']);
  const k = JSON.stringify(L); if (k !== alAnt && !mis?.sinAlertas) { alAnt = k; alertas.replaceChildren(...L.slice(0, 3).map(([x, g]) => { const b = document.createElement('b'); b.textContent = x; if (g) b.className = 'grave'; return b; })); }
}
const fijo = { x: '', b: null, t: 0, e: -1 }; let sugAnt = null, trenAnt = '', fAnt = -1, vAnt = '';
function interfaz(dt) {
  ctl.pintar(); const q = pasoDe(), ob = J?.pista ? PISTAS.find((p) => p.id === J.pista) : q && !q.baja && ['combate', 'encargo', 'bombardero', 'carrera'].includes(mis.modo) ? null : objetivo(a, guia); $('#visor').hidden = !esc.visor; if (J) { ins.marcas = J.marcas; ins.meta = J.meta; pintarMira(J.r.C ? J.r.C.mira() : J.mira?.()); ins.sinVel = !!fallas.sinVel; pintarFlechas(J.meta && J.meta.x !== undefined ? [...J.flechas, { x: J.meta.x, y: J.meta.y ?? Math.max(-9, suelo(J.meta.x)) + 60, n: J.meta.n || '', c: 'meta' }] : J.flechas); for (const b of ctl.ac || []) if (b.sub) { const t = b.sub(); if (b._s !== t) { b._s = t; $('#ac-' + b.id + ' small').textContent = t; } } } ins.actualizar(a, dt, ob); pintarAlertas(); if (pantalla === 'vuelo') hablan(dt); let texto = '', bot = null; tAviso -= dt;
  if (guia && !a.estrellado) { const g = guia.paso(a, dt, !!vuelta); texto = g.texto; bot = g.boton || null; } else if (q && !a.estrellado && (texto = (typeof q.texto === 'function' ? q.texto(J) : q.texto) || '')) { bot = typeof q.boton === 'function' ? q.boton(J) : q.boton || null; } else if (!a.estrellado && a.asistido && a.mando.tren && !a.enSuelo && a.vy < -0.5 && !guia && !mis?.sinConsejo && (!q || q.baja)) { const o = ob, d = Math.abs((o.x0 + o.x1) / 2 - a.x); if (d < 5200 && tVuelo > 4 && (o.x0 + o.x1 - 2 * a.x) * a.vx > -1500 * Math.abs(a.vx)) texto = consejoFinal(a, o, textosPalanca().tirar); } else if (ap && a.enSuelo && Math.abs(a.vx) > 5) texto = a.mando.acelerador > 0.1 ? 'Motor al mínimo' : 'Mantené apretado el freno';
  if (tAviso > 0 && nTxt) texto = nTxt; else if (texto && fijo.x && texto !== fijo.x && fijo.t > 0 && fijo.e === (guia ? guia.e : -1)) { texto = fijo.x; bot = fijo.b; } // que dé tiempo a leer
  if (texto !== fijo.x) { fijo.x = texto; fijo.b = bot; fijo.t = 1.8; fijo.e = guia ? guia.e : -1; } fijo.t -= dt;
  if (aviso._t !== texto) { aviso._t = texto; aviso.textContent = texto; } if (bot !== sugAnt) { document.querySelectorAll('.sugerido').forEach((e) => e.classList.remove('sugerido')); if (bot) $(bot)?.classList.add('sugerido'); sugAnt = bot; } contexto(bot);
  const tr = a.roto.tren ? 'rota' : a.tren > 0.98 ? 'abajo' : a.tren < 0.02 ? '' : 'moviendo'; if (tr !== trenAnt) { trenAnt = tr; $('#b-tren .luz').className = 'luz ' + tr; } if (a.mando.flaps !== fAnt) { fAnt = a.mando.flaps; document.querySelectorAll('#b-flaps button').forEach((b, i) => b.classList.toggle('activo', i === fAnt)); }
  $('#b-vuelta').classList.toggle('activo', !!vuelta); $('#b-freno').classList.toggle('activo', ctl.frenando); $('#b-tonel').classList.toggle('activo', a.invertido);
  const vv = lim(1 - (a.vision ?? 1), 0, 1), kv = (a.desmayado ? 1 : vv).toFixed(2) + (a.rojo > 0.05 ? 'r' : ''); if (kv !== vAnt) { vAnt = kv; vision.style.opacity = parseFloat(kv); vision.classList.toggle('rojo', a.rojo > 0.05); }
}

// Panel completo: todos los mandos del avión, siempre en su lugar. Panel limpio: cada uno aparece cuando sirve
const pone = (id, si) => { const e = pone[id] ||= $(id); if (e.hidden === si) e.hidden = !si; };
function contexto(bot) {
  const s = a.enSuelo, v = Math.abs(a.vx), m = a.mando, vivo = !a.estrellado, alto = !s && a.altura > 140, todo = op.panel !== 'limpio', no = mis?.sinBotones || [];
  if (contexto.s !== s) { contexto.s = s; raiz.classList.toggle('en-tierra', s); } pone('#b-freno', vivo && hay.freno && !no.includes('freno') && (todo || s && (v > 1.5 && m.acelerador < 0.35 || ctl.frenando) || bot === '#b-freno')); pone('#b-tren', vivo && hay.tren && !no.includes('tren') && (todo || !s && (m.tren === 1 || a.ias < a.d.vTren * 1.1 && a.altura < 1500 && m.acelerador < 0.7) || bot === '#b-tren'));
  pone('#b-flaps', vivo && hay.flaps && !no.includes('flaps') && (todo || m.flaps > 0 && !(s && v > 25 && m.acelerador > 0.5) || !s && a.ias < a.d.vFlaps[0] && a.altura < 1500 && m.acelerador < 0.7 || s && v < 1 && !guia || !!bot?.startsWith('#b-flaps')));
  const g = alto && vivo; pone('#b-tonel', vivo && hay.tonel && !no.includes('tonel') && (todo || g && !vuelta && !guia)); pone('#b-vuelta', vivo && !no.includes('vuelta') && (todo || !!vuelta || g && puedeGirar(a).ok || bot === '#b-vuelta'));
  const d = guia && vivo && pantalla === 'vuelo' ? dedoDe(guia, a, ctl) : null, e = $('#dedo'); if (e.hidden === !!d) e.hidden = !d; if (d && e._d !== d) { e._d = d; const H = raiz.offsetHeight; e.style.cssText = `left:${d[0] === 'i' ? 17 : 83}%;top:${d[1] === '+' ? 66 : 48}%;--hasta:${(d[1] === '+' ? -1 : 1) * Math.round(H * 0.2)}px`; }
}

function humos(dt) {
  const P = esc.part, r = Math.random; if (a.d.id !== 'p51d' && !a.estrellado) return humosDe(dt); if (a.estrellado) { if (puntoChoque && !puntoChoque.agua) { puntoChoque.t += dt; estelaHumo -= dt; if (estelaHumo < 0) { estelaHumo = 0.07 + puntoChoque.t * 0.006; P.echar('negro', puntoChoque.x + r() * 3 - 1.5, puntoChoque.y + 0.6, r() * 2 - 1, viento.clima.viento * 0.4, 3 + r() * 3, 0, 1.2 + r()); if (puntoChoque.t < 25) P.echar('fuego', puntoChoque.x + r() * 3 - 1.5, puntoChoque.y + 0.4, r() * 2 - 1, 0, 1, 0, 1 + r()); } } return; }
  estelaHumo -= dt; const s = a.sentido, ct = Math.cos(a.theta), st = Math.sin(a.theta), en = (x, y) => [a.x + x * ct - y * s * st, a.y + x * st + y * s * ct];
  if (estelaHumo < 0 && a.kW > 5) { const arranque = tVuelo < 3 || a.temperatura > 116; estelaHumo = arranque ? 0.05 : 0.11; if (a.va < 60 || arranque) { const [x, y] = en(0.8, 0.45); for (const z of [0.7, -0.7]) P.echar('escape', x, y, z, a.vx * 0.55 - 4 * ct, a.vy * 0.5, z, arranque ? 1.3 : 0.8); } if (a.roto.motor || a.roto.ala) { const [x, y] = en(1, 0.4); P.echar('negro', x, y, 0, a.vx * 0.4, a.vy * 0.4, 0, 0.8); } }
  if (a.enSuelo) { const v = Math.abs(a.vx), sup = superficie(a.x).tipo, w = a.rueda.principal; if (sup !== 'asfalto' && v > 8 && r() < dt * v * 0.7) { const [x] = en(0.5, -1.6); P.echar('polvo', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.25, 0.6, r() - 0.5, 0.7); } if (sup === 'asfalto' && w.toca && Math.abs(w.desliza) > 2.5 && v > 6 && r() < dt * 30) { const [x] = en(0.4, -1.6); P.echar('goma', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.2, 0.5, 0, 0.5); } }
  esc.camara.vibra = a.enSuelo ? lim(Math.abs(a.vx) / 60, 0, 1) * (superficie(a.x).tipo === 'asfalto' ? 0.12 : 0.5) : lim((a._sep || 0) * 1.6, 0, 1.2) + (a.ias > a.d.vne * 0.95 ? 0.5 : 0);
}

function humosDe(dt) {
  const P = esc.part, r = Math.random, s = a.sentido, ct = Math.cos(a.theta), st = Math.sin(a.theta), en = (x, y) => [a.x + x * ct - y * s * st, a.y + x * st + y * s * ct]; estelaHumo -= dt;
  if (estelaHumo < 0 && !a.giro) { estelaHumo = a.d.tipoMotor === 'cohete' && a.potencia > 0.1 ? 0.02 : 0.11; if (a.d.tipoMotor === 'cohete' && a.potencia > 0.1 && a.y < 26000) { const [x, y] = en(-7, 0); for (let i = 0; i < 2; i++) P.echar('vapor', x, y, r() - 0.5, a.vx * 0.4 - 30 * ct, a.vy * 0.4 - 30 * st, 0, 2 + r() * 2); } else if (a.d.tipoMotor === 'helice' && a.kW > 5 && (a.va < 50 || tVuelo < 3)) for (const q of esc.nave.discos) { const [x, y] = en(q.o.position.x - 1.4, q.o.position.y - 0.3); P.echar('escape', x, y, q.o.position.z, a.vx * 0.55, a.vy * 0.5, 0, 0.8); } if (a.dano.motor > 0.2 || a.roto.motor) { const [x, y] = en(0, 0); P.echar('negro', x, y, 0, a.vx * 0.4, a.vy * 0.4, 0, 1); } }
  if (a.enAgua && Math.abs(a.vx) > 5 && r() < dt * 40) { const [x] = en(0, 0); for (const z of [1.4, -1.4]) P.echar('agua', x - 1, -8.8, z, a.vx * 0.5 + r() * 2, 1 + Math.abs(a.vx) * 0.12 * r(), z * (1 + r() * 2), 0.8 + r()); }
  else if (a.enSuelo && superficie(a.x).tipo !== 'asfalto' && Math.abs(a.vx) > 7 && r() < dt * Math.abs(a.vx) * 0.5) { const [x] = en(a.d.tren.principal.x, 0); P.echar(superficie(a.x).tipo === 'nieve' || superficie(a.x).tipo === 'sal' ? 'nieve' : 'polvo', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.25, 0.6, r() - 0.5, 0.7); }
  if (a.dano.fuga && r() < dt * 25) { const [x, y] = en(-2, 0); P.echar('vapor', x, y, 0, a.vx * 0.7, a.vy * 0.7, 0, 0.5); }
  esc.camara.vibra = a.enSuelo ? (a.enAgua ? lim(Math.abs(a.vx) / 30, 0, 1) * 0.3 : lim(Math.abs(a.vx) / 60, 0, 1) * (superficie(a.x).tipo === 'asfalto' ? 0.12 : 0.4)) : lim((a._sep || 0) * 1.6, 0, 1.2) + (a.d.tipoMotor === 'cohete' ? a.potencia * 0.5 * Math.exp(-a.y / 25000) : 0);
}
// Rótulos al borde de la pantalla para lo que queda afuera
const V3p = new (class { constructor() { this.L = []; } })();
function pintarFlechas(L) {
  const c = $('#flechas'); while (V3p.L.length < L.length) { const b = document.createElement('b'); c.append(b); V3p.L.push(b); } const YY = []; V3p.L.forEach((b, i) => { const f = L[i]; if (b.hidden === !!f) b.hidden = !f; if (!f) return; const [x, y, z] = esc.proyectar(f.x, f.y, f.z || 0), W = raiz.offsetWidth, H = raiz.offsetHeight, fuera = z || x < 30 || x > W - 30 || y < 60 || y > H - 40, der = z ? f.x > a.x === esc.camara.lado > 0 || f.x > a.x : x > W / 2, d = Math.hypot(f.x - a.x, f.y - a.y); const X = lim(z ? (f.x > a.x ? W : 0) : x, 142, W - 172); let Y = lim(z ? H / 2 : y - (fuera ? 0 : 26), 74, H - 122); if (fuera) { while (YY.some((q) => q[0] === X && Math.abs(q[1] - Y) < 28)) Y = Y > 104 ? Y - 29 : Y + 200; YY.push([X, Y]); } const t = (fuera && X < 150 ? '◀ ' : '') + (f.n ? f.n + ' ' : '') + (d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m') + (fuera && X > W - 180 ? ' ▶' : ''); if (b._t !== t) { b._t = t; b.textContent = t; } if (b._c !== f.c) { b._c = f.c; b.className = f.c || ''; } b.style.transform = `translate(${X.toFixed(0)}px,${Y.toFixed(0)}px)`; if (f.si === 'fuera') b.style.opacity = fuera ? 1 : 0; else b.style.opacity = 1; });
}

function pintarMira(m) { const e = $('#mira'), f = $('#adelanto'); if (e.hidden !== !m) e.hidden = !m; const p = m?.p; if (f.hidden !== !p) f.hidden = !p; if (m) { const [x, y] = esc.proyectar(m.x, m.y); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } if (p) { const [x, y, z] = esc.proyectar(p.x, p.y); f.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (z) f.hidden = true; } }

// ————— Repetición con cámaras de cine y modo foto —————
const rep = { L: [], t: 0, hay: false }, CR = ['x', 'y', 'theta', 'phi', 'z', 'vx', 'vy', 'rpm', 'potencia', 'tren', 'flaps', 'elevador', 'aleron', 'kW'];
function grabar(dt) { if (pantalla !== 'vuelo' || a.estrellado) return; rep.t -= dt; if (rep.t > 0) return; rep.t = 0.1; const o = [tVuelo]; for (const k of CR) o.push(a[k] || 0); o.push(a.giro ? { ...a.giro } : null); rep.L.push(o); if (rep.L.length > 6000) rep.L.splice(0, 1000); rep.hay = rep.L.length > 40; }
async function verRepeticion() {
  if (!rep.hay) return; const vista = esc.camara.vista; pantalla = 'cine'; limpio(true); $('#cartel').hidden = true; const L = rep.L, fin = L.at(-1)[0], ini = Math.max(L[0][0], fin - 75); const f = Object.create(a); Object.assign(f, { estrellado: false, giro: null, rueda: a.rueda, roto: a.roto, mando: { ...a.mando } }); cine = { t: ini, fin, ini, L, i: 0, f, cam: -1, tc: 0, vista }; $('#b-cine').hidden = false; son.silenciar(false);
}
let cine = null;
function finCine() { if (!cine) return; esc.camara.vista = cine.vista; esc.camara.fijo = null; cine = null; $('#b-cine').hidden = true; limpio(false); pantalla = 'fin'; tab.hidden = true; $('#cartel').hidden = false; }
function pasoCine(dt) {
  const c = cine, L = c.L; c.t += dt; c.tc -= dt; if (c.t > c.fin) return finCine(); while (c.i < L.length - 2 && L[c.i + 1][0] < c.t) c.i++; const p = L[c.i], q = L[c.i + 1], k = lim((c.t - p[0]) / Math.max(1e-3, q[0] - p[0]), 0, 1), f = c.f; if (q[0] - p[0] > 2 || q[0] < p[0]) { c.t = q[0]; } CR.forEach((n, i) => { f[n] = p[i + 1] + (q[i + 1] - p[i + 1]) * (Math.abs(q[i + 1] - p[i + 1]) > 5 && (n === 'theta' || n === 'phi') ? 0 : k); }); f.giro = q.at(-1); f.actualizarAire(); f.estrellado = false; f.enSuelo = f.alturaRuedas < 0.4;
  if (c.tc <= 0) { c.cam = (c.cam + 1) % 4; c.tc = [7, 6, 8, 6][c.cam]; const v = Math.hypot(f.vx, f.vy); if (c.cam === 0) esc.camara.fijo = { p: [f.x + f.vx * 3.4, Math.max(-9, suelo(f.x + f.vx * 3.4)) + 2.2, 26], sigue: 1, fov: 24 }; else if (c.cam === 1) esc.camara.fijo = { rel: [-16 * Math.sign(f.vx || 1), 4, 9], fov: 38 }; else if (c.cam === 2) esc.camara.fijo = { p: [f.x + f.vx * 4, f.y + 18, 95], sigue: 1, fov: 14 }; else esc.camara.fijo = { rel: [14 * Math.sign(f.vx || 1), 1.5, 13], fov: 32 }; if (!v) esc.camara.fijo = { rel: [15, 3, 14], fov: 32 }; }
  esc.dibujar(f, dt, viento.clima.viento, t); son.camDist = 30; son.actualizar(f, dt, '');
}
const limpio = (si) => { raiz.classList.toggle('sinPanel', si); };
let foto = null;
function modoFoto() { pantalla = 'foto'; $('#cartel').hidden = true; tab.hidden = false; limpio(true); foto = { yaw: 0.35, el: 0.12, d: 24, f: null }; $('#foto').hidden = false; pintarFoto(); }
function pintarFoto() { const Q = foto; if (!Q) return; const ce = Math.cos(Q.el); esc.camara.fijo = { rel: [Math.sin(Q.yaw) * ce * Q.d, Math.sin(Q.el) * Q.d, Math.cos(Q.yaw) * ce * Q.d], fov: 30 }; esc.dibujar(a, 0.0001, viento.clima.viento, t); }
function salirFoto() { foto = null; esc.camara.fijo = null; $('#foto').hidden = true; limpio(false); pantalla = 'vuelo'; pausa(); }
async function sacarFoto() { pintarFoto(); son.obturador?.(); const b = await new Promise((ok) => $('#mundo').toBlob(ok, 'image/jpeg', 0.92)); if (!b) return; bit.foto(await achicar(b)); mis?.alFoto?.(J); try { const f = new File([b], 'karman.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files: [f] }); } catch { /* sin compartir */ } $('#foto p').textContent = 'Pegada en la libreta'; }
async function achicar(b) { const i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = 360; c.height = Math.round(360 * i.height / i.width); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7); }

// ————— Bucle: la física va a 240 pasos por segundo, el dibujo a lo que dé el teléfono —————
const med = { n: 0, t: 0, js: 0, fps: 60, ms: 0, malos: 0, tope: 1, piso: 0.45, sube: 0, saltar: false, hz: [] }; let ult = 0;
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
  if (pantalla !== 'vuelo' || ocupado || finT !== null || guia || vuelta || a.giro || a.estrellado || a.enSuelo || a.enAgua || !mis || !(modo === 'libre' || mis.modo === 'encargo') || a.d.tipoMotor === 'cohete') return false;
  if (a.tiempoEnAire < 4 || a.alturaRuedas < 80 || Math.abs(a.gama) > 0.35 || a._sep > 0.2 || alarma || J?.r?.C || a.vision < 0.95 || ctl.tocaPalanca && Math.abs(ctl.cabeceo) > 0.6) return false;
  for (const s of [4, 8, 14]) if (a.y + a.vy * s < Math.max(-9, suelo(a.x + a.vx * s)) + 45) return false;
  const q = pasoDe(); if (q?.viaje) return q.viaje(J); if (J?.pista) { const p = PISTAS.find((o) => o.id === J.pista); return Math.abs((p.x0 + p.x1) / 2 - a.x) > 5600; } if (J?.meta?.x !== undefined) return Math.abs(J.meta.x - a.x) > 2700; return modo === 'libre';
}
function apurar(si) { apuro = si; const b = $('#b-apuro'); b.classList.toggle('activo', si); b.setAttribute('aria-pressed', si); }
function simular(dt, ver = true) {
  const si = sePuedeApurar(); if (apuro && !si) { apurar(false); if (pantalla === 'vuelo' && !ocupado) decir('Mando tuyo', 1.5); } pone('#b-apuro', si); if (si && !apuro && (op.vioApuro || 0) < 3 && a.tiempoEnAire > 9 && tVuelo - (simular.aviso ?? -99) > 60 && mis?.pasos) { simular.aviso = tVuelo; op.vioApuro = (op.vioApuro || 0) + 1; bit.guardar(); decir('El botón ×4 apura el viaje', 3.5); }
  if (apuro) for (let i = 1; i < VECES && apuro; i++) { avanzar(dt, false); if (!sePuedeApurar()) apurar(false); } avanzar(dt, ver);
}
function avanzar(dt, ver = true) {
  t += dt; if (pantalla === 'hangar') { pintura(dt); if (ver) han.dibujar(dt, viento.clima.viento, t, a); son.soplo = Math.abs(viento.clima.viento) / 11; son.actualizar(a, dt, ''); radio.actualizar(dt, pap.dial, han.foco === 'radio' ? 1 : 0, op.musica !== 0 || han.foco === 'radio'); if (han.foco === 'radio') rotuloRadio(); return; }
  if (pantalla === 'escena') { dia.escena?.paso?.(dt, t); voces.actualizar(dt); if (dia.escena?.sonido) dia.escena.sonido(dt); else son.actualizar(a, dt, ''); return; } if (pantalla === 'cine') { pasoCine(dt); return; } if (pantalla === 'foto') return;
  if (pantalla === 'vuelo' && !ocupado) reglas(dt); if (pantalla !== 'vuelo' && pantalla !== 'fin') return; if (pantalla === 'fin' && !a.estrellado) a.mando.freno = 1; if (pantalla === 'pausa') return;
  resto += dt; while (resto >= PASO) { resto -= PASO; if (vuelta && !vuelta.fin) vuelta.paso(PASO); if (!vuelta?.propio || vuelta.fin) a.paso(PASO); mis?.fisica?.(J, PASO); } if (a.estrellado === false) grabar(dt); if (a.z && !a.giro) a.z *= Math.exp(-dt * 0.7); eventos(); if (a.estrellado && puntoChoque) { a.vx *= 0.97; a.vy = 0; }
  esc.camara.corre = pantalla === 'fin' && !a.estrellado ? 3 : undefined;
  humos(dt); const x = a.x, y = a.y, q = a.theta; if (!a.estrellado) { a.x += a.vx * resto; a.y += a.vy * resto; a.theta += a.omega * resto; } if (ver) esc.dibujar(a, dt, viento.clima.viento, t); else esc.cosas.actualizar(dt, t, a, esc.camara.c, viento.clima.viento); a.x = x; a.y = y; a.theta = q;
  interfaz(dt); voces.actualizar(dt); son.camDist = esc.camara.d; son.actualizar(a, dt, pantalla === 'vuelo' ? alarma : '');
}
function mandosFoto() {
  $('#b-cine').onclick = finCine; $('#f-saca').onclick = sacarFoto; $('#f-sale').onclick = salirFoto; const l = $('#mundo'), P = new Map(); let d0 = 0;
  l.addEventListener('pointerdown', (e) => { if (!foto) return; P.set(e.pointerId, ctl.local(e)); }); for (const q of ['pointerup', 'pointercancel']) l.addEventListener(q, (e) => { P.delete(e.pointerId); d0 = 0; });
  l.addEventListener('pointermove', (e) => { if (!foto || !P.has(e.pointerId)) return; const p = ctl.local(e), q = P.get(e.pointerId); P.set(e.pointerId, p); if (P.size > 1) { const [x, y] = [...P.values()], d = Math.hypot(x.x - y.x, x.y - y.y); if (d0) foto.d = lim(foto.d * d0 / d, 7, 220); d0 = d; } else { foto.yaw -= (p.x - q.x) * 0.006; foto.el = lim(foto.el + (p.y - q.y) * 0.005, -0.5, 1.3); } pintarFoto(); }); l.addEventListener('wheel', (e) => { if (foto) { foto.d = lim(foto.d * (1 + e.deltaY * 0.001), 7, 220); pintarFoto(); } });
}
radio.mundo = () => (op ? { hora: op.hora, tiempo: op.tiempo } : null); radio.alOir = (e) => { if (bit.x.dial.includes(e.id)) return; bit.x.dial.push(e.id); bit.guardar(); son.sello(); };
let rAnt = ''; const DONDE = { torre: 'Torre de Kármán', musica: 'Buenos Aires', milonga: 'Montevideo', rio: 'Río de Janeiro', roma: 'Roma', morse: 'Alguien, en morse', moscu: 'Moscú' };
function rotuloRadio() { const x = (radio.rara && (bit.x.dial.includes(radio.rara.id) ? radio.rara.n : 'Hay algo acá. No la muevas')) || DONDE[radio.cual] || 'Arrastrá la aguja'; if (x !== rAnt || $('#rotulo').textContent !== x) { rAnt = x; $('#rotulo').textContent = x; } }

async function iniciar() {
  try {
    ctl = new Controles(raiz, accion); medidas(); son.apagado = !op.sonido; son.musicaSi = !!op.musica; ctl.invertida = op.palanca === 'directa'; son.alArrancar = () => voces.cargar(); let n = 0; const av = () => barra(0.5 + ++n * 0.05);
    pap = new Papeles(bit, { suelo, volar, cambio, hoja: () => son.hoja() }); const [tex, dat] = await Promise.all([cargarTexturas((v) => barra(v * 0.5)), cargarHangar(av), pap.cargar(), document.fonts?.load?.('700 20px B612').catch(() => {})]); $('#carga-texto').textContent = 'Corriendo el portón'; await espera(30);
    try { esc = new Escena($('#mundo'), tex, calidad); han = new Hangar(esc, dat, pap); } catch (e) { console.error(e); return fallo('Este navegador no puede mostrar gráficos 3D. Probá con Chrome o Safari actualizado.'); }
    cielo(op.hora, op.tiempo); esc.pintar((pap.pinturas[op.pintura] || pap.pinturas[0]).c); viento = new Viento(CLIMAS[op.clima]); entorno.viento = viento; a = new Avion(FLOTA.p51d, entorno); ins = new Instrumentos(a.d); id = 'p51d'; hoja = new Hoja(son); dia = new Dialogo({ ctl: () => ctl, a: () => a, viento: () => viento, han: () => han, pap: () => pap, radio, listo: () => entrando, salirHangar: () => { if (han.adentro) han.salir(); mis = J = null; guia = vuelta = null; finT = null; esc.camara.fijo = null; raiz.classList.remove('sinPanel'); }, pantalla: () => pantalla, decirVuelo: decir, ir, cartel, med, son, voces, bit, raiz, esc: () => esc, pantallaA, telon, manual: () => med.manual, volar, hangar, hoja, op, cielo, montar, J: () => J }); pan = new Paneles({ bit, op, hoja, son, voces, radio, volar, hangar, cambio, ir, pintar, arte: () => esc.arte(op.dibujo || 0, op.parche || 0), pap, dia, esc: () => esc, med, cielo, pantalla: () => pantalla, pausado: () => { if (pantalla === 'pausa') $('#cartel').hidden = false; } }); $('#b-opciones').onclick = () => { son.arrancar(); pan.opciones(); }; mandosFoto(); a.reiniciar({ x: EN_MUNDO.x }); medidas(); imagen(); await esc.preparar(a, (v) => barra(0.7 + v * 0.3)); esc.arte(op.dibujo || 0, op.parche || 0);
    $('#mundo').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallo('El teléfono cortó los gráficos. Recargá la página para seguir.'); pantalla = 'carga'; });
    addEventListener('resize', medidas); addEventListener('orientationchange', () => setTimeout(medidas, 300)); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pantalla === 'vuelo') pausa(); son.silenciar(true); bit.guardar(); } else if (pantalla !== 'pausa') { son.silenciar(false); son.c?.resume?.(); } });
    $('#b-apuro').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); son.clic(); apurar(!apuro && sePuedeApurar()); }); mandosHangar(); aspecto(); window.karman = { apurar, sePuedeApurar, get apuro() { return apuro; }, get mis() { return mis; }, get J() { return J; }, get pan() { return pan; }, get hoja() { return hoja; }, get dia() { return dia; }, get ap() { return ap; }, get id() { return id; }, get finT() { return finT; }, rep, verRepeticion, modoFoto, sacarFoto, salirFoto,  get a() { return a; }, get esc() { return esc; }, get han() { return han; }, get pap() { return pap; }, ctl, son, voces, radio, med, bit, mem, op, volar, hangar, ir, pintar, cambio, simular, accion, get pantalla() { return pantalla; }, get guia() { return guia; }, get vuelta() { return vuelta; }, get ocupado() { return ocupado; } }; requestAnimationFrame(cuadro); const H = pan.historia = new Historia({ ...dia.k, dia }); if (!bit.n && !H.est.p && !location.hash.includes('hangar')) H.seguir(); else await hangar();
  } catch (e) { console.error(e); fallo('Algo falló al cargar. Recargá la página para probar de nuevo.'); }
}
iniciar();

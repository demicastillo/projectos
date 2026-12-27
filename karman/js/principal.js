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
import { MediaVuelta, puedeGirar } from './fisica/maniobras.js';
import { P51D } from './fisica/p51d.js';
import { Viento, CLIMAS } from './fisica/viento.js';
import { HORAS, TIEMPOS } from './mundo/cielo.js';
import { PISTAS, pisoFisico, suelo, superficie } from './mundo/relieve.js';
import { VISTAS } from './camara.js';

const $ = (s) => document.querySelector(s), raiz = $('#juego'), tab = $('#tablero'), aviso = $('#aviso'), alertas = $('#alertas'), vision = $('#vision'), telon = $('#telon');
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), espera = (ms) => new Promise((r) => setTimeout(r, ms));
const fallo = (t) => { raiz.dataset.pantalla = 'carga'; $('#carga-texto').textContent = t; };

const bit = new Bitacora(), op = bit.op, mem = new Memoria(); { const D = { salida: 'pista', manejo: 'asistido', clima: 'brisa', hora: 'tarde', tiempo: 'despejado', nafta: 1, palanca: 'avion', imagen: 'auto', sonido: 1, musica: 1, pintura: 0 }; for (const k in D) op[k] ??= D[k]; if (!HORAS[op.hora]) op.hora = 'tarde'; if (!CLIMAS[op.clima]) op.clima = 'brisa'; if (!TIEMPOS[op.tiempo]) op.tiempo = 'despejado'; if (!['pista', 'aire', 'final', 'condor'].includes(op.salida)) op.salida = 'pista'; }
const calidad = { suavizado: true, sombras: true, arboles: 1, nubes: 46, particulas: 500 };
let esc, han, pap, a, ctl, ins, viento, guia = null, vuelta = null, pantalla = 'carga', modo = 'libre', t = 0, resto = 0, ap = null, quieto = 0, finT = null, nTxt = '', tAviso = 0, estelaHumo = 0, puntoChoque = null, tVuelo = 0, ocupado = false;
const son = new Sonido(), voces = new Voces(son), radio = new Radio(son, voces);
voces.alHablar = (x, g) => { const v = $('#voz'); v.hidden = !x; v.textContent = x; v.className = g || ''; };

function medidas() {
  const w = innerWidth, h = innerHeight, g = h > w, W = g ? h : w, H = g ? w : h; raiz.style.width = W + 'px'; raiz.style.height = H + 'px'; raiz.style.transform = g ? 'rotate(90deg) translateY(-100%)' : 'none';
  raiz.classList.toggle('bajo', H < 370); raiz.classList.toggle('angosto', W < 760); if (ctl) ctl.girado = g; esc?.tamano(W, H, Math.min(3, devicePixelRatio || 1)); han?.tamano(W, H); ins?.medir(); if (pantalla === 'hangar') tarjetas();
}
// Nitidez: la nativa del teléfono si la aguanta. "Sola" arranca donde ya andaba fluido y sube de a poco
function imagen() { const d = Math.min(3, devicePixelRatio || 1); med.piso = op.imagen === 'nitida' ? 0.72 : 0.45; med.tope = op.imagen === 'fluida' ? Math.min(1, 1.4 / d) : 1; esc.ponerEscala(op.imagen === 'nitida' ? 1 : op.imagen === 'fluida' ? med.tope : lim(op.escala || 2 / d, 0.5, 1)); }
function textosPalanca() { const inv = op.palanca === 'directa'; return { tirar: inv ? 'Llevá el pulgar derecho hacia arriba' : 'Tirá del pulgar derecho hacia abajo', empujar: inv ? 'Llevá el pulgar derecho hacia abajo' : 'Empujá el pulgar derecho hacia arriba', tirarCorto: inv ? 'Empujá' : 'Tirá' }; }
function decir(x, seg = 3) { nTxt = x; tAviso = seg; }
function pantallaA(p) { pantalla = p; raiz.dataset.pantalla = p; tab.hidden = !(p === 'vuelo' || p === 'fin'); $('#cartel').hidden = true; $('#hangar').hidden = p !== 'hangar'; ctl.activo = p === 'vuelo'; son.adentro = p === 'hangar'; if (!tab.hidden) ins.medir(); }
function barra(v) { $('#carga .barra i').style.transform = `scaleX(${v})`; }

// El primer vuelo es siempre de tarde y despejado; los demás, con lo que diga la pizarra
let cieloDe = '';
function cielo(h, q) { const k = h + q; if (k === cieloDe) return; cieloDe = k; esc.ponerHora(HORAS[h], TIEMPOS[q]); }

// ————— Salir a volar —————
async function volar(m) {
  if (ocupado) return; ocupado = true; modo = m; son.arrancar(); telon.classList.add('puesto'); if (matchMedia('(pointer:coarse)').matches) { try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* algunos teléfonos no dejan */ } }
  await espera(300); if (han.adentro) han.salir(); radio.apagar(); const hora = m === 'guia' ? 'tarde' : op.hora, tiempo = m === 'guia' ? 'despejado' : op.tiempo; cielo(hora, tiempo); const s = m === 'guia' ? 'pista' : op.salida, clima = m === 'guia' && op.clima === 'ventoso' ? 'brisa' : op.clima; viento = new Viento(CLIMAS[clima]); a.e.viento = viento; a.asistido = op.manejo === 'asistido' || m === 'guia'; ctl.invertida = op.palanca === 'directa';
  esc.limpiar(); vuelta = null; ap = null; quieto = 0; finT = null; puntoChoque = null; tVuelo = 0; guia = m === 'guia' ? new Guia(textosPalanca()) : null; const nafta = m === 'guia' ? 1 : op.nafta;
  if (s === 'pista' || s === 'condor') { a.reiniciar({ x: s === 'pista' ? 60 : 24060, combustible: nafta }); Object.assign(a.mando, { acelerador: 0, cabeceo: 0, freno: 1, flaps: 0, tren: 1 }); ctl.poner(0); }
  else if (s === 'aire') { a.reiniciar({ x: 3000, y: 900, v: 115, tren: 0, acelerador: 0.6, combustible: nafta }); Object.assign(a.mando, { acelerador: 0.6, cabeceo: 0, freno: 0, flaps: 0, tren: 0 }); ctl.poner(0.6); }
  else { a.reiniciar({ x: -4400, y: 246, v: 56, gama: -0.052, tren: 1, flaps: 50, acelerador: 0.3, combustible: Math.min(0.5, nafta) }); Object.assign(a.mando, { acelerador: 0.3, cabeceo: 0, freno: 0, flaps: 2, tren: 1 }); ctl.poner(0.3); }
  a.mando.emergencia = false; a.eventos.length = 0; esc.camara.lado = 1; await esc.preparar(a); pantallaA('vuelo'); mem.limpiar(); bit.empezar(a, { salida: s, cae: esc.cielo.tiempo.cae, noche: !!esc.cielo.hora.noche, clima, tiempo, hora });
  voces.vuelo(); Object.assign(rad, { paso: -1, final: 0, reves: 0 }); if (!guia && s === 'pista') voces.decir('torre', esc.cielo.tiempo.mojado > 0.5 ? 'mojada' : bit.n % 2 ? 'libre' : 'despegar', { vence: 8 });
  decir(s === 'final' ? 'Seguí la línea celeste hasta la pista' : s === 'aire' ? 'El avión es tuyo' : m === 'guia' ? '' : 'Pulgar izquierdo arriba: motor a fondo', 4); resto = 0; telon.classList.remove('puesto'); ocupado = false;
}

// ————— Hangar —————
const SITIOS = [['avion', 'Volar', [0.75, 0.95, 0.1], -2], ['libreta', 'Libreta', [-0.32, 0.86, 9.72], -1.5], ['mapa', 'Mapa', [-3.55, 2.22, 5], 1.5], ['banco', 'Taller', [4.0, 1.02, 5.0], 1], ['radio', 'Radio', [0.83, 1.06, 9.6], 1.5]];
const ROTULO = { libreta: '', mapa: '', avion: '', radio: '', banco: 'Elegí un tarro' };
async function hangar(foco = 'general') {
  telon.classList.add('puesto'); await espera(300); esc.limpiar(); voces.callar(); a.reiniciar({ x: EN_MUNDO.x }); a.mando.freno = 1; a.mando.acelerador = 0; a.eventos.length = 0; ctl.poner(0); guia = vuelta = null; finT = null; puntoChoque = null; pap.todo(); han.entrar(a);
  cielo(op.hora, op.tiempo); han.iluminar(); han.foco = foco; han.desde = null; han.pose = han.copia(han.P[foco]); pantallaA('hangar'); await esc.preparar(a); ir(foco, true); telon.classList.remove('puesto');
}
function ir(k, ya = false) {
  if (k === 'avion' && !ya && !bit.sellos.solo) { son.clic(); return volar('guia'); } // sin un aterrizaje hecho, la pizarra es un trámite
  if (!ya) { if (!han.quieta && han.foco === k) return; han.ir(k); son.clic(); } raiz.dataset.foco = k; $('#b-volver').hidden = k === 'general'; $('#rotulo').textContent = ROTULO[k] || ''; if (k === 'libreta') { pap.pagina = 0; pap.libreta(); } if (k === 'avion') pap.pizarra(); toques(); if (k === 'general') tarjetas();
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
  if (k === 'sonido') { son.apagado = !op.sonido; son.silenciar(false); } if (k === 'musica') son.musicaSi = !!op.musica; if (k === 'imagen') { delete op.escala; imagen(); } if (k === 'palanca') ctl.invertida = op.palanca === 'directa'; toques();
}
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

function cartel(titulo, texto, hojas, botones) {
  $('#c-titulo').textContent = titulo; $('#c-texto').textContent = texto; $('#hojas').replaceChildren(...hojas);
  $('#c-botones').replaceChildren(...botones.map(([nombre, f], i) => { const b = document.createElement('button'); b.textContent = nombre; if (!i) b.className = 'principal'; b.onclick = () => { son.clic(); f(); }; return b; })); $('#cartel').hidden = false; tab.hidden = true;
}
const repetir = () => volar(modo);
function pausa() { if (pantalla === 'vuelo' && !ocupado) { pantalla = 'pausa'; ctl.activo = false; voces.callar(); son.silenciar(true); cartel('Pausa', '', [], [['Seguir', seguir], ['Empezar de nuevo', () => { son.silenciar(false); repetir(); }], [op.palanca === 'directa' ? 'Palanca: arriba sube' : 'Palanca: abajo sube', () => { op.palanca = op.palanca === 'directa' ? 'avion' : 'directa'; ctl.invertida = op.palanca === 'directa'; if (guia) guia.txt = textosPalanca(); bit.guardar(); pap.teclas(); pantalla = 'vuelo'; pausa(); }], ['Al hangar', () => { son.silenciar(false); hangar(); }]]); } else if (pantalla === 'pausa') seguir(); }
function seguir() { son.silenciar(false); son.c?.resume?.(); $('#cartel').hidden = true; tab.hidden = false; pantalla = 'vuelo'; ctl.activo = true; }

function accion(que, v) {
  if (que === 'pausa') return pantalla === 'vuelo' || pantalla === 'pausa' ? pausa() : undefined; if (que === 'medidor') { $('#medidor').hidden = !$('#medidor').hidden; return; } if (pantalla !== 'vuelo' || a.estrellado) return; const m = a.mando; son.clic();
  if (que === 'camara') { esc.camara.vista = (esc.camara.vista + 1) % VISTAS.length; if (guia) guia.miro = true; decir('Cámara: ' + VISTAS[esc.camara.vista].nombre.toLowerCase(), 1.5); }
  else if (que === 'tren') { if (a.enSuelo && m.tren) return decir('El tren se guarda recién en el aire'); if (a.roto.tren) return decir('El tren está roto'); if (!m.tren && a.ias > a.d.vTren * 1.5) return decir('Muy rápido para bajar el tren: bajá de 410 km/h'); m.tren = m.tren ? 0 : 1; }
  else if (que === 'flaps') { const f = v === 'mas' ? Math.min(2, m.flaps + 1) : v === 'menos' ? Math.max(0, m.flaps - 1) : v; const tope = f === 2 ? a.d.vFlaps[1] * 1.15 : a.d.vFlaps[0]; if (f > m.flaps && a.ias > tope && a.asistido) return decir(f === 2 ? 'Muy rápido para 50: bajá de 305 km/h' : 'Muy rápido para sacar flaps'); m.flaps = f; }
  else if (que === 'tonel') { if (vuelta) return; if (a.enSuelo || a.altura < 45) return decir('Para girar panza arriba necesitás más altura'); a.medioTonel(); }
  else if (que === 'vuelta') { if (vuelta) { vuelta.terminar(); vuelta = null; ctl.poner(a.mando.acelerador); return decir('Mando tuyo'); } const p = puedeGirar(a); if (!p.ok) return decir(p.porque === 'altura' ? 'Primero ganá altura' : 'Necesitás 375 km/h, o 1.150 metros de altura'); vuelta = new MediaVuelta(a, p.modo); decir(p.modo === 'arriba' ? 'Media vuelta por arriba' : 'Media vuelta hacia abajo', 3); }
}

function eventos() {
  const P = esc.part, C = esc.camara, r = Math.random;
  for (const e of a.eventos) {
    const y = suelo(a.x) + 0.1, sup = superficie(a.x).tipo;
    if (e.tipo === 'toque') { const f = Math.abs(e.vs); if (!ap || tVuelo - ap.t > 12) ap = { vs: e.vs, v: e.v, x: e.x, rebotes: 0, sentido: a.sentido, t: tVuelo }; else { ap.rebotes++; ap.vs = Math.min(ap.vs, e.vs); } son.toque(e.vs, e.v); C.sacudon += lim(f * 0.9, 0.3, 4); navigator.vibrate?.(lim(f * 25, 15, 90)); for (let i = 0; i < 9; i++) P.echar(sup === 'asfalto' ? 'goma' : 'polvo', a.x + 0.4 * a.sentido - r(), y, (i % 2 ? 1 : -1) * 1.8 + r() * 0.3, a.vx * (0.12 + r() * 0.2), 0.3 + r() * 1.2, r() - 0.5, 0.7 + lim(f / 3, 0, 1)); if (tVuelo > 5) { if (f > 2.6) voces.decir('torre', 'fuerte', { otra: 40, urge: true }); else if (f < 1.1 && a.asistido !== null) rad.suave = 1.6; } }
    else if (e.tipo === 'despegue') { if (!guia) decir('En el aire', 1.6); if (ap && tVuelo - ap.t > 4) { ap = null; rad.suave = 0; voces.decir('torre', 'aire', { otra: 60 }); } }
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
  esc.camara.sacudon += V > 22 ? 9 : 4; navigator.vibrate?.([120, 40, 200]); finT = V > 22 ? 2.1 : 1.6; decir('', 0); voces.callar();
}

function reglas(dt) {
  tVuelo += dt; const m = a.mando; ctl.leer(dt); bit.paso(a, dt); mem.paso(a, dt, () => ({ guia: guia && [guia.e, guia.t], ap: ap && { ...ap }, t: tVuelo, v: bit.v?.t || 0 }));
  if (vuelta) { if (!ctl.tocaPalanca) vuelta.libre = true; if (ctl.tocaPalanca && vuelta.libre) { vuelta.terminar(); vuelta = null; ctl.poner(m.acelerador); decir('Mando tuyo', 1.5); } else if (vuelta.fin) { vuelta = null; ctl.poner(m.acelerador); } }
  if (!vuelta) { m.acelerador = ctl.gases; m.emergencia = ctl.emergencia; m.cabeceo = ctl.cabeceo; } if (a.enSuelo && m.acelerador > 0.12) a._estacionado = false; m.freno = ctl.frenando ? 1 : a.enSuelo && Math.abs(a.vx) < 0.6 && m.acelerador < 0.12 ? 1 : 0;
  if (guia && guia.e >= 8 && guia.e <= 11 && !vuelta && finT === null && !a.estrellado && !ocupado && sePaso(a, PISTAS[0])) otraVuelta();
  // Fin del vuelo: detenido después de haber aterrizado
  if (ap && a.enSuelo && Math.abs(a.vx) < 0.7) { quieto += dt; if (quieto > 1.1 && finT === null) { finT = 0.01; } } else quieto = 0;
  if (!ap && a.roto.helice && a.enSuelo && Math.abs(a.vx) < 0.7 && finT === null) finT = 1.5;
  if (finT !== null) { finT -= dt; if (finT <= 0) terminar(); }
}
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
  if (a.estrellado || (!ap && a.roto.helice)) return volverAtras();
  finT = 1e9; pantalla = 'fin'; ctl.activo = false; voces.callar(); const n = nota(ap, a), mejor = bit.mejor, f = bit.cerrar(a, ap, n.n); pap.pagina = 1; pap.libreta(); if (f.s.length) setTimeout(() => son.sello(), 350); else son.hoja(); const q = proximo(); if (guia) voces.decir('meca', 'bueno', { vence: 9 });
  cartel(n.titulo, f.nota > mejor && mejor ? 'Tu mejor nota hasta ahora.' : n.texto, [pap.hojas.pagI.l, pap.hojas.pagD.l], [...(q ? [[RETOS[q.id].b, () => reto(q.id)]] : []), [modo === 'guia' ? 'Salir sin instructor' : 'Otra vez', () => { if (modo === 'guia') { op.salida = 'pista'; volar('libre'); } else repetir(); }], ['Al hangar', () => hangar()]]);
  for (const h of [pap.hojas.pagI, pap.hojas.pagD]) h.l.onclick = (e) => h.en(e.offsetX / h.l.clientWidth, e.offsetY / h.l.clientHeight)?.f();
}
// Estrellarse no termina nada: el vuelo vuelve unos segundos atrás
async function volverAtras() {
  finT = 1e9; ocupado = true; ctl.activo = false; const o = $('#atras'); o.firstElementChild.textContent = 'No. Así no.'; o.classList.add('puesto'); son.silenciar(true); await espera(med.manual ? 20 : 1500); if (pantalla !== 'vuelo') { o.classList.remove('puesto'); ocupado = false; return; }
  const causa = a.roto.ala ? 'alaRota' : a.causa || 'helice'; esc.limpiar(); const s = mem.volver(a); if (!s) { o.classList.remove('puesto'); son.silenciar(false); ocupado = false; return repetir(); } const x = s.extra; ap = x.ap; tVuelo = x.t; if (guia && x.guia) [guia.e, guia.t] = x.guia; bit.atras(x.v); vuelta = null; puntoChoque = null; quieto = 0; resto = 0; ctl.poner(a.mando.acelerador, a.mando.emergencia); ctl.tactil = 0; ctl.crudo = 0; esc.camara.sacudon = 0; await esc.preparar(a);
  await espera(med.manual ? 0 : 500); finT = null; son.silenciar(false); o.classList.remove('puesto'); ctl.activo = true; ocupado = false; decir(CONSEJOS[causa] || CONSEJOS.otro, 4.5);
}

// ————— Lo que dicen por radio, según lo que hacés —————
const rad = { paso: -1, final: 0, reves: 0, suave: 0, eco: 0 };
function hablan(dt) {
  if (a.estrellado) return; const h = a.alturaRuedas, T = (id, o) => voces.decir('torre', id, o), base = Math.abs(a.x - 900) < 3200;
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
    if (a._sep > 0.35) L.push(['Pérdida: bajá la nariz', 1]); else if (a.ias < 46 && h > 3 && a.flaps < 40) L.push(['Muy lento', 1]); else if (a.ias < 42 && h > 3) L.push(['Muy lento', 1]);
    if (a.ias > a.d.vne * 0.97) { L.push(['Demasiado rápido', 1]); alarma = 'veloc'; } if (a.tren < 0.95 && !a.mando.tren && h < 200 && a.mando.acelerador < 0.25 && a.ias < 95) { L.push(['Falta el tren', 1]); alarma = 'tren'; }
    const pend = suelo(a.x + sup * Math.abs(a.vx) * 6), y6 = a.y + a.vy * 6; if (y6 < pend + 5 && a.vy < -4 && !(a.tren > 0.9 && h < 260 && a.vy > -9) && a.va > 40) L.push(['Tierra: subí', 1]);
  } if (a.temperatura > 114) L.push(['Motor caliente: bajá la potencia']); if (a.combustible < a.d.capacidadCombustible * 0.1) L.push(['Poca nafta']); if ((a.nz ?? 1) > 6) L.push(['Muchas G']);
  const k = JSON.stringify(L); if (k !== alAnt) { alAnt = k; alertas.replaceChildren(...L.slice(0, 3).map(([x, g]) => { const b = document.createElement('b'); b.textContent = x; if (g) b.className = 'grave'; return b; })); }
}
const fijo = { x: '', b: null, t: 0, e: -1 }; let sugAnt = null, trenAnt = '', fAnt = -1, vAnt = '';
function interfaz(dt) {
  ctl.pintar(); ins.actualizar(a, dt, objetivo(a, guia)); pintarAlertas(); if (pantalla === 'vuelo') hablan(dt); let texto = '', bot = null; tAviso -= dt;
  if (guia && !a.estrellado) { const g = guia.paso(a, dt, !!vuelta); texto = g.texto; bot = g.boton || null; } else if (!a.estrellado && a.asistido && a.mando.tren && !a.enSuelo && a.vy < -0.5 && !guia) { const o = objetivo(a), d = Math.abs((o.x0 + o.x1) / 2 - a.x); if (d < 5200 && tVuelo > 4) texto = consejoFinal(a, o, textosPalanca().tirar); } else if (ap && a.enSuelo && Math.abs(a.vx) > 5) texto = a.mando.acelerador > 0.1 ? 'Motor al mínimo' : 'Mantené apretado el freno';
  if (tAviso > 0 && nTxt) texto = nTxt; else if (texto && fijo.x && texto !== fijo.x && fijo.t > 0 && fijo.e === (guia ? guia.e : -1)) { texto = fijo.x; bot = fijo.b; } // que dé tiempo a leer
  if (texto !== fijo.x) { fijo.x = texto; fijo.b = bot; fijo.t = 1.8; fijo.e = guia ? guia.e : -1; } fijo.t -= dt;
  if (aviso._t !== texto) { aviso._t = texto; aviso.textContent = texto; } if (bot !== sugAnt) { document.querySelectorAll('.sugerido').forEach((e) => e.classList.remove('sugerido')); if (bot) $(bot)?.classList.add('sugerido'); sugAnt = bot; } contexto(bot);
  const tr = a.roto.tren ? 'rota' : a.tren > 0.98 ? 'abajo' : a.tren < 0.02 ? '' : 'moviendo'; if (tr !== trenAnt) { trenAnt = tr; $('#b-tren .luz').className = 'luz ' + tr; } if (a.mando.flaps !== fAnt) { fAnt = a.mando.flaps; document.querySelectorAll('#b-flaps button').forEach((b, i) => b.classList.toggle('activo', i === fAnt)); }
  $('#b-vuelta').classList.toggle('activo', !!vuelta); $('#b-freno').classList.toggle('activo', ctl.frenando);
  const vv = lim(1 - (a.vision ?? 1), 0, 1), kv = (a.desmayado ? 1 : vv).toFixed(2) + (a.rojo > 0.05 ? 'r' : ''); if (kv !== vAnt) { vAnt = kv; vision.style.opacity = parseFloat(kv); vision.classList.toggle('rojo', a.rojo > 0.05); }
}

// Cada botón está solo mientras sirve
const pone = (id, si) => { const e = pone[id] ||= $(id); if (e.hidden === si) e.hidden = !si; };
function contexto(bot) {
  const s = a.enSuelo, v = Math.abs(a.vx), m = a.mando, vivo = !a.estrellado, alto = !s && a.altura > 140; pone('#b-freno', vivo && s && (v > 1.5 && m.acelerador < 0.35 || ctl.frenando) || bot === '#b-freno'); pone('#b-tren', vivo && !s && (m.tren === 1 || a.ias < a.d.vTren * 1.1 && a.altura < 1500 && m.acelerador < 0.7) || bot === '#b-tren');
  pone('#b-flaps', vivo && (m.flaps > 0 && !(s && v > 25 && m.acelerador > 0.5) || !s && a.ias < 85 && a.altura < 1500 && m.acelerador < 0.7 || s && v < 1 && !guia) || !!bot?.startsWith('#b-flaps')); const g = alto && m.tren === 0 && vivo; pone('#b-tonel', g && !vuelta && !guia); pone('#b-vuelta', !!vuelta || g && puedeGirar(a).ok || bot === '#b-vuelta');
  const d = guia && vivo && pantalla === 'vuelo' ? dedoDe(guia, a, ctl) : null, e = $('#dedo'); if (e.hidden === !!d) e.hidden = !d; if (d && e._d !== d) { e._d = d; const H = raiz.offsetHeight; e.style.cssText = `left:${d[0] === 'i' ? 17 : 83}%;top:${d[1] === '+' ? 66 : 48}%;--hasta:${(d[1] === '+' ? -1 : 1) * Math.round(H * 0.2)}px`; }
}

function humos(dt) {
  const P = esc.part, r = Math.random; if (a.estrellado) { if (puntoChoque && !puntoChoque.agua) { puntoChoque.t += dt; estelaHumo -= dt; if (estelaHumo < 0) { estelaHumo = 0.07 + puntoChoque.t * 0.006; P.echar('negro', puntoChoque.x + r() * 3 - 1.5, puntoChoque.y + 0.6, r() * 2 - 1, viento.clima.viento * 0.4, 3 + r() * 3, 0, 1.2 + r()); if (puntoChoque.t < 25) P.echar('fuego', puntoChoque.x + r() * 3 - 1.5, puntoChoque.y + 0.4, r() * 2 - 1, 0, 1, 0, 1 + r()); } } return; }
  estelaHumo -= dt; const s = a.sentido, ct = Math.cos(a.theta), st = Math.sin(a.theta), en = (x, y) => [a.x + x * ct - y * s * st, a.y + x * st + y * s * ct];
  if (estelaHumo < 0 && a.kW > 5) { const arranque = tVuelo < 3 || a.temperatura > 116; estelaHumo = arranque ? 0.05 : 0.11; if (a.va < 60 || arranque) { const [x, y] = en(0.8, 0.45); for (const z of [0.7, -0.7]) P.echar('escape', x, y, z, a.vx * 0.55 - 4 * ct, a.vy * 0.5, z, arranque ? 1.3 : 0.8); } if (a.roto.motor || a.roto.ala) { const [x, y] = en(1, 0.4); P.echar('negro', x, y, 0, a.vx * 0.4, a.vy * 0.4, 0, 0.8); } }
  if (a.enSuelo) { const v = Math.abs(a.vx), sup = superficie(a.x).tipo, w = a.rueda.principal; if (sup !== 'asfalto' && v > 8 && r() < dt * v * 0.7) { const [x] = en(0.5, -1.6); P.echar('polvo', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.25, 0.6, r() - 0.5, 0.7); } if (sup === 'asfalto' && w.toca && Math.abs(w.desliza) > 2.5 && v > 6 && r() < dt * 30) { const [x] = en(0.4, -1.6); P.echar('goma', x, suelo(x) + 0.1, r() < 0.5 ? 1.8 : -1.8, a.vx * 0.2, 0.5, 0, 0.5); } }
  esc.camara.vibra = a.enSuelo ? lim(Math.abs(a.vx) / 60, 0, 1) * (superficie(a.x).tipo === 'asfalto' ? 0.12 : 0.5) : lim((a._sep || 0) * 1.6, 0, 1.2) + (a.ias > a.d.vne * 0.95 ? 0.5 : 0);
}

// ————— Bucle: la física va a 240 pasos por segundo, el dibujo a lo que dé el teléfono —————
const med = { n: 0, t: 0, js: 0, fps: 60, ms: 0, malos: 0, tope: 1, piso: 0.45, sube: 0, saltar: false, hz: [] }; let ult = 0;
function ajustar(dtReal, js) {
  med.n++; med.t += dtReal; med.js += js; if (med.t < 1) return; med.fps = med.n / med.t; med.ms = med.js / med.n * 1000; med.n = med.t = med.js = 0; const q = $('#medidor'); if (!q.hidden) q.textContent = `${Math.round(med.fps)} cuadros/s\n${med.ms.toFixed(1)} ms, nitidez ${Math.round(esc.escala * 100)} %\n${esc.r.info.render.calls} piezas, ${Math.round(esc.r.info.render.triangles / 1000)} mil caras`; if (med.fijo || document.hidden || pantalla === 'carga' || ocupado) return; const e = esc.escala;
  if (med.fps < 53) { med.sube = 0; if (e > med.piso + 0.005) { if (pantalla === 'vuelo') med.tope = Math.min(med.tope, e - 0.02); esc.ponerEscala(Math.max(med.piso, e - (med.fps < 40 ? 0.18 : 0.08))); } else if (++med.malos === 4 && calidad.sombras) { calidad.sombras = false; esc.r.shadowMap.enabled = false; esc.cielo.luz.castShadow = false; esc.s.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } } else if (med.fps > 57 && ++med.sube > 3 && e < med.tope - 0.005) { med.sube = 0; esc.ponerEscala(Math.min(med.tope, e + 0.07)); } if (op.imagen === 'auto' && pantalla === 'vuelo') op.escala = Math.round(esc.escala * 100) / 100;
}
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const bruto = (ahora - ult) / 1000; if (med.hz.length < 40) { med.hz.push(bruto); if (med.hz.length === 40) med.saltar = [...med.hz].sort((x, y) => x - y)[20] < 0.0125; } if (med.saltar && bruto < 0.0125) return; ult = ahora; const dt = Math.min(0.08, Math.max(0.001, bruto)); if (pantalla === 'carga' || pantalla === 'pausa' || med.manual) return; const j0 = performance.now(); simular(dt); ajustar(bruto, (performance.now() - j0) / 1000);
}
function simular(dt, ver = true) {
  t += dt; if (pantalla === 'hangar') { pintura(dt); if (ver) han.dibujar(dt, viento.clima.viento, t, a); son.soplo = Math.abs(viento.clima.viento) / 11; son.actualizar(a, dt, ''); radio.actualizar(dt, pap.dial, han.foco === 'radio' ? 1 : 0, op.musica !== 0 || han.foco === 'radio'); if (han.foco === 'radio') rotuloRadio(); return; }
  if (pantalla === 'vuelo' && !ocupado) reglas(dt); if (pantalla === 'fin' && !a.estrellado) a.mando.freno = 1; if (pantalla === 'pausa') return;
  resto += dt; while (resto >= PASO) { resto -= PASO; if (vuelta && !vuelta.fin) vuelta.paso(PASO); a.paso(PASO); } eventos(); if (a.estrellado && puntoChoque) { a.vx *= 0.97; a.vy = 0; }
  esc.camara.corre = pantalla === 'fin' && !a.estrellado ? 3 : undefined;
  humos(dt); const x = a.x, y = a.y, q = a.theta; if (!a.estrellado) { a.x += a.vx * resto; a.y += a.vy * resto; a.theta += a.omega * resto; } if (ver) esc.dibujar(a, dt, viento.clima.viento, t); a.x = x; a.y = y; a.theta = q;
  interfaz(dt); voces.actualizar(dt); son.camDist = esc.camara.d; son.actualizar(a, dt, pantalla === 'vuelo' ? alarma : '');
}
let rAnt = ''; const DONDE = { torre: 'Torre de Kármán', musica: 'Buenos Aires', milonga: 'Montevideo', rio: 'Río de Janeiro', roma: 'Roma', morse: 'Alguien, en morse', moscu: 'Moscú' };
function rotuloRadio() { const x = DONDE[radio.cual] || 'Arrastrá la aguja'; if (x !== rAnt || $('#rotulo').textContent !== x) { rAnt = x; $('#rotulo').textContent = x; } }

async function iniciar() {
  try {
    ctl = new Controles(raiz, accion); medidas(); son.apagado = !op.sonido; son.musicaSi = !!op.musica; ctl.invertida = op.palanca === 'directa'; son.alArrancar = () => voces.cargar(); let n = 0; const av = () => barra(0.5 + ++n * 0.05);
    pap = new Papeles(bit, { suelo, volar, cambio, hoja: () => son.hoja() }); const [tex, dat] = await Promise.all([cargarTexturas((v) => barra(v * 0.5)), cargarHangar(av), pap.cargar(), document.fonts?.load?.('700 20px B612').catch(() => {})]); $('#carga-texto').textContent = 'Corriendo el portón'; await espera(30);
    try { esc = new Escena($('#mundo'), tex, calidad); han = new Hangar(esc, dat, pap); } catch (e) { console.error(e); return fallo('Este navegador no puede mostrar gráficos 3D. Probá con Chrome o Safari actualizado.'); }
    cielo(op.hora, op.tiempo); esc.pintar((pap.pinturas[op.pintura] || pap.pinturas[0]).c); viento = new Viento(CLIMAS[op.clima]); a = new Avion(P51D, { suelo: pisoFisico, superficie, viento }); ins = new Instrumentos(P51D); a.reiniciar({ x: EN_MUNDO.x }); medidas(); imagen(); await esc.preparar(a, (v) => barra(0.7 + v * 0.3));
    $('#mundo').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallo('El teléfono cortó los gráficos. Recargá la página para seguir.'); pantalla = 'carga'; });
    addEventListener('resize', medidas); addEventListener('orientationchange', () => setTimeout(medidas, 300)); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pantalla === 'vuelo') pausa(); son.silenciar(true); bit.guardar(); } else if (pantalla !== 'pausa') { son.silenciar(false); son.c?.resume?.(); } });
    mandosHangar(); await hangar(); window.karman = { get a() { return a; }, get esc() { return esc; }, get han() { return han; }, get pap() { return pap; }, ctl, son, voces, radio, med, bit, mem, op, volar, hangar, ir, pintar, cambio, simular, accion, get pantalla() { return pantalla; }, get guia() { return guia; }, get vuelta() { return vuelta; }, get ocupado() { return ocupado; } }; requestAnimationFrame(cuadro);
  } catch (e) { console.error(e); fallo('Algo falló al cargar. Recargá la página para probar de nuevo.'); }
}
iniciar();

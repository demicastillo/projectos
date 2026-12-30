// El menú: a la izquierda el cartel de los modos, abajo lo que hay en cada uno, y el avión de verdad en el medio. Todo a la vista, sin subir ni bajar.
import { MODOS, porDefecto, CORTO } from './modos.js';
import { FLOTA } from './fisica/flota.js';
import { LAGO_X, suelo, AGUA } from './mundo/relieve.js';
import { ponerBarco } from './barco.js';
import { muestra } from './cohetes.js';
import { verLuna } from './luna.js';
import { armar as armarCohete, rampa, atajadora } from './modelos/cohetes.js';
import { fila, boton, tabla } from './hoja.js';
import { MEDALLAS } from './bitacora.js';
import { $, h, lim, espera, icono, ICO, miles, coma, deslizar } from './util.js';
export const PINTURAS = [['Rojo Pampero', 0xb3200e], ['Amarillo trigo', 0xd8940f], ['Azul lago', 0x17466f], ['Verde taller', 0x46592a], ['Crema', 0xd9ccaa], ['Negro mate', 0x17191a], ['Naranja', 0xd2500c], ['Celeste', 0x4d9cc6]];
const MEJORAS = [['pulido', 'Pulir la chapa', 'Un 7 % menos de freno en el aire', 250], ['frenos', 'Frenos nuevos', 'Frenan un 40 % más', 150], ['largueros', 'Refuerzo de ala', 'Un 12 % más de G antes de romperse', 300], ['helice', 'Hélice a medida', 'Aprovecha mejor el motor', 350]];
const PADX = 52000, DIBUJOS = ['Nada', 'Tero', 'Dientes', 'Rayo', 'Yegua', 'Estrella'];

export class Menu {
  constructor(k) {
    this.k = k; this.yaw = 0.55; this.el = 0.1; this.giro = 0; this.elige = {}; this.modo = MODOS.find((m) => m.id === k.op.modo) || MODOS[0]; this.t = 0; this.pide = 0;
    this.nav = $('#m-modos'); this.nav.replaceChildren(...MODOS.map((m) => h('button', { on: () => { k.son.arrancar(); k.son.clic(); this.irA(m); } }, m.n))); this.tira = $('#m-fichas'); deslizar(this.tira, (e) => k.ctl().local(e), 'x');
    $('#m-volar').onclick = () => { k.son.arrancar(); this.volar(); }; $('#m-bitacora').onclick = () => { k.son.arrancar(); this.bitacora(); }; $('#m-taller').onclick = () => { k.son.arrancar(); this.taller(); }; $('#m-ajustes').onclick = () => { k.son.arrancar(); this.ajustes(); }; $('#m-ajustes').innerHTML = icono(ICO.ajustes);
    const o = $('#m-toca'); let p0 = null; o.addEventListener('pointerdown', (e) => { p0 = k.ctl().local(e); this.quien = e.pointerId; try { o.setPointerCapture(e.pointerId); } catch { /* sin captura */ } });
    o.addEventListener('pointermove', (e) => { if (!p0 || e.pointerId !== this.quien) return; const p = k.ctl().local(e); this.yaw -= (p.x - p0.x) * 0.008; this.el = lim(this.el + (p.y - p0.y) * 0.004, -0.06, 0.9); this.giro = -8; p0 = p; }); for (const t of ['pointerup', 'pointercancel']) o.addEventListener(t, () => { p0 = null; });
    addEventListener('keydown', (e) => { if (k.pantalla() !== 'menu' || k.hoja.abierta) return; const L = this.L, i = L.findIndex((f) => f.id === this.f.id); if (e.code === 'ArrowRight' && L[i + 1]) this.elegir(L[i + 1]); if (e.code === 'ArrowLeft' && L[i - 1]) this.elegir(L[i - 1]); });
  }
  medir() { this.alCentro?.(); }
  // Lo elegido en cada ficha queda guardado
  dec(f) { const g = this.k.op.dec?.[this.clave(f)] || {}, o = porDefecto(f); if (this.modo.id === 'libre') for (const x of ['hora', 'tiempo', 'clima']) if (this.k.op[x]) o[x] = this.k.op[x]; for (const q of f.dec || []) if (q.ops.some(([v]) => v === g[q.k])) o[q.k] = g[q.k]; for (const q of f.dec || []) if (!q.ops.some(([v]) => v === o[q.k])) o[q.k] = q.ops[0][0]; return o; }
  clave(f) { return f.clase ? 'enc-' + f.clase : f.id; }
  poner(f, q, v) { const op = this.k.op; if (this.modo.id === 'libre' && ['hora', 'tiempo', 'clima'].includes(q)) op[q] = v; else ((op.dec ||= {})[this.clave(f)] ||= {})[q] = v; this.k.bit.guardar(); this.pintarFicha(); this.mostrar(q === 'hora' || q === 'tiempo' ? 1 : 0); }

  async entrar(avance) { const k = this.k; this.bajar(); this.irA(this.modo, true); k.son.quieto(); this.pide++; await this.escena(avance); }
  irA(m, quieto) {
    const k = this.k; this.modo = m; k.op.modo = m.id; this.L = m.fichas(k); const id = k.op.ficha?.[m.id]; this.f = this.L.find((f) => f.id === id) || this.L.find((f) => !f.hecho) || this.L[0]; if (m.id === 'libre') this.f = this.L.find((f) => f.id === (id || 'libre-' + k.op.avion)) || this.L[0];
    [...this.nav.children].forEach((b, i) => { const si = MODOS[i] === m; b.className = si ? 'activo' : ''; b.setAttribute('aria-pressed', String(si)); });
    this.tira.replaceChildren(...this.L.map((f) => h('button', { role: 'option', class: f.hecho ? 'hecho' : '', on: () => { k.son.clic(); if (this.f === f) return; this.elegir(f); } }, h('b', {}, f.titulo), h('span', { class: /★/.test(f.nota) ? 'est' : '' }, f.nota || '')))); this.tira.scrollLeft = 0; this.pintarFicha(); this.alCentro(); if (!quieto) { this.mostrar(); k.bit.guardar(); }
  }
  elegir(f) { const k = this.k; this.f = f; (k.op.ficha ||= {})[this.modo.id] = f.id; if (this.modo.id === 'libre') k.op.avion = f.avion; k.bit.guardar(); this.pintarFicha(); this.alCentro(); this.mostrar(); }
  alCentro() { const b = this.tira.children[this.L?.indexOf(this.f)]; if (!b || !b.offsetWidth) return; const x = b.offsetLeft - this.tira.offsetLeft * 0 - (this.tira.offsetWidth - b.offsetWidth) / 2; if (b.offsetLeft < this.tira.scrollLeft + 20 || b.offsetLeft + b.offsetWidth > this.tira.scrollLeft + this.tira.offsetWidth - 20) this.tira.scrollLeft = x; }
  pintarFicha() {
    const f = this.f, o = this.dec(f), k = this.k; [...this.tira.children].forEach((b, i) => { const si = this.L[i] === f; b.classList.toggle('activo', si); b.setAttribute('aria-selected', String(si)); });
    const D = (f.dec || []).map((q) => { const v = q.ops.find(([a]) => a === o[q.k]) || q.ops[0]; return h('button', { class: 'ajuste', 'aria-label': `${q.n}: ${v[1]}`, on: () => { k.son.clic(); this.escoger(f, q, o[q.k]); } }, h('b', {}, q.n), h('span', {}, v[1])); }); if (f.taller) D.push(h('button', { class: 'ajuste', on: () => { k.cohetes.taller(() => this.mostrar()); } }, h('b', {}, 'Etapas y motores'), h('span', {}, 'Cambiar')));
    $('#m-ficha').replaceChildren(h('h2', {}, f.nombre || f.titulo), h('p', {}, f.d || ''), ...(f.marca ? [h('p', { class: 'marca' }, f.marca)] : []), h('div', { class: 'ajustes' }, D)); $('#m-pesos').textContent = `${miles(k.bit.x.pesos)} pesos`;
    const N = f.datos || (this.modo.cohete ? [] : null); $('#m-datos').replaceChildren(...(N || []).map(([a, b, v]) => h('div', {}, a, h('b', {}, b), h('i', { style: `--v:${lim(v, 0.03, 1)}` }))), ...(N ? [] : [h('p', {}, CORTO[this.avion(f, o)] || '')])); $('#m-volar').textContent = this.modo.cohete ? 'Lanzar' : 'Volar';
  }
  avion(f, o) { return o.av || f.avion; }
  escoger(f, q, v) { const k = this.k; k.hoja.abrir({ titulo: q.n, sub: q.nota || '', cuerpo: [h('div', { class: 'tres' }, q.ops.map(([a, n, s]) => h('button', { class: a === v ? 'activo' : '', on: () => { k.son.clic(); k.hoja.cerrar(); this.poner(f, q.k, a); } }, h('b', {}, n), h('span', {}, s || ''))))], pie: [] }); }
  volar() { const k = this.k, f = this.f, d = this.dec(f); if (this.yendo) return; this.yendo = true; setTimeout(() => { this.yendo = false; }, 900); if (this.modo.cohete) { this.pide++; this.bajar(); return void k.cohetes.volar(f, d); } this.pide++; const m = f.armar(d); k.volar(m); }
  // Después de una misión, la que sigue en la lista
  siguiente(m) { const f = this.f; if (!f || this.modo.id === 'libre' || this.modo.cohete) return null; this.L = this.modo.fichas(this.k); if (f.siguienteDec) { const d = f.siguienteDec(this.dec(f)); if (d) return { ...f, titulo: f.dec[0].ops[d.n][1], decNueva: d }; } const i = this.L.findIndex((q) => q.id === f.id), s = this.L[i + 1]; return this.modo.id === 'trabajos' ? this.L[Math.max(1, (i + 1) % this.L.length)] : s || null; }
  elegido(s) { if (s.decNueva) { (this.k.op.dec ||= {})[this.clave(s)] = s.decNueva; } this.f = this.L.find((f) => f.id === s.id) || s; (this.k.op.ficha ||= {})[this.modo.id] = this.f.id; }

  // ————— Lo que se ve atrás —————
  mostrar(espera0 = 0) { clearTimeout(this.reloj); const n = ++this.pide; this.reloj = setTimeout(async () => { if (n !== this.pide || this.k.pantalla() !== 'menu') return; const l = $('#mundo').style; l.transition = 'opacity .16s'; l.opacity = 0.05; await espera(this.k.manual() ? 1 : 170); if (n === this.pide) await this.escena(null, n); l.opacity = 1; }, espera0 ? 60 : 150); }
  bajar() { const e = this.k.esc(); this.k.entorno.barco = null; if (this.co) { e.s.remove(this.co.raiz); this.co = null; } if (this.pad) { e.s.remove(this.pad); this.pad = null; } if (this.lib) { this.lib = null; e.finLibre(); } e.camara.fijo = null; e.limpiar(); $('#mundo').style.opacity = 1; }
  async escena(avance, n = this.pide) {
    const k = this.k, esc = k.esc(), f = this.f, d = this.dec(f); this.bajar(); if (this.modo.cohete) return this.cohete(f, d);
    const m = f.armar(d), s = m.salida || {}, id = m.avion; k.cielo(m.hora || 'tarde', m.tiempo || 'despejado'); k.montar(id); const a = k.a(), D = a.d, barco = m.modo === 'portaaviones' || d.lugar === 'barco', vuela = s.v > 0 && !(m.modo === 'libre') && !barco; if (barco) ponerBarco({ cosas: esc.cosas, entorno: k.entorno, esc, a, son: k.son, camara: esc.camara });
    let x = barco ? 91040 : s.x ?? 60, y = null, v = 0; if (m.modo === 'libre') { if (s.v > 0) x = id === 'planeador' ? -13500 : id === 'pa11f' ? LAGO_X[0] + 500 : id === 'pa11e' ? -45300 : id === 'tero' ? 60 : 300; } else if (vuela) { v = Math.max(s.v, D.velocidades.aproximacion); y = Math.max(s.y, Math.max(suelo(x), AGUA) + 70); }
    a.reiniciar({ x, y, v, gama: 0, combustible: 0.5, tren: D.trenFijo || !vuela || s.tren ? 1 : 0, flaps: 0, acelerador: 0, sentido: barco ? -1 : s.sentido || 1 }); a.giro = null; a.z = 0; a.fuerzaExtra = null; this.sent = barco ? -1 : s.sentido || 1; this.v = v; this.x0 = x; this.a = a; this.y0 = a.y; if (vuela && D.tipoMotor === 'helice') { a.rpm = D.rpmMax ? D.rpmMax * 0.8 : 2400; a.potencia = 0.6; } if (vuela && D.tipoMotor !== 'helice') a.potencia = 0.6;
    if (this.giro === 0 || this.giro > 0) this.giro = 0; this.camara(0); await esc.preparar(a, avance); if (n !== this.pide) return;
  }
  cohete(f, d) {
    const k = this.k, esc = k.esc(); if (f.luna) { this.lib = { luna: d.lugar }; return this.verCohete(0.02, 0); } const { op, m } = muestra(f, d); k.cielo(m.hora || 'manana', m.tiempo || 'despejado'); this.co = armarCohete(op); const chico = this.co.alto < 6, arriba = op.id === 'volver', base = arriba ? 255e3 : suelo(PADX) + (m.rampa === false && !op.agarra ? 0 : chico ? 0.15 : op.agarra || 4.2); esc.s.add(this.co.raiz); if (m.rampa !== false || op.agarra) { this.pad = op.agarra ? atajadora(op.agarra + 62) : rampa(this.co.alto, chico); this.pad.cerrar?.(1); this.pad.position.set(PADX, suelo(PADX), 0); esc.s.add(this.pad); } if (op.vuelve && !op.agarra) this.co.patas?.forEach((q) => { q.rotation.z = -2.05; });  this.co.raiz.position.set(PADX, base, 0); if (arriba) { const H = this.co.alto; this.co.raiz.rotation.z = Math.PI / 2 - 0.12; this.co.raiz.position.set(PADX + H * 0.5, base + H * 0.42, 0); } this.lib = { alto: Math.max(3, this.co.alto), base };
    for (let i = 0; i < 60; i++) { this.verCohete(0.02, 0); if (!esc.terreno.cola.length) break; }
  }
  verCohete(dt, t) { if (this.lib.luna) return verLuna(this.k, this.lib.luna, this.yaw, this.el); const L = this.lib, H = L.alto, r = this.k.raiz, asp = r.offsetWidth / r.offsetHeight, dd = H * 2.35 + 2, y = L.base + H * 0.44, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), corre = Math.tan(15 * Math.PI / 180) * asp * dd * 0.14; this.k.esc().libre([PADX + sy * dd - cy * corre, y + dd * (0.03 + this.el * 0.5), cy * dd + sy * corre], [PADX - cy * corre, y, sy * corre], 30, { x: PADX, y: L.base, alto: H }, dt, 4, t); }
  // El avión a la derecha del texto, y la cámara girando despacio hasta que la toquen
  camara(dt) {
    const e = this.k.esc(), C = e.camara, r = this.k.raiz, asp = r.offsetWidth / r.offsetHeight, fov = 27, t2 = Math.tan(fov * Math.PI / 360), env = Math.max(e.modelo.p.largo || 9.8, (e.modelo.p.envergadura || e.modelo.p.punta?.[2] * 2 || 11) * 0.8), dd = env * 1.02 / (t2 * asp * 0.9) * 0.78; if (this.giro < 0) this.giro += dt; else this.yaw += dt * 0.05; if (this.v && this.giro >= 0) this.yaw = 0.35 + Math.sin(this.t * 0.12) * 0.5;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), ce = Math.cos(this.el + 0.04), se = Math.sin(this.el + 0.04), corre = t2 * asp * dd * 0.235, baja = -t2 * dd * 0.10, a = this.a; const mx = a.x - cy * corre, mz = sy * corre, my = a.y + baja; C.fijo = { p: [mx + sy * ce * dd, my + se * dd, mz + cy * ce * dd], mira: [mx, my, mz], fov };
  }
  dibujar(dt, t) {
    this.t += dt; if (this.lib) { if (this.giro < 0) this.giro += dt; else this.yaw += dt * 0.05; return this.verCohete(dt, t); } const a = this.a, k = this.k; if (!a) return;
    if (this.v) { a.x += this.v * this.sent * dt; a.y = this.y0 + Math.sin(this.t * 0.6) * 1.2; const g = Math.cos(this.t * 0.6) * 0.012; a.theta = this.sent > 0 ? 0.03 + g : Math.PI - 0.03 - g; if (a.d.tipoMotor === 'helice') a.rpm = a.rpm || 2400; if (Math.abs(a.x - this.x0) > 5200) { a.x = this.x0; k.esc().camara.t = 0; } const p = Math.max(suelo(a.x + this.sent * 900), AGUA) + 60; if (this.y0 < p) this.y0 += (p - this.y0) * dt; a.actualizarAire?.(); }
    k.entorno.barco?.paso?.(dt); this.camara(dt); k.esc().dibujar(a, dt, k.viento().clima.viento, t);
  }

  // ————— Ventanas —————
  ajustes() {
    const k = this.k, o = k.op, P = (c) => (v) => { k.son.clic(); o[c] = v; k.cambio(c); this.ajustes(); };
    k.hoja.abrir({ titulo: 'Ajustes', cuerpo: [fila('Manejo', [['asistido', 'Asistido'], ['directo', 'Directo']], o.manejo, P('manejo')), h('p', { class: 'nota' }, o.manejo === 'asistido' ? 'El avión cuida el ala por vos: no lo dejás caer ni lo rompés sin querer.' : 'Lo que le pidas, lo hace. Podés entrar en pérdida y romper el ala.'), fila('Imagen', [['auto', 'Automática'], ['nitida', 'La más nítida'], ['fluida', 'La más fluida']], o.imagen, P('imagen')), fila('Sonido', [[1, 'Sí'], [0, 'No']], o.sonido, P('sonido')), fila('Música', [[1, 'Sí'], [0, 'No']], o.musica, P('musica')), fila('La torre habla', [[1, 'Sí'], [0, 'No']], o.voces, P('voces'))], pie: [boton('Cómo se maneja', () => { k.son.clic(); this.ayuda(); })] });
  }
  ayuda() { this.k.hoja.abrir({ titulo: 'Cómo se maneja', cuerpo: [tabla([['Pulgar derecho', 'el avión va hacia donde apuntás'], ['Pulgar izquierdo', 'motor: arriba más, abajo menos'], ['Apuntar para atrás', 'da la vuelta'], ['Dedo en redondo', 'rulo'], ['Motor arriba de todo', 'mientras lo sostenés, potencia de emergencia'], ['Rueda', 'baja y guarda el tren'], ['Ala', 'flaps, para volar lento'], ['×4', 'apura los viajes largos']])], pie: [boton('Volver', () => this.ajustes(), true)] }); }
  taller() {
    const k = this.k, x = k.bit.x, id = this.modo.id === 'libre' ? this.f.avion : k.op.avion, M = (x.mejoras[id] ||= {}), sin = FLOTA[id].tipoMotor !== 'helice';
    k.hoja.abrir({ titulo: `Taller: ${CORTO[id]}`, sub: `Tenés ${miles(x.pesos)} pesos`, cuerpo: [h('p', { class: 'sub' }, 'Pintura'), h('div', { class: 'colores' }, PINTURAS.map(([n, c], i) => h('button', { class: i === k.op.pintura ? 'activo' : '', style: `background:#${c.toString(16).padStart(6, '0')}`, 'aria-label': n, on: () => { k.son.clic(); k.op.pintura = i; k.cambio('pintura'); this.taller(); } }))), id === 'p51d' ? fila('En la trompa', DIBUJOS.map((n, i) => [i, n]), k.op.dibujo || 0, (v) => { k.son.clic(); k.op.dibujo = v; k.esc().arte(v, 0); k.bit.guardar(); this.taller(); }) : null,
      h('p', { class: 'sub' }, 'Mejoras'), h('div', { class: 'tres dos' }, MEJORAS.filter(([q]) => !(sin && q === 'helice')).map(([q, n, d, p]) => h('button', { class: M[q] ? 'activo' : '', disabled: !M[q] && x.pesos < p, on: () => { if (M[q]) return; k.son.sello(); x.pesos -= p; M[q] = 1; k.bit.guardar(); this.taller(); this.pintarFicha(); } }, h('b', {}, M[q] ? `${n}, hecho` : `${n}, ${p} pesos`), h('span', {}, d)))), h('p', { class: 'nota' }, 'Las mejoras valen en vuelo libre y en los trabajos. En carreras y desafíos salen todos iguales.')], pie: [] });
  }
  bitacora(p = 'medallas') {
    const k = this.k, b = k.bit, x = b.x; let C = []; const est = Object.values(x.estrellas).reduce((s, v) => s + v, 0), n = Object.keys(x.medallas).length;
    if (p === 'medallas') C = [h('p', { class: 'nota' }, `${n} de ${MEDALLAS.length} medallas y ${est} estrellas.`), h('div', { class: 'medallas' }, [...MEDALLAS].sort((u, v) => (x.medallas[v.id] ? 1 : 0) - (x.medallas[u.id] ? 1 : 0)).map((m) => h('div', { class: x.medallas[m.id] ? 'tiene' : '' }, h('b', {}, m.t), m.d)))];
    if (p === 'numeros') { const V = b.vuelos, hs = b.seg / 3600; C = [tabla([['Vuelos', miles(b.n)], ['En el aire', hs < 1 ? `${Math.round(b.seg / 60)} minutos` : `${coma(hs)} horas`], ['Mejor aterrizaje', b.mejor ? `${b.mejor} de 100` : 'todavía ninguno'], ['Más lejos de la base', b.lejos ? `${coma(Math.abs(b.lejos - 900) / 1000)} km` : '0 km'], ['Más rápido', `${miles(Math.max(0, ...V.map((v) => v.veloz)))} km/h`], ['Más alto', `${miles(Math.max(0, ...V.map((v) => v.alto)))} m`], ['Derribos', miles(x.derribos || 0)], ['Ases vencidos', `${x.ases || 0} de 6`], ['Globos escondidos', `${Object.keys(x.globos).length} de 12`]])]; }
    if (p === 'vuelos') C = b.vuelos.length ? [...b.vuelos].reverse().slice(0, 20).map((v) => h('div', { class: 'vuelo' }, linea(v.l), h('div', {}, h('b', {}, `${v.avion}, de ${v.de} a ${v.a}`), h('span', {}, `${Math.floor(v.seg / 60)} min ${v.seg % 60} s, ${String(v.km).replace('.', ',')} km, hasta ${miles(v.alto)} m${v.nota ? `, nota ${v.nota}` : ''}`), h('span', {}, `“${v.m}”`)))) : [h('p', {}, 'Todavía no hay vuelos. Salí a volar y acá queda el dibujo de cada uno.')];
    if (p === 'fotos') C = x.fotos.length ? [h('div', { class: 'fotos' }, [...x.fotos].reverse().map((q) => h('img', { src: q.d, alt: 'Foto del ' + new Date(q.f).toLocaleDateString('es-AR') })))] : [h('p', {}, 'Pausá un vuelo y tocá Modo foto. Las que saques quedan acá.')];
    k.hoja.abrir({ titulo: 'Bitácora', pestanas: [['medallas', 'Medallas'], ['vuelos', 'Vuelos'], ['numeros', 'Números'], ['fotos', 'Fotos']], pestana: p, alCambiar: (q) => this.bitacora(q), cuerpo: C, pie: [] });
  }
}
// El dibujo de un vuelo: distancia y altura, como quedó
function linea(L) { const X = L.filter((_, i) => i % 2 === 0), Y = L.filter((_, i) => i % 2), a = Math.min(...X), b = Math.max(...X), y1 = Math.max(200, ...Y), p = X.map((x, i) => `${((x - a) / Math.max(1, b - a) * 116 + 2).toFixed(1)},${(42 - Math.max(0, Y[i]) / y1 * 38).toFixed(1)}`).join(' '); const s = h('div', { class: 'dib', html: `<svg viewBox="0 0 120 46"><path d="M0 44h120"/><polyline points="${p}"/></svg>` }); return s; }

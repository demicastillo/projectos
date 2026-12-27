// P-51D Mustang modelado por secciones. Estaciones "s" en metros desde la punta del cono (0) hasta
// el borde del timón (9,83); alturas respecto de la línea de tracción.
// En el modelo: x = 3.2 - s (origen en el centro de gravedad), y = altura + 0.15, z = ala derecha.
import * as THREE from 'three';
import { curva, malla, soldarNormales, unir, espejoZ, contorno, tubo, caja, rad, lim, mezcla } from './formas.js';

const X = (s) => 3.2 - s, Y0 = 0.15;
export const LARGO = 9.83;

// s, arriba, abajo, semiancho, altura del ancho máximo, exponente arriba, exponente abajo
const FUSELAJE = [
  [0.60, 0.352, -0.352, 0.352, 0.00, 2.0, 2.0],
  [0.78, 0.392, -0.425, 0.375, -0.01, 2.05, 2.1],
  [1.10, 0.445, -0.520, 0.398, -0.03, 2.15, 2.25],
  [1.60, 0.510, -0.620, 0.418, -0.05, 2.25, 2.4],
  [2.20, 0.565, -0.690, 0.434, -0.07, 2.3, 2.5],
  [2.80, 0.612, -0.725, 0.444, -0.08, 2.3, 2.6],
  [3.30, 0.640, -0.740, 0.448, -0.06, 2.35, 2.6],
  [4.00, 0.655, -0.745, 0.448, -0.03, 2.3, 2.6],
  [4.80, 0.655, -0.725, 0.442, 0.00, 2.2, 2.5],
  [5.60, 0.640, -0.650, 0.412, 0.03, 2.1, 2.35],
  [6.40, 0.610, -0.535, 0.356, 0.07, 2.05, 2.2],
  [7.20, 0.565, -0.410, 0.284, 0.12, 2.0, 2.1],
  [8.00, 0.510, -0.285, 0.203, 0.16, 2.0, 2.05],
  [8.80, 0.450, -0.150, 0.118, 0.20, 2.0, 2.0],
  [9.35, 0.405, -0.040, 0.055, 0.22, 2.0, 2.0],
  [9.56, 0.380, 0.040, 0.022, 0.22, 2.0, 2.0],
];
const seccion = curva(FUSELAJE);
export const perfilFuselaje = seccion;

// Textura del fuselaje: mitad de arriba lado derecho, mitad de abajo lado izquierdo; proyección lateral.
export const UV_F = { y0: -1.25, y1: 1.90 };
const uvFuselaje = (p, lado) => {
  const s = 3.2 - p[0], y = p[1] - Y0, v = lim((y - UV_F.y0) / (UV_F.y1 - UV_F.y0), 0, 1);
  // derecha: la cola queda a la izquierda de la imagen; izquierda: la nariz queda a la izquierda.
  return lado > 0 ? [1 - s / 10, 0.5 + v * 0.5] : [s / 10, v * 0.5];
};

function medioAnillo(s, lado, n, sec = seccion) {
  const [top, bot, w, yc, na, nb] = sec(s), an = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI, c = Math.cos(a), se = Math.sin(a);
    const e = 2 / (c >= 0 ? na : nb);
    const y = c >= 0 ? yc + (top - yc) * Math.pow(c, e) : yc - (yc - bot) * Math.pow(-c, e);
    an.push([X(s), y + Y0, lado * w * Math.pow(se, e)]);
  }
  return an;
}

function fuselaje() {
  const est = [], partes = [];
  for (let s = 0.60; s < 9.56; s += s < 1.2 ? 0.06 : 0.14) est.push(s);
  est.push(9.56);
  for (const lado of [1, -1]) partes.push(malla(est.map((s) => medioAnillo(s, lado, 20)), { cerrado: false, uv: (p) => uvFuselaje(p, lado) }));
  return partes;
}

// Toma del radiador, panza
function radiador() {
  const T = curva([
    [4.22, -0.70, -1.06, 0.270], [4.32, -0.66, -1.105, 0.292], [4.60, -0.60, -1.150, 0.312], [5.00, -0.52, -1.155, 0.325],
    [5.50, -0.45, -1.080, 0.322], [6.00, -0.40, -0.945, 0.300], [6.50, -0.36, -0.790, 0.262], [6.95, -0.33, -0.655, 0.215],
  ]);
  const anillo = (s, esc = 1) => {
    const [t, b, w] = T(s), yc = (t + b) / 2, h = ((t - b) / 2) * esc, a = [];
    for (let i = 0; i < 28; i++) { const g = (i / 28) * Math.PI * 2, c = Math.cos(g), se = Math.sin(g); a.push([X(s), yc + Y0 + h * Math.sign(c) * Math.abs(c) ** 0.72, w * esc * Math.sign(se) * Math.abs(se) ** 0.72]); }
    return a;
  };
  const est = []; for (let s = 4.22; s < 6.94; s += 0.12) est.push(s); est.push(6.95);
  const piel = malla(est.map((s) => anillo(s)), { uv: (p) => uvFuselaje(p, p[2] >= 0 ? 1 : -1) });
  const labio = malla([anillo(4.22, 1), anillo(4.205, 0.95), anillo(4.26, 0.88), anillo(4.8, 0.8)], { adentro: true });
  const fondo = malla([anillo(4.8, 0.81), anillo(4.81, 0.02)], { adentro: false });
  const salida = malla([anillo(6.95, 1), anillo(6.93, 0.9), anillo(6.6, 0.8), anillo(6.6, 0.01)], { adentro: true });
  return { piel, oscuro: unir([labio, salida, fondo]) };
}
// Toma del carburador, debajo del cono
function menton() {
  const T = curva([[0.66, -0.30, -0.515, 0.150], [0.80, -0.30, -0.560, 0.172], [1.10, -0.30, -0.610, 0.200], [1.60, -0.35, -0.655, 0.235], [2.20, -0.40, -0.685, 0.24]]);
  const an = (s, e = 1) => { const [t, b, w] = T(s), yc = (t + b) / 2, h = ((t - b) / 2) * e, a = []; for (let i = 0; i < 20; i++) { const g = (i / 20) * Math.PI * 2, c = Math.cos(g), q = Math.sin(g); a.push([X(s), yc + Y0 + h * Math.sign(c) * Math.abs(c) ** 0.8, w * e * Math.sign(q) * Math.abs(q) ** 0.8]); } return a; };
  const est = [0.66, 0.70, 0.8, 0.95, 1.1, 1.35, 1.6, 1.9, 2.2];
  return { piel: malla(est.map((s) => an(s)), { uv: (p) => uvFuselaje(p, p[2] >= 0 ? 1 : -1) }), oscuro: malla([an(0.66), an(0.65, 0.93), an(0.70, 0.84), an(1.1, 0.8), an(1.1, 0.01)], { adentro: true }) };
}

// ---- Ala ----
const ALA = { yRaiz: -0.565, diedro: rad(5), semi: 5.64 };
export function cuerdaAla(z) { // → [s borde de ataque, s borde de fuga]
  const t = z / ALA.semi;
  let le = mezcla(2.50, 2.86, t), te = mezcla(5.09, 4.06, t);
  if (z < 1.65) le -= 0.20 * lim((1.65 - z) / 1.05, 0, 1); // quiebre de la raíz
  if (z > 5.30) { const k = (z - 5.30) / 0.34; const r = 1 - Math.sqrt(Math.max(0, 1 - k * k * 0.98)); le += r * 0.42; te -= r * 0.30; }
  return [le, te];
}
export const UV_A = { s0: 2.0, s1: 5.4 };
const uvAla = (z, s, arriba) => { const v = (s - UV_A.s0) / (UV_A.s1 - UV_A.s0); return [z / 5.7, arriba ? 1 - v * 0.5 : 0.5 - v * 0.5]; };
const yAla = (z) => ALA.yRaiz + Math.tan(ALA.diedro) * z + Y0;
const espAla = (z) => mezcla(0.158, 0.118, z / ALA.semi) * (z > 5.3 ? 1 - ((z - 5.3) / 0.34) ** 2 * 0.72 : 1);

function tramoAla(zs, f0, f1, nariz = false, giro = null) {
  const datos = zs.map((z) => {
    const [le, te] = cuerdaAla(z), c = te - le;
    return contorno(espAla(z), 16, f0, f1, nariz).map(([x, y, arr]) => { const s = le + x * c; return Object.assign([X(s), yAla(z) + y * c, z], { m: [z, s, arr] }); });
  });
  const g = malla(datos, { cerrado: true, uv: (p) => uvAla(p.m[0], p.m[1], p.m[2]), tapaInicio: true, tapaFin: true });
  return g;
}
const rango = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const FLAP = { z0: 0.47, z1: 2.98, f: 0.755 }, ALERON = { z0: 3.02, z1: 5.18, f: 0.80 };

function ala() {
  const fijo = [
    tramoAla(rango(0, FLAP.z0 + 0.004, 2), 0, 1),
    tramoAla([...rango(FLAP.z0, 1.65, 6), ...rango(1.9, FLAP.z1, 5)], 0, FLAP.f + 0.012),
    tramoAla([FLAP.z1 - 0.004, ALERON.z0 + 0.004], 0, 1),
    tramoAla(rango(ALERON.z0, ALERON.z1, 6), 0, ALERON.f + 0.01),
    tramoAla([ALERON.z1 - 0.004, 5.30, 5.38, 5.46, 5.53, 5.58, 5.615, 5.636], 0, 1),
  ];
  return fijo;
}
// Superficie móvil con el origen en su bisagra
function movil(zona, n) {
  const zs = rango(zona.z0 + 0.006, zona.z1 - 0.006, n);
  const g = tramoAla(zs, zona.f + 0.004, 1, true);
  const p = (z) => { const [le, te] = cuerdaAla(z); return new THREE.Vector3(X(le + (zona.f + 0.02) * (te - le)), yAla(z) - 0.02, z); };
  const a = p(zona.z0), b = p(zona.z1), eje = b.clone().sub(a).normalize();
  g.translate(-a.x, -a.y, -a.z);
  return { g, origen: a, eje };
}

// ---- Cola ----
function placa(estaciones, vertical, f0 = 0, f1 = 1, nariz = false, uv = null) {
  // estaciones: [posición a lo largo, sLE, sTE, espesor relativo, corrimiento]
  const an = estaciones.map(([l, le, te, e, off = 0]) => contorno(e, 10, f0, f1, nariz).map(([x, y, arr]) => {
    const c = te - le, s = le + x * c, yy = (y - 0.012 * 4 * x * (1 - x)) * c;
    return vertical ? [X(s), l + Y0, yy] : [X(s), off + Y0 + yy, l];
  }));
  return malla(an, { cerrado: true, tapaInicio: true, tapaFin: true, uv: uv || ((p) => uvFuselaje(p, p[2] >= 0 ? 1 : -1)) });
}
const HORIZ = [[0.0, 7.98, 9.22], [0.35, 8.06, 9.20], [1.0, 8.22, 9.13], [1.6, 8.36, 9.06], [1.82, 8.44, 9.02], [1.93, 8.54, 8.97], [1.985, 8.66, 8.90]].map(([z, a, b]) => [z, a, b, z > 1.85 ? 0.07 : 0.10, 0.36]);
const uvCola = (p) => { const s = 3.2 - p[0]; return [0.02 + Math.abs(p[2]) / 5.7, 0.02 + ((s - 7.9) / 1.5) * 0.44]; };
function deriva() {
  const est = [[0.36, 7.60, 9.40], [0.62, 7.86, 9.40], [0.75, 8.02, 9.40], [1.0, 8.17, 9.38], [1.3, 8.35, 9.36], [1.55, 8.50, 9.35], [1.66, 8.60, 9.35], [1.72, 8.72, 9.33], [1.75, 8.86, 9.28]].map(([y, a, b]) => [y, a, b, y > 1.68 ? 0.05 : 0.095]);
  return est;
}
const TIMON = [[0.02, 9.30, 9.62, 0.10], [0.20, 9.30, 9.74, 0.11], [0.45, 9.30, 9.82, 0.11], [0.9, 9.30, 9.83, 0.10], [1.3, 9.30, 9.80, 0.095], [1.58, 9.30, 9.74, 0.09], [1.70, 9.30, 9.66, 0.08], [1.745, 9.30, 9.50, 0.06]];

// ---- Cabina ----
const VIDRIO = curva([
  [3.02, 0.630, 0.250], [3.18, 0.780, 0.285], [3.38, 0.985, 0.300], [3.55, 1.105, 0.318], [3.80, 1.180, 0.338], [4.10, 1.195, 0.345],
  [4.45, 1.150, 0.335], [4.80, 1.055, 0.305], [5.10, 0.935, 0.255], [5.35, 0.815, 0.190], [5.55, 0.705, 0.110], [5.64, 0.655, 0.05],
]);
function anilloVidrio(s, esc = 1) {
  const [top, w] = VIDRIO(s), base = 0.60, a = [];
  for (let i = 0; i <= 20; i++) { const g = (i / 20) * Math.PI, c = Math.cos(g), q = Math.sin(g); a.push([X(s), base + (top - base) * esc * Math.pow(q, 0.82) + Y0, w * esc * Math.sign(c) * Math.abs(c) ** 0.72]); }
  return a;
}
function marcos() {
  const arco = (s, ancho) => malla([s - ancho, s - ancho, s + ancho, s + ancho].map((q, i) => anilloVidrio(q, i === 0 || i === 3 ? 0.985 : 1.014)), { cerrado: false });
  const lista = [arco(3.42, 0.028)];
  for (const l of [1, -1]) { // marco inferior y montantes del parabrisas
    lista.push(tubo([X(3.42), 0.615 + Y0, l * 0.312], [X(5.45), 0.665 + Y0, l * 0.14], 0.020, 0.016, 6));
    lista.push(tubo([X(3.05), 0.64 + Y0, l * 0.17], [X(3.40), 1.0 + Y0, l * 0.155], 0.014, 0.014, 6));
  }
  return unir(lista);
}

// ---- Hélice ----
function pala() {
  const T = curva([[0.20, 0.13, 0.115, 62], [0.40, 0.17, 0.10, 55], [0.62, 0.235, 0.07, 46], [0.95, 0.275, 0.05, 36], [1.30, 0.26, 0.04, 29], [1.55, 0.21, 0.035, 25], [1.66, 0.15, 0.03, 24], [1.70, 0.06, 0.02, 23.5]]);
  const an = [];
  for (const r of [0.20, 0.3, 0.4, 0.5, 0.62, 0.8, 0.95, 1.12, 1.3, 1.45, 1.55, 1.62, 1.66, 1.685, 1.70]) {
    const [c, e, tw] = T(r), t = rad(90 - tw), ring = [];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, u = Math.cos(a) * c * 0.5, w = Math.sin(a) * e * 0.5 * (1 - 0.25 * Math.cos(a)); ring.push([w * Math.sin(t) + u * Math.cos(t) * 1, r, -(u * Math.sin(t)) + w * Math.cos(t)]); }
    an.push(ring);
  }
  const g = malla(an, { tapaFin: true, uv: (p) => [0.5, p[1] / 1.7] });
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) { const r = g.attributes.position.getY(i), am = r > 1.60; col.set(am ? [0.85, 0.52, 0.02] : [0.012, 0.012, 0.013], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function cono() {
  const an = []; const n = 14;
  for (let i = 0; i <= n; i++) { const s = 0.62 * (i / n) ** 1.6, r = 0.35 * Math.pow(Math.sin(((s / 0.62) * Math.PI) / 2), 0.62); an.push(Array.from({ length: 28 }, (_, j) => { const a = (j / 28) * Math.PI * 2; return [-s, Math.cos(a) * Math.max(r, 0.002), Math.sin(a) * Math.max(r, 0.002)]; })); }
  return malla(an, {});
}

// ---- Tren ----
function rueda(r, ancho) {
  const p = [[0.0, -0.30], [0.36, -0.34], [0.52, -0.40], [0.60, -0.50], [0.80, -0.50], [0.93, -0.40], [0.99, -0.20], [1.0, 0]].map(([a, b]) => new THREE.Vector2(a * r, b * ancho));
  const goma = [...p.slice(3), ...p.slice(3, 7).reverse().map((q) => new THREE.Vector2(q.x, -q.y))];
  const g = new THREE.LatheGeometry(goma, 30); g.rotateX(Math.PI / 2);
  const llanta = unir([1, -1].map((l) => { const h = new THREE.LatheGeometry(p.slice(0, 4).map((q) => new THREE.Vector2(q.x, q.y * l)), 20); h.rotateX(Math.PI / 2); if (l > 0) h.index.array.reverse(); h.computeVertexNormals(); return h; }));
  return { goma: g, llanta };
}

export function crearP51(tex = {}) {
  const raiz = new THREE.Group(); raiz.name = 'p51';
  const M = {
    piel: new THREE.MeshStandardMaterial({ color: tex.fuselaje ? 0xffffff : 0xc9ccd0, metalness: 1, roughness: 0.32, map: tex.fuselaje || null, roughnessMap: tex.fuselajeRM || null, metalnessMap: tex.fuselajeRM || null, normalMap: tex.fuselajeN || null }),
    ala: new THREE.MeshStandardMaterial({ color: tex.ala ? 0xffffff : 0xc2c5c9, metalness: 1, roughness: 0.36, map: tex.ala || null, roughnessMap: tex.alaRM || null, metalnessMap: tex.alaRM || null, normalMap: tex.alaN || null }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: 0.34 }),
    pintura: new THREE.MeshStandardMaterial({ color: 0xb3200e, metalness: 0.0, roughness: 0.28 }),
    oscuro: new THREE.MeshStandardMaterial({ color: 0x14140f, metalness: 0.2, roughness: 0.85, side: THREE.DoubleSide }),
    interior: new THREE.MeshStandardMaterial({ color: 0x3f4a2c, metalness: 0.1, roughness: 0.8 }),
    cromo: new THREE.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 1, roughness: 0.13 }),
    goma: new THREE.MeshStandardMaterial({ color: 0x17171a, metalness: 0, roughness: 0.92 }),
    escape: new THREE.MeshStandardMaterial({ color: 0x5b4636, metalness: 0.9, roughness: 0.55 }),
    cuero: new THREE.MeshStandardMaterial({ color: 0x3b2415, metalness: 0, roughness: 0.7 }),
    tela: new THREE.MeshStandardMaterial({ color: 0x4c4a33, metalness: 0, roughness: 0.95 }),
    pala: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.45 }),
    vidrio: new THREE.MeshStandardMaterial({ color: 0x0a1416, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
  };
  if (tex.fuselajeN) M.piel.normalScale.set(0.7, 0.7);
  if (tex.alaN) M.ala.normalScale.set(0.7, 0.7);
  const pon = (g, m, padre = raiz, sombra = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = sombra; padre.add(o); return o; };

  const F = fuselaje(), R = radiador(), C = menton();
  const est = deriva();
  const aleta = placa(est, true, 0, 0.985);
  // Aleta dorsal, la que se agregó en el D
  const dorsal = malla([[6.55, 0.585, 0.02], [7.0, 0.655, 0.035], [7.5, 0.735, 0.045], [8.05, 0.86, 0.05]].map(([s, y, w]) => { const b = seccion(s)[0] - 0.05; return [[X(s), b + Y0, w * 1.6], [X(s), (b + y) / 2 + Y0, w], [X(s), y + Y0, w * 0.35], [X(s), y + Y0, -w * 0.35], [X(s), (b + y) / 2 + Y0, -w], [X(s), b + Y0, -w * 1.6]]; }), { cerrado: false, uv: (p) => uvFuselaje(p, p[2] >= 0 ? 1 : -1) });
  const piel = soldarNormales(unir([...F, R.piel, C.piel, aleta, dorsal]), 50);
  pon(piel, M.piel);

  const medio = ala();
  // Carenado de unión ala-fuselaje
  const semiala = unir(medio);
  const estab = placa(HORIZ, false, 0, 0.64, false, uvCola);
  pon(soldarNormales(unir([semiala, espejoZ(semiala), estab, espejoZ(estab)]), 50), M.ala);

  // Móviles
  const partes = { flaps: [], alerones: [], elevadores: [], trenes: [] };
  const F1 = movil(FLAP, 8), A1 = movil(ALERON, 6);
  for (const l of [1, -1]) {
    for (const [d, lista] of [[F1, partes.flaps], [A1, partes.alerones]]) {
      const o = pon(l > 0 ? d.g : espejoZ(d.g), M.ala);
      o.position.set(d.origen.x, d.origen.y, d.origen.z * l);
      lista.push({ o, eje: new THREE.Vector3(d.eje.x * l, d.eje.y * l, d.eje.z), lado: l });
    }
  }
  const elev = placa(HORIZ.slice(1), false, 0.645, 1, true, uvCola), xb = X(8.06 + 0.66 * 1.14), yb = 0.36 + Y0;
  elev.translate(-xb, -yb, 0);
  const oe = pon(unir([elev, espejoZ(elev)]), M.ala); oe.position.set(xb, yb, 0); partes.elevador = oe;
  const tim = placa(TIMON, true, 0.08, 1, true); tim.translate(-X(9.33), 0, 0);
  const ot = pon(tim, M.piel); ot.position.x = X(9.33); partes.timon = ot;

  pon(unir([R.oscuro, C.oscuro]), M.oscuro);

  // Escapes: seis por lado, con su carenado
  const esc = [], placaEsc = [];
  for (const l of [1, -1]) for (let i = 0; i < 6; i++) {
    const s = 1.16 + i * 0.235, w = seccion(s)[2];
    const g = tubo([X(s), 0.235 + Y0, l * (w - 0.06)], [X(s + 0.13), 0.215 + Y0, l * (w + 0.075)], 0.042, 0.036, 8); g.scale(1, 1, 1);
    esc.push(g);
    const h = tubo([X(s + 0.125), 0.215 + Y0, l * (w + 0.07)], [X(s + 0.136), 0.214 + Y0, l * (w + 0.078)], 0.028, 0.028, 8); placaEsc.push(h);
  }
  pon(unir(esc), M.escape);
  // Bocas de las ametralladoras, cañones, antena, pitot, mira
  for (const l of [1, -1]) for (const [z, dy] of [[1.98, 0], [2.18, 0.02], [2.38, 0.04]]) { const [le] = cuerdaAla(z); placaEsc.push(tubo([X(le + 0.06), yAla(z) + 0.0, l * z], [X(le - 0.075), yAla(z) + 0.0, l * z], 0.026, 0.024, 8)); }
  placaEsc.push(tubo([X(5.75), 0.62 + Y0, 0], [X(5.82), 1.12 + Y0, 0], 0.012, 0.006, 5));
  const zp = 4.2; placaEsc.push(tubo([X(3.35), yAla(zp) - 0.05, zp], [X(3.35), yAla(zp) - 0.24, zp], 0.012, 0.012, 5), tubo([X(3.4), yAla(zp) - 0.24, zp], [X(2.95), yAla(zp) - 0.24, zp], 0.013, 0.009, 6));
  pon(unir(placaEsc), M.oscuro);

  // Cabina: bañera, asiento, tablero, piloto
  const ban = [caja(X(4.2), 0.585 + Y0, 0, 1.75, 0.09, 0.34), caja(X(3.36), 0.70 + Y0, 0, 0.20, 0.18, 0.36)];
  pon(unir(ban), M.oscuro);
  pon(unir([caja(X(4.62), 0.78 + Y0, 0, 0.07, 0.50, 0.38), caja(X(4.60), 1.02 + Y0, 0, 0.06, 0.16, 0.22), caja(X(5.0), 0.66 + Y0, 0, 0.55, 0.12, 0.36)]), M.interior);
  const piloto = new THREE.Group(); piloto.position.set(X(4.36), 0.66 + Y0, 0); raiz.add(piloto);
  const torso = new THREE.CapsuleGeometry(0.155, 0.14, 4, 12); torso.scale(0.8, 1, 1.25);
  pon(torso, M.tela, piloto);
  pon(unir([tubo([0.0, 0.10, 0.19], [0.24, -0.06, 0.16], 0.05, 0.042, 7), tubo([0.0, 0.10, -0.19], [0.24, -0.06, -0.16], 0.05, 0.042, 7)]), M.tela, piloto);
  const cabeza = new THREE.Group(); cabeza.position.set(0.015, 0.255, 0); piloto.add(cabeza);
  const casco = new THREE.SphereGeometry(0.108, 16, 12); casco.scale(1.08, 1.12, 0.92); casco.translate(0, 0.08, 0);
  pon(unir([casco, tubo([0, 0.07, 0.088], [0, 0.07, 0.115], 0.045, 0.04, 10), tubo([0, 0.07, -0.088], [0, 0.07, -0.115], 0.045, 0.04, 10)]), M.cuero, cabeza);
  const cara = new THREE.SphereGeometry(0.07, 10, 8); cara.scale(0.9, 1, 0.9); cara.translate(0.058, 0.045, 0);
  pon(cara, new THREE.MeshStandardMaterial({ color: 0xb98362, roughness: 0.7 }), cabeza);
  pon(unir([tubo([0.10, 0.10, 0.034], [0.126, 0.10, 0.036], 0.034, 0.03, 10), tubo([0.10, 0.10, -0.034], [0.126, 0.10, -0.036], 0.034, 0.03, 10)]), M.cromo, cabeza);
  pon(unir([caja(0.115, 0.015, 0, 0.05, 0.075, 0.075)]), M.oscuro, cabeza);
  partes.cabeza = cabeza;
  pon(marcos(), M.metal);
  const est2 = []; for (let s = 3.02; s < 5.63; s += 0.09) est2.push(s); est2.push(5.64);
  const vid = pon(malla(est2.map((s) => anilloVidrio(s)), { cerrado: false }), M.vidrio, raiz, false); vid.renderOrder = 5;

  // Hélice
  const hel = new THREE.Group(); hel.position.set(X(0) , Y0, 0); raiz.add(hel);
  pon(cono(), M.pintura, hel);
  const palas = new THREE.Group(); palas.position.x = -0.40; hel.add(palas);
  const gp = pala();
  partes.palas = [];
  for (let i = 0; i < 4; i++) { const o = pon(gp, M.pala, palas); o.rotation.x = (i * Math.PI) / 2; partes.palas.push(o); }
  partes.helice = hel; partes.palasGrupo = palas; partes.materialPala = M.pala;

  // Tren principal: se pliega hacia adentro girando sobre un eje longitudinal
  const RP = rueda(0.343, 0.21);
  for (const l of [1, -1]) {
    const piv = new THREE.Group(); const z = 1.80; piv.position.set(X(2.68), yAla(z) - 0.02, l * z); raiz.add(piv);
    pon(unir([tubo([0, 0.08, 0], [0.02, -0.52, 0], 0.055, 0.055, 12), tubo([0.02, -0.30, 0], [-0.24, 0.02, 0], 0.022, 0.022, 7)]), M.metal, piv);
    const movilG = new THREE.Group(); piv.add(movilG);
    pon(unir([tubo([0.02, -0.40, 0], [0.03, -0.98, 0], 0.036, 0.036, 12)]), M.cromo, movilG);
    pon(unir([tubo([0.03, -0.96, 0], [0.03, -1.13, 0], 0.045, 0.040, 10), tubo([0.03, -1.13, 0.02 * l], [0.03, -1.13, -0.20 * l], 0.034, 0.034, 10), tubo([-0.045, -0.50, 0], [-0.13, -0.70, 0], 0.017, 0.017, 6), tubo([-0.13, -0.70, 0], [-0.03, -0.94, 0], 0.017, 0.017, 6)]), M.metal, movilG);
    const w = new THREE.Group(); w.position.set(0.03, -1.13, -0.13 * l); movilG.add(w);
    pon(RP.goma, M.goma, w); pon(RP.llanta, M.metal, w);
    // Tapa que acompaña la pata
    const tapa = malla([[-0.02, 0.23], [-0.45, 0.24], [-0.80, 0.20], [-0.98, 0.15]].map(([y, a]) => [[a * 0.9, y, 0.075 * l], [a * 0.3, y, 0.10 * l], [-a * 0.4, y, 0.10 * l], [-a, y, 0.075 * l]]), { cerrado: false });
    const mt = M.metal.clone(); mt.side = THREE.DoubleSide; pon(tapa, mt, piv);
    // Compuerta interior
    const comp = new THREE.Group(); comp.position.set(X(2.75), yAla(0.2) - 0.17, l * 0.06); raiz.add(comp);
    const gc = malla([[0.36, 0], [0.34, 0.5], [0.22, 0.78]].map(([a, d]) => [[a, 0, d * l], [0, -0.012, d * l], [-a, 0, d * l]]), { cerrado: false }); pon(gc, mt, comp);
    partes.trenes.push({ piv, movil: movilG, rueda: w, lado: l, comp });
  }
  // Rueda de cola
  const RC = rueda(0.16, 0.13), pc = new THREE.Group(); pc.position.set(X(7.80), -0.28 + Y0, 0); raiz.add(pc);
  const mc = new THREE.Group(); pc.add(mc);
  pon(unir([tubo([0, 0.1, 0], [-0.10, -0.22, 0.0], 0.034, 0.03, 9), tubo([-0.10, -0.20, 0.085], [-0.18, -0.39, 0.085], 0.018, 0.018, 7), tubo([-0.10, -0.20, -0.085], [-0.18, -0.39, -0.085], 0.018, 0.018, 7), tubo([-0.10, -0.2, 0.09], [-0.10, -0.2, -0.09], 0.02, 0.02, 7)]), M.metal, mc);
  const wc = new THREE.Group(); wc.position.set(-0.18, -0.39, 0); mc.add(wc); pon(RC.goma, M.goma, wc); pon(RC.llanta, M.metal, wc);
  partes.cola = { piv: pc, movil: mc, rueda: wc };

  // Luces de navegación
  const luz = (c, p) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6).scale(2.2, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: c })); o.position.set(...p); raiz.add(o); return o; };
  const zl = 5.62, xl = X(3.35);
  partes.luces = [luz(0x30ff60, [xl, yAla(zl), zl]), luz(0xff3020, [xl, yAla(zl), -zl]), luz(0xffffff, [X(9.84), 0.6 + Y0, 0])];

  return new ModeloP51(raiz, partes, M);
}

class ModeloP51 {
  constructor(raiz, partes, materiales) { this.raiz = raiz; this.p = partes; this.M = materiales; this._q = new THREE.Quaternion(); this.cab = 0; }
  // Pone cada parte móvil como manda la física.
  actualizar(a, dt = 0.016) {
    const p = this.p;
    p.flaps.forEach(({ o, eje }) => { o.quaternion.setFromAxisAngle(eje, rad(a.flaps)); });
    p.alerones.forEach(({ o, eje, lado }) => { o.quaternion.setFromAxisAngle(eje, -lado * a.aleron * rad(14)); });
    p.elevador.rotation.z = -a.elevador;
    const t = a.tren;
    const giro = 1 - lim((t - 0.15) / 0.70, 0, 1), comp = lim(t < 0.5 ? t / 0.15 : 1 - (t - 0.85) / 0.15, 0, 1);
    p.trenes.forEach((r) => {
      r.piv.visible = !a.roto?.tren;
      const g = giro * giro * (3 - 2 * giro);
      r.piv.rotation.x = r.lado * g * rad(91);
      r.movil.position.y = a.rueda ? a.rueda.principal.c : 0;
      r.rueda.rotation.z = -(a.rueda ? a.rueda.principal.ang : 0) ;
      r.comp.rotation.x = r.lado * comp * rad(80);
    });
    const c = p.cola; c.piv.visible = !a.roto?.tren;
    c.piv.rotation.z = -giro * rad(105); c.movil.position.y = a.rueda ? a.rueda.cola.c : 0; c.rueda.rotation.z = -(a.rueda ? a.rueda.cola.ang : 0);
    p.helice.rotation.x = a.anguloHelice || 0;
    // El piloto acusa las G
    const obj = lim(((a.nz ?? 1) - 1) * -0.012, -0.075, 0.05); this.cab += (obj - this.cab) * Math.min(1, dt * 8);
    p.cabeza.position.y = 0.255 + this.cab; p.cabeza.rotation.z = this.cab * 4 + (a.mando ? a.mando.cabeceo * 0.12 : 0);
  }
}

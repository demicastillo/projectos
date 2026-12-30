// Utilidades para armar superficies a partir de secciones (loft) y perfiles alares.
import * as THREE from 'three';

export const rad = THREE.MathUtils.degToRad;
export const mezcla = (a, b, t) => a + (b - a) * t;
export const lim = (v, a, b) => Math.min(b, Math.max(a, v));

// Interpolación suave (Catmull-Rom monótona simple) de una tabla [s, v1, v2, ...]
export function curva(tabla) {
  const n = tabla[0].length - 1;
  return (s) => {
    let i = 0;
    while (i < tabla.length - 2 && s > tabla[i + 1][0]) i++;
    const p1 = tabla[i], p2 = tabla[i + 1], p0 = tabla[Math.max(0, i - 1)], p3 = tabla[Math.min(tabla.length - 1, i + 2)];
    const h = p2[0] - p1[0], t = lim((s - p1[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    const out = [];
    for (let k = 1; k <= n; k++) {
      const m1 = p2[0] === p0[0] ? 0 : ((p2[k] - p0[k]) / (p2[0] - p0[0])) * h;
      const m2 = p3[0] === p1[0] ? 0 : ((p3[k] - p1[k]) / (p3[0] - p1[0])) * h;
      out.push((2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2);
    }
    return out;
  };
}

// Junta anillos de puntos en una malla. anillos: [[ [x,y,z], ... ], ...]; uv(p, i, j) → [u, v]
export function malla(anillos, { cerrado = true, uv = null, tapaInicio = false, tapaFin = false, adentro = false } = {}) {
  const pos = [], uvs = [], idx = [];
  const m = anillos[0].length;
  anillos.forEach((an, i) => an.forEach((p, j) => { pos.push(p[0], p[1], p[2]); const t = uv ? uv(p, i, j) : [j / (m - 1), i / (anillos.length - 1)]; uvs.push(t[0], t[1]); }));
  const cara = (a, b, c) => idx.push(a, b, c);
  for (let i = 0; i < anillos.length - 1; i++) for (let j = 0; j < (cerrado ? m : m - 1); j++) {
    const k = (j + 1) % m, a = i * m + j, b = i * m + k, c = (i + 1) * m + j, d = (i + 1) * m + k;
    cara(a, c, b); cara(b, c, d);
  }
  const tapa = (i, alReves) => {
    const an = anillos[i], c = [0, 0, 0]; c.m = an[0].m;
    an.forEach((p) => { c[0] += p[0] / m; c[1] += p[1] / m; c[2] += p[2] / m; });
    const base = pos.length / 3;
    [c, ...an].forEach((p) => { pos.push(...p); const t = uv ? uv(p, i, 0) : [0.5, 0.5]; uvs.push(t[0], t[1]); });
    for (let j = 0; j < m; j++) { const a = base + 1 + j, b = base + 1 + ((j + 1) % m); alReves ? cara(base, b, a) : cara(base, a, b); }
  };
  if (tapaInicio) tapa(0, false);
  if (tapaFin) tapa(anillos.length - 1, true);
  // Orientación automática: las caras miran hacia afuera del centro (o hacia adentro si es un hueco).
  const c = [0, 0, 0]; for (let i = 0; i < pos.length; i++) c[i % 3] += (pos[i] * 3) / pos.length;
  let suma = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, d] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], v = (k) => [pos[k] - c[0], pos[k + 1] - c[1], pos[k + 2] - c[2]];
    const A = v(a), B = v(b), D = v(d);
    suma += A[0] * (B[1] * D[2] - B[2] * D[1]) + A[1] * (B[2] * D[0] - B[0] * D[2]) + A[2] * (B[0] * D[1] - B[1] * D[0]);
  }
  if (suma < 0 !== adentro) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Suaviza las normales en costuras: promedia vértices que ocupan el mismo lugar.
export function soldarNormales(g, anguloMax = 60) {
  const p = g.attributes.position, n = g.attributes.normal, mapa = new Map(), c = Math.cos(rad(anguloMax));
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    (mapa.get(k) || mapa.set(k, []).get(k)).push(i);
  }
  const copia = n.array.slice();
  for (const l of mapa.values()) if (l.length > 1) for (const i of l) {
    let x = 0, y = 0, z = 0;
    for (const j of l) {
      const d = copia[i * 3] * copia[j * 3] + copia[i * 3 + 1] * copia[j * 3 + 1] + copia[i * 3 + 2] * copia[j * 3 + 2];
      if (d > c) { x += copia[j * 3]; y += copia[j * 3 + 1]; z += copia[j * 3 + 2]; }
    }
    const L = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / L, y / L, z / L);
  }
  return g;
}

// Une geometrías indexadas (posición, normal, uv).
export function unir(lista) {
  let nv = 0, ni = 0;
  lista = lista.map((g) => (g.index ? g : conIndice(g)));
  for (const g of lista) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  let a = 0, b = 0;
  for (const g of lista) {
    P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, a * 2);
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[b + i] = ix[i] + a;
    a += g.attributes.position.count; b += ix.length;
  }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.BufferAttribute(N, 3)); s.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  s.setIndex(new THREE.BufferAttribute(I, 1));
  return s;
}
function conIndice(g) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); return g; }

export function espejoZ(g) {
  const e = g.clone(), p = e.attributes.position, n = e.attributes.normal, ix = e.index.array;
  for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); }
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return e;
}

// Perfil tipo laminar: espesor máximo cerca del 40 % de la cuerda y algo de curvatura.
export function perfil(x, esp, camber = 0.012) {
  const t = 5 * esp * (0.2969 * Math.sqrt(x) - 0.13 * x - 0.23 * x * x + 0.10 * x ** 3 - 0.0352 * x ** 4) * 0.94;
  const c = 4 * camber * x * (1 - x);
  return [c + Math.max(t, 0), c - Math.max(t, 0)];
}
// Contorno del perfil entre dos fracciones de cuerda; devuelve [x, y, arriba?] recorriendo extradós → borde de ataque → intradós.
export function contorno(esp, n, x0 = 0, x1 = 1, redondeoNariz = false) {
  const arriba = [], abajo = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * (1 - Math.cos((t * Math.PI) / 2)) ;
    let [a, b] = perfil(x, esp);
    if (redondeoNariz) { const k = Math.sqrt(lim((x - x0) / ((x1 - x0) * 0.18), 0, 1)); const m = (a + b) / 2; a = m + (a - m) * k; b = m + (b - m) * k; }
    arriba.push([x, a, 1]); abajo.push([x, b, 0]);
  }
  return [...arriba.reverse(), ...abajo.slice(1)];
}

export function tubo(a, b, r1, r2 = r1, seg = 10) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r2, r1, d.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
export function caja(x, y, z, w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }

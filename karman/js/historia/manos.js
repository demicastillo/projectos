// Trabajo de taller: agarrar una pieza, llevarla a su lugar, moverla y ver qué hace.
import { THREE, lim, dedos, enPlano, rayo } from './comun.js';
const V = (...p) => new THREE.Vector3(...p);
// La tela que tapa el avión: cae sobre lo que hay abajo
export function lona(raiz, largo = 13.4, ancho = 13.2) {
  const N = 124, M = 118, H = new Float32Array(N * M), O = new Float32Array(N * M).fill(.02), X = (i) => (i / (N - 1) - .55) * largo, Z = (j) => (j / (M - 1) - .5) * ancho;
  // La forma de lo que hay abajo, medida sobre el avión de verdad
  const inv = new THREE.Matrix4().copy(raiz.parent.matrixWorld).invert(), m4 = new THREE.Matrix4(), P = [V(), V(), V()], q = V(); raiz.parent.updateWorldMatrix(true, true); inv.copy(raiz.parent.matrixWorld).invert();
  const pone = (v) => { const i = Math.round((v.x / largo + .55) * (N - 1)), j = Math.round((v.z / ancho + .5) * (M - 1)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const I = i + a, J = j + b; if (I > 0 && J > 0 && I < N - 1 && J < M - 1) O[J * N + I] = Math.max(O[J * N + I], v.y + .03); } };
  raiz.traverseVisible((o) => { if (!o.isMesh || o.material.transparent) return; const p = o.geometry.attributes.position, x = o.geometry.index, n = x ? x.count : p.count; m4.multiplyMatrices(inv, o.matrixWorld); for (let t = 0; t < n; t += 3) { for (let k = 0; k < 3; k++) P[k].fromBufferAttribute(p, x ? x.getX(t + k) : t + k).applyMatrix4(m4); const l = Math.max(P[0].distanceTo(P[1]), P[1].distanceTo(P[2]), P[2].distanceTo(P[0])), S = Math.min(40, Math.ceil(l / .1)); for (let a = 0; a <= S; a++) for (let b = 0; b <= S - a; b++) pone(q.copy(P[0]).multiplyScalar(1 - (a + b) / S).addScaledVector(P[1], a / S).addScaledVector(P[2], b / S)); } });
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) H[j * N + i] = O[j * N + i];
  for (let k = 0; k < 60; k++) for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i, m = (H[q - 1] + H[q + 1] + H[q - N] + H[q + N]) / 4 - .035; H[q] = Math.max(O[q], m); }
  const g = new THREE.PlaneGeometry(1, 1, N - 1, M - 1), p = g.attributes.position; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = j * N + i, i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(M - 1, j + 1), sx = (H[j * N + i1] - H[j * N + i0]) / (X(i1) - X(i0)), sz = (H[j1 * N + i] - H[j0 * N + i]) / (Z(j1) - Z(j0)), pend = Math.min(1, Math.hypot(sx, sz) / 2.2), cae = Math.abs(sz) > Math.abs(sx) ? i : j, f = Math.sin(cae * 2.3 + Math.sin(cae * .7) * 2) * .085 * pend + Math.sin(i * .9 + j * .6) * .012; p.setXYZ(q, X(i) + (Math.abs(sx) > Math.abs(sz) ? f : 0), H[q] + .05 + Math.abs(f) * .3, Z(j) + (Math.abs(sz) >= Math.abs(sx) ? f : 0)); } g.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8f8f68'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? '#2f331f1c' : '#e8e4b81c'; x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 40, 1 + Math.random() * 6); } x.fillStyle = '#3a3c2690'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64, 256, 1.4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .97, side: THREE.DoubleSide, envMapIntensity: 1.2 })); return o;
}
// Un par de manos: lo que se agarra y lo que hace
export class Manos {
  constructor(H, S, D) { this.H = H; this.S = S; this.D = D; this.f = null; this.capa = dedos(H, S.cont, { abajo: (p, i) => this.f?.abajo?.(p, i), mueve: (p, i) => this.f?.mueve?.(p, i), arriba: (p, i) => this.f?.arriba?.(p, i) }); S.cont.prepend(this.capa); }
  // Arrastrar hacia un lado hasta completar
  tirar({ texto, largo = 260, paso, dir = null }) { return new Promise((ok) => { let u = 0, id = null; this.D.guia(texto); this.f = { abajo: (p, i) => { id = i; }, mueve: (p, i) => { if (i !== id) return; const d = dir ? p.dx * dir[0] + p.dy * dir[1] : Math.hypot(p.dx, p.dy); u = lim(u + d / largo, 0, 1); paso(u); if (u >= 1) { this.f = null; this.D.guia(''); ok(); } } }; }); }
  // Llevar una pieza hasta donde va. destino: malla ya puesta en el avión; se ve en transparente hasta que encaja
  poner(malla, texto, { lejos = 1.15, giro = null, cerca = 58 } = {}) {
    return new Promise((ok) => {
      const han = this.H.k.han(), S = this.S, D = this.D; malla.updateWorldMatrix(true, false); malla.geometry.computeBoundingSphere(); const cen = malla.geometry.boundingSphere.center.clone(), dest = cen.clone().applyMatrix4(malla.matrixWorld), q0 = new THREE.Quaternion(), esc = V(); malla.matrixWorld.decompose(V(), q0, esc); const suya = malla.material;
      const fant = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .4, depthWrite: false }), pieza = new THREE.Mesh(malla.geometry, suya), g = new THREE.Group(); pieza.position.copy(cen).negate(); g.add(pieza); g.scale.copy(esc); S.g.add(g); malla.material = fant; malla.visible = true; const q1 = q0.clone(); if (giro) q1.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)));
      const c = han.c, base = () => { const w = c.getWorldDirection(V()), d = dest.distanceTo(c.position) * .82, u = V(0, 1, 0).applyQuaternion(c.quaternion), r = V(1, 0, 0).applyQuaternion(c.quaternion); return c.position.clone().addScaledVector(w, d).addScaledVector(u, -d * .22).addScaledVector(r, -d * .33 * lejos); };
      let pos = null, id = null, listo = 0; const pant = (v) => han.enPantalla([v.x, v.y, v.z]); D.guia(texto); this.H.k.son.golpe(.12, 160);
      this.f = { abajo: (p, i) => { if (!pos) return; id = i; }, mueve: (p, i) => { if (i !== id || listo || !pos) return; const a = enPlano(han, { x: p.x - p.dx, y: p.y - p.dy }, pos), b = enPlano(han, p, pos); pos.add(b.sub(a)); }, arriba: (p, i) => { if (i === id) id = null; } };
      S.tarea = (dt, t) => {
        if (S.tw) return; pos ||= base(); const [x, y] = pant(pos), [X, Y] = pant(dest); this.falta = [[x, y], [X, Y]]; const d = Math.hypot(x - X, y - Y), k = lim(1 - d / 260, 0, 1); fant.opacity = .22 + .2 * Math.sin(t * 4) ** 2 + k * .2; g.position.copy(pos).lerp(dest, k * k * (listo ? 1 : .55)); g.quaternion.slerpQuaternions(q1, q0, Math.max(k * k, listo)); if (id === null) g.position.y += Math.sin(t * 1.4) * .01;
        if (!listo && d < cerca) { listo = .001; this.H.k.son.golpe(.45, 120); this.H.k.son.llave(); navigator.vibrate?.(30); } if (listo) { listo += dt * 5; pos.lerp(dest, Math.min(1, dt * 14)); g.position.copy(pos); if (listo >= 1.6) { malla.material = suya; S.g.remove(g); fant.dispose(); this.f = null; S.tarea = null; D.guia(''); ok(); } }
      };
    });
  }
  // Mover algo ya puesto y ver qué hace. mide(p): cambia algo y devuelve cuánto se movió
  probar(texto, mueve, seg = 2.6) { return new Promise((ok) => { let m = 0; this.D.guia(texto); this.f = { mueve: (p) => { mueve(p); m += Math.hypot(p.dx, p.dy) / 260; if (m > seg) { this.f = null; this.D.guia(''); ok(); } } }; }); }
}
export { rayo };

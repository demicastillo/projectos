// Un avión que se ve: modelo, hélices girando, fuego de escapes, toberas. Sirve para el propio, los enemigos y los fantasmas.
import * as THREE from 'three';
import { U } from './mundo/cielo.js';
import { crearModelo } from './modelos/flota.js';
const EZ = new THREE.Vector3(0, 0, 1), EX = new THREE.Vector3(1, 0, 0), EY = new THREE.Vector3(0, 1, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const VERT = 'varying vec2 v; void main(){ v = position.zy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FRAG = `uniform float uA, uG, uP, uR; uniform vec3 uColSol, uAmb; varying vec2 v; void main(){ float r = length(v) / uR, a = atan(v.y, v.x); if (r < .16) discard; float p = pow(abs(cos((a - uG) * uP * .5)), 14.); float punta = smoothstep(.93, .95, r) * smoothstep(1., .98, r); float f = mix(.20, .11, r) + p * .20; vec3 c = mix(vec3(.02), vec3(.75, .45, .03), punta) * (uColSol * .10 + uAmb); c += uColSol * .012 * pow(abs(cos(a - .8)), 24.); gl_FragColor = vec4(c, (f + punta * .12) * uA * smoothstep(1., .976, r));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const LLAMA = { v: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  f: `uniform float uT, uK, uC; varying vec3 q; float h(float n){ return fract(sin(n) * 43758.5); } float r(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
  void main(){ float l = -q.x; float n = r(l * 7. - uT * 60.) * .5 + r(l * 17. - uT * 110.) * .3; float d = .6 + .4 * cos(l * 22.) * exp(-l * 1.6); vec3 c = mix(vec3(1., .72, .42), vec3(1., .32, .10), smoothstep(.0, .75, l)); c = mix(c, vec3(.55, .7, 1.), uC * (1. - l)); gl_FragColor = vec4(c * uK * 2.6 * (1. - smoothstep(.12, 1., l + n * .28)) * d, 1.); }` };

export class Nave {
  constructor(escena, modelo, tex) {
    this.s = escena; this.m = modelo; const p = modelo.p; modelo.raiz.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.fog = false; }); escena.add(modelo.raiz);
    if (!p.discos) { p.discos = [{ x: p.helice.position.x - 0.4, y: p.helice.position.y, z: 0, r: 1.7, palas: 4 }]; p.helices = [{ palas: p.palasGrupo, rel: 0.479 }]; }
    this.discos = p.discos.map((d, i) => { const g = new THREE.CircleGeometry(d.r, 48); g.rotateY(Math.PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uG: { value: 0 }, uP: { value: d.palas }, uR: { value: d.r }, uColSol: U.uColSol, uAmb: { value: new THREE.Vector3() } }, vertexShader: VERT, fragmentShader: FRAG }); const o = new THREE.Mesh(g, m); o.position.set(d.x, d.y, d.z); o.renderOrder = 4; o.userData.disco = 1; modelo.raiz.add(o); return { o, m, h: p.helices[i] }; });
    this.llamas = (p.toberas || []).map((b) => { const g = new THREE.CylinderGeometry(b.r * 1.15, b.r * 0.15, 1, 18, 8, true); g.rotateZ(-Math.PI / 2); g.translate(-0.5, 0, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uC: { value: p.cohete ? 0 : 1 } }, vertexShader: LLAMA.v, fragmentShader: LLAMA.f }); const o = new THREE.Mesh(g, m); o.position.set(b.x, b.y, b.z); o.renderOrder = 5; o.userData.disco = 1; modelo.raiz.add(o); return { o, m, b }; });
    if (tex && modelo.p.palas) this.escapes(tex);
  }
  escapes(tex) { // seis bocas por lado del Merlin
    const g = new THREE.BufferGeometry(), pos = [], uv = [], ix = []; let b = 0;
    for (const l of [1, -1]) for (let i = 0; i < 6; i++) { const x = 3.2 - (1.16 + i * 0.235) - 0.14, z = l * (0.47 + i * 0.004), y = 0.36; for (const [dx, dy, u, v] of [[0.04, -.045, 1, 0], [-0.40, -.07, 0, 0], [-0.40, .06, 0, 1], [0.04, .045, 1, 1]]) { pos.push(x + dx, y + dy, z + (dx < 0 ? l * 0.05 : 0)); uv.push(u * .5, v * .5); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); b += 4; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.matLlama = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, color: 0x000000 }); const o = new THREE.Mesh(g, this.matLlama); o.renderOrder = 5; o.userData.disco = 1; this.m.raiz.add(o);
  }
  // Transparente, como una foto vieja: los vuelos anotados de otros
  fantasma(color = 0xe9dcb8) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, fog: false }); this.m.raiz.traverse((o) => { if (o.isMesh && !o.userData.disco) { o.material = m; o.castShadow = o.receiveShadow = false; } }); this.discos.forEach((d) => { d.o.visible = false; d.h = null; }); this.esFantasma = true; return this; }
  ubicar(a) { const r = this.m.raiz; r.position.set(a.x, a.y, a.z || 0); if (a.giro) { const G = a.giro; q1.setFromAxisAngle(EY, (G.dir > 0 ? 0 : Math.PI) + G.psi); q2.setFromAxisAngle(EZ, G.alfa || 0); q1.multiply(q2); q2.setFromAxisAngle(EX, -G.banco); r.quaternion.copy(q1).multiply(q2); return; } q1.setFromAxisAngle(EZ, a.theta); q2.setFromAxisAngle(EX, a.phi || 0); r.quaternion.copy(q1).multiply(q2); }
  dibujar(a, dt, t, amb, oscuro) {
    this.ubicar(a); this.m.raiz.visible = !a.estrellado; this.m.actualizar(a, dt); if (this.esFantasma) return;
    for (const d of this.discos) { const giro = (a.rpm || 0) * (d.h?.rel || 0.5), k = THREE.MathUtils.smoothstep(giro, 140, 420); d.h.palas.visible = k < 0.98 && !a.roto?.helice; d.o.visible = k > 0.02 && !a.roto?.helice; const u = d.m.uniforms; u.uA.value = k; u.uG.value = t * 7; if (amb) u.uAmb.value.set(...amb); }
    for (const l of this.llamas) { const k = a.d?.tipoMotor === 'cohete' || a.d?.id === 'tero' ? a.potencia : Math.max(0, (a.potencia || 0) - 0.55) * 0.35, vac = Math.min(1, Math.max(0, a.y) / 45000); l.o.visible = k > 0.02; if (l.o.visible) { const coh = this.m.p.cohete; l.o.scale.set((coh ? 5.5 + vac * 5 : 1.6) * (0.55 + 0.5 * k) * (0.94 + Math.random() * 0.12), (coh ? 1 + vac * 2.6 : 1), (coh ? 1 + vac * 2.6 : 1)); l.m.uniforms.uK.value = k * (coh ? 1 - vac * 0.45 : oscuro ? 1 : 0.4); l.m.uniforms.uT.value = t % 100; } }
    if (this.matLlama) { const f = a.kW > 30 ? (0.10 + 0.5 * Math.max(0, a.potencia - 0.5)) * (0.7 + 0.5 * Math.random()) * (oscuro ? 1.8 : 0.5) : 0; this.matLlama.color.setRGB(f, f * 0.42, f * 0.55); }
  }
  quitar(soltar = true) { this.s.remove(this.m.raiz); if (soltar && this.m.soltar) this.m.soltar(); }
}
export const naveDe = (escena, id) => { const m = crearModelo(id); return new Nave(escena, m); };

// Una explosión muy grande: destello, bola de fuego, onda que corre por el piso, nube de condensación y un hongo que queda.
// Tamaños y tiempos de las fórmulas publicadas (Glasstone y Dolan; presión de la onda: Kinney y Graham).
import * as THREE from 'three';
import { U, GLSL_AIRE } from './cielo.js';
import { suelo, AGUA } from './relieve.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, PI2 = Math.PI * 2;

// Presión de la onda, en kilopascales, a tantos metros de una carga de kt kilotones
export function presion(d, kt) { const Z = Math.max(0.1, d) / Math.cbrt(kt * 1e6); return 101.3 * 808 * (1 + (Z / 4.5) ** 2) / Math.sqrt((1 + (Z / 0.048) ** 2) * (1 + (Z / 0.32) ** 2) * (1 + (Z / 1.35) ** 2)); }
// Dónde va la onda a los t segundos: arranca mucho más rápida que el sonido y termina a 340 m/s
export const frente = (t, kt) => 340 * t + 260 * Math.cbrt(kt / 20) * (1 - Math.exp(-t * 2.2)) * 2.2;

const N = 380, CAPA = 190, TALLO = 120;
export class Hongo {
  constructor(escena, tex) {
    this.s = escena; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.P = at('iP', 4); this.C = at('iC', 4); this.M = at('iN', 4);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, tHumo: { value: tex }, uAmb: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: `${GLSL_AIRE} attribute vec4 iP, iC, iN; varying vec2 vUv, vQ; varying vec4 vC; varying vec3 vN, vT, vL; varying float vR;
        void main(){ float c = cos(iN.w), s = sin(iN.w); vec2 q = mat2(c, s, -s, c) * position.xy; vec4 m = viewMatrix * vec4(iP.xyz, 1.); m.xy += q * iP.w; gl_Position = projectionMatrix * m; vQ = q * 2.; float k = floor(mod(iN.w * 7.3, 4.)); vUv = (position.xy * .96 + .5 + vec2(mod(k, 2.), floor(k / 2.))) * .5;
          vC = iC; vN = iN.xyz; aireEntre(iP.xyz - cameraPosition, cameraPosition.y, vT, vL); }`,
      fragmentShader: `uniform sampler2D tHumo; uniform vec3 uColSol, uAmb, uSol; varying vec2 vUv, vQ; varying vec4 vC; varying vec3 vN, vT, vL;
        void main(){ vec4 t = texture2D(tHumo, vUv); float a = smoothstep(.02, .55, t.a) * vC.a; if (a < .004) discard; vec3 dx = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), dy = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));
          vec3 n = normalize(vN * 1.1 + (dx * vQ.x + dy * vQ.y) * .75 + (t.r - .5) * .5); float l = dot(n, uSol) * .5 + .5; l = l * l * (.45 + t.r * .75);
          vec3 base = mix(vec3(.33, .27, .21), vec3(.80, .78, .75), vC.g); vec3 c = base * (uColSol * l * .23 + uAmb * (.42 + .40 * n.y) * (.55 + .5 * t.r)); float h = vC.r; vec3 fuego = mix(vec3(.9, .10, .01), vec3(5.5, 3.2, 1.2), clamp(h * 1.15 - .15, 0., 1.)) * h * (.35 + 1.1 * t.r * t.r); c = c * (1. - h * .6) + fuego;
          c = c * vT + vL; gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` });
    this.o = new THREE.Mesh(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 4;
    const esfera = new THREE.SphereGeometry(1, 48, 32);
    this.bola = new THREE.Mesh(esfera, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tRuido: { value: U.tRuido.value }, uT: { value: 0 }, uK: { value: 1 } }, vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform sampler2D tRuido; uniform float uT, uK; varying vec3 vN, vV, vP; void main(){ float f = max(dot(vN, vV), 0.); float r = texture2D(tRuido, vP.xy * .35 + uT * .01).r * .6 + texture2D(tRuido, vP.zy * .8 - uT * .013).r * .4; float frio = smoothstep(.3, 4., uT); vec3 c = mix(vec3(14., 13., 11.), mix(vec3(4., .7, .05), vec3(9., 4.5, 1.2), r), frio); gl_FragColor = vec4(c * pow(f, mix(.35, 1.4, frio)) * uK * mix(1., .35 + r, frio), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; vec4 m = modelViewMatrix * vec4(0., 0., 0., 1.); m.xy += position.xy * modelMatrix[0][0]; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 v; uniform float uK; void main(){ float r = length(v); float k = exp(-r * r * 7.) * .9 + exp(-r * 5.) * .5; gl_FragColor = vec4(vec3(1., .78, .5) * k * uK * smoothstep(1., .7, r), 1.); }' }));
    // Nube de condensación: una cáscara blanca detrás de la onda, que aparece y se borra
    this.vapor = new THREE.Mesh(esfera, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uK: { value: 0 } }, vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform sampler2D tRuido; uniform float uK; uniform vec3 uColSol, uSol; varying vec3 vN, vV, vP; void main(){ float f = 1. - abs(dot(vN, vV)); float r = texture2D(tRuido, vP.xy * vec2(.5, 2.2)).r; float a = pow(f, 2.2) * uK * smoothstep(.2, .7, r + f * .5) * smoothstep(-.02, .12, vP.y); gl_FragColor = vec4(vec3(dot(uColSol, vec3(.33)) * .2 + .35), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    // La onda en el piso: un anillo de polvo que se aleja
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 96, 3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uK: { value: 0 } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tRuido; uniform float uK; uniform vec3 uColSol; varying vec3 vP; void main(){ float r = length(vP.xz); float b = smoothstep(.86, .985, r) * smoothstep(1., .99, r); float n = texture2D(tRuido, vP.xz * 6.).r; gl_FragColor = vec4(vec3(1., .93, .84) * (dot(uColSol, vec3(.33)) * .17 + .1), b * uK * (.5 + n)); }' }));
    for (const m of [this.halo, this.bola, this.vapor, this.anillo]) { m.frustumCulled = false; m.renderOrder = 5; } this.anillo.renderOrder = 2;
    this.todo = [this.o, this.halo, this.bola, this.vapor, this.anillo]; this.L = []; let r = 7; const az = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < N; i++) this.L.push({ k: i < CAPA ? 0 : i < CAPA + TALLO ? 1 : 2, a: az() * PI2, f: az() * PI2, u: az(), v: az(), w: az(), r: az() * 50, p: new Float32Array(12) });
  }
  poner(x, y, z, kt) { this.x = x; this.y = y; this.z = z; this.kt = kt; this.t = 0; this.Rf = 54 * kt ** 0.4; this.H = 2500 * kt ** 0.45; this.piso = Math.max(suelo(x), AGUA); if (!this.o.parent) this.todo.forEach((o) => this.s.add(o)); this.activo = true; }
  quitar() { this.todo.forEach((o) => this.s.remove(o)); this.activo = false; }
  dispose() { this.quitar(); }
  // Altura de la cabeza y radio total a los t segundos
  get alto() { return this.y + (this.H - this.y) * (1 - Math.exp(-this.t / 95)) * (1 - 0.25 * Math.exp(-this.t / 8)); }
  get radio() { return this.Rf * 0.8 + this.H * 0.27 * (1 - Math.exp(-this.t / 80)); }
  actualizar(dt, cam, ambiente, viento) {
    if (!this.activo) return; this.t = this.ta ?? this.t + dt; const t = this.t, X = this.x += viento * 0.5 * dt * suave(20, 60, t), y = this.alto, R = this.radio, tubo = R * 0.42, ring = R - tubo, Rf = this.Rf, calor = Math.exp(-t / (5 + this.kt * 0.05)), c = cam.position, gira = 1.7 * Math.exp(-t / 70);
    const crece = 1 - Math.exp(-t * 3.2), Rb = Rf * (0.35 + 0.65 * crece) * (1 + Math.min(1, t * 0.06)); this.bola.position.set(X, this.y + (y - this.y) * suave(0, 3, t), this.z); this.bola.scale.setScalar(Rb); this.bola.material.uniforms.uT.value = t; this.bola.material.uniforms.uK.value = 1 - suave(2.5, 8, t); this.bola.visible = t < 8;
    this.halo.position.copy(this.bola.position); this.halo.scale.setScalar(Rf * (16 - 6 * suave(0, 6, t))); this.halo.material.uniforms.uK.value = 2.6 * Math.exp(-t / 2.4) + 0.5 * Math.exp(-t / 12); this.halo.visible = t < 40;
    const F = frente(t, this.kt); this.vapor.position.set(X, this.piso, this.z); this.vapor.scale.setScalar(F * 0.93); this.vapor.material.uniforms.uK.value = 0.75 * suave(1.6, 3, t) * (1 - suave(4.5, 9, t)); this.vapor.visible = t > 1.5 && t < 9.2;
    this.anillo.position.set(X, this.piso + 6, this.z); this.anillo.scale.setScalar(F); this.anillo.material.uniforms.uK.value = 0.6 * (1 - suave(4, 22, t)); this.anillo.visible = t < 22;
    const sube = suave(1, 14, t), P = this.P.array, C = this.C.array, M = this.M.array; let n = 0;
    for (const q of this.L) {
      const p = q.p; let x, yy, z, nx, ny, nz, s, a, h, cl;
      if (q.k === 0) { q.f += gira * dt * (0.6 + q.w * 0.5); const rr = tubo * (0.55 + 0.45 * Math.sqrt(q.v)), cf = Math.cos(q.f), sf = Math.sin(q.f), ca = Math.cos(q.a), sa = Math.sin(q.a), lleno = q.u < 0.3 ? q.u * 2.4 : 1, W = (ring * lleno + rr * cf); x = X + ca * W; z = this.z + sa * W; yy = y + rr * sf * 0.78 + (1 - lleno) * tubo * 0.5; nx = ca * cf; ny = sf * 0.9 + 0.1; nz = sa * cf; s = tubo * (0.95 + q.w * 0.55); a = suave(0.7, 3, t) * 0.92; h = calor * (1.05 - q.w * 0.5) * (sf < 0 ? 1.15 : 0.85); cl = 0.35 + 0.6 * suave(5, 45, t) + (sf > 0 ? 0.12 : -0.1); }
      else if (q.k === 1) { q.u += dt * 0.02 * Math.exp(-t / 60); if (q.u > 1) q.u -= 1; const u = q.u, r0 = R * (0.19 + 0.10 * (1 - u) ** 3 + 0.08 * u ** 6) + Rf * 0.12; x = X + Math.cos(q.a + u * 2) * r0 * 0.7; z = this.z + Math.sin(q.a + u * 2) * r0 * 0.7; yy = this.piso + (y - this.piso) * u * sube; nx = Math.cos(q.a + u * 2); ny = 0; nz = Math.sin(q.a + u * 2); s = r0 * (1.5 + q.w * 0.8); a = suave(1.5, 6, t) * 0.92; h = calor * 0.55 * u * u; cl = 0.15 + 0.35 * u; }
      else { const W = Rf * 0.7 + this.H * 0.16 * (1 - Math.exp(-t / 14)) * (0.45 + 0.6 * q.v); x = X + Math.cos(q.a) * W; z = this.z + Math.sin(q.a) * W; s = this.H * 0.05 * (0.6 + q.w) * suave(0.5, 14, t) + 30; yy = this.piso + s * 0.22 + q.u * this.H * 0.02 * suave(3, 30, t); nx = Math.cos(q.a) * 0.6; ny = 0.7; nz = Math.sin(q.a) * 0.6; a = suave(1, 4, t) * 0.8; h = 0; cl = 0.12 + q.v * 0.2; }
      p[0] = x; p[1] = yy; p[2] = z; p[3] = s; p[4] = Math.max(0, h); p[5] = lim(cl, 0, 1); p[6] = 0; p[7] = a; p[8] = nx; p[9] = ny; p[10] = nz; p[11] = q.r + t * 0.02 * (q.w - 0.5); q.d = (x - c.x) ** 2 + (yy - c.y) ** 2 + (z - c.z) ** 2;
    }
    this.L.sort((a, b) => b.d - a.d); for (const q of this.L) { for (let j = 0; j < 4; j++) { P[n * 4 + j] = q.p[j]; C[n * 4 + j] = q.p[4 + j]; M[n * 4 + j] = q.p[8 + j]; } n++; } this.g.instanceCount = n; this.P.needsUpdate = this.C.needsUpdate = this.M.needsUpdate = true; this.mat.uniforms.uAmb.value.set(...ambiente);
  }
}

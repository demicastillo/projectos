// Humo, polvo, fuego, chispas y agua: un solo dibujo con todas las partículas, más las estelas de las puntas de ala.
import * as THREE from 'three';
import { U } from './cielo.js';

const TIPOS = { // color, opacidad, tamaño inicial y crecimiento, vida, frenado con el aire, subida, brillo propio
  goma: { c: [.62, .63, .66], a: .55, s: .5, k: 3.2, v: 1.5, f: 2.2, y: .5, e: 0 }, polvo: { c: [.55, .45, .32], a: .42, s: .7, k: 3.6, v: 1.7, f: 1.8, y: .5, e: 0 },
  escape: { c: [.24, .24, .26], a: .20, s: .22, k: 1.6, v: .8, f: 1.5, y: .6, e: 0 }, negro: { c: [.035, .034, .036], a: .75, s: 1.6, k: 4.2, v: 6, f: .8, y: 3.2, e: 0 }, gris: { c: [.4, .4, .42], a: .5, s: 1.5, k: 5, v: 5, f: .9, y: 1.6, e: 0 },
  chimenea: { c: [.62, .62, .64], a: .34, s: .5, k: 4.5, v: 7, f: .5, y: 1.5, e: 0 },
  fuego: { c: [2.3, .72, .10], a: .8, s: 1.2, k: 2.4, v: .75, f: 1.4, y: 4, e: 1 }, chispa: { c: [6, 3, .8], a: 1, s: .09, k: -.05, v: .7, f: .4, y: -9.8, e: 1 },
  vapor: { c: [.86, .87, .89], a: .4, s: .6, k: 4.2, v: 2.6, f: 1.4, y: .3, e: 0 }, nieve: { c: [.92, .94, .97], a: .6, s: .5, k: 3.4, v: 1.6, f: 1.8, y: -.4, e: 0 },
  agua: { c: [.85, .9, .95], a: .6, s: .8, k: 3, v: 1.8, f: .7, y: -7, e: 0 }, tierra: { c: [.16, .12, .08], a: .85, s: .5, k: 1.2, v: 1.9, f: .3, y: -9.8, e: 0 },
};
const TOPE = 3.2; // cuántas veces puede tapar la pantalla el humo, sumado
export class Particulas {
  constructor(escena, tex, max = 700) {
    this.max = max; this.l = []; const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.P = at('iP', 4); this.C = at('iC', 4); this.R = at('iR', 3);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { tHumo: { value: tex }, uColSol: U.uColSol, uAmb: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: `attribute vec4 iP, iC; attribute vec3 iR; varying vec2 vUv; varying vec4 vC; varying float vE; varying float vR;
        void main(){ float c = cos(iR.x), s = sin(iR.x); vec2 q = mat2(c, s, -s, c) * position.xy * iP.w; vec4 m = viewMatrix * modelMatrix * vec4(iP.xyz, 1.); m.xy += q; gl_Position = projectionMatrix * m;
          vUv = (position.xy + .5 + vec2(mod(iR.y, 2.), floor(iR.y / 2.))) * .5; vC = iC; vE = iR.z; vR = iR.x; }`,
      fragmentShader: `uniform sampler2D tHumo; uniform vec3 uColSol, uAmb; varying vec2 vUv; varying vec4 vC; varying float vE; varying float vR;
        void main(){ vec4 t = texture2D(tHumo, vUv); float a = t.a * vC.a; vec3 c = mix(vC.rgb * (uColSol * t.r * .16 + uAmb * .9), vC.rgb * t.r, vE); gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - vE * .75)); }`,
    });
    this.o = new THREE.Mesh(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 6; escena.add(this.o); this.g = g;
  }
  echar(tipo, x, y, z, vx = 0, vy = 0, vz = 0, esc = 1) {
    const T = TIPOS[tipo] || TIPOS.polvo; if (this.l.length >= this.max) this.l.shift();
    this.l.push({ T, x, y, z, vx, vy, vz, t: 0, v: T.v * (0.7 + Math.random() * 0.6) * Math.sqrt(esc), r: Math.random() * 6.3, g: (Math.random() - .5) * 1.2, q: (Math.random() * 4) | 0, s: esc * (0.8 + Math.random() * 0.4), z0: Math.random() });
  }
  actualizar(dt, cam, ambiente, viento, suelo) {
    const O = this.o.position; O.set(Math.round(cam.position.x), Math.round(cam.position.y), 0); let n = 0; const P = this.P.array, C = this.C.array, R = this.R.array;
    this.l = this.l.filter((p) => (p.t += dt) < p.v); cam.updateMatrixWorld(); const V = cam.matrixWorldInverse.elements, px = cam.projectionMatrix.elements[0], py = cam.projectionMatrix.elements[5], pasa = Math.min(1, TOPE / Math.max(0.01, this.tapado || 0)); let tapa = 0;
    for (const p of this.l) {
      const T = p.T, k = Math.exp(-T.f * dt); p.vx = viento + (p.vx - viento) * k; if (T.y < -5) p.vy += T.y * dt; else p.vy = T.y * p.s + (p.vy - T.y * p.s) * k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.g * dt;
      const h = suelo(p.x); if (p.y < h + 0.05 && Math.abs(p.z) < 60) { p.y = h + 0.05; p.vy = Math.abs(p.vy) * 0.25; p.vx *= 0.7; }
      const u = p.t / p.v, i = n * 4, s = Math.max(0.02, (T.s + T.k * Math.pow(u, 0.6)) * p.s);
      // Lo que no se ve no se dibuja, y si el humo ya tapa varias veces la pantalla quedan menos nubes, más densas
      const zz = -(V[2] * p.x + V[6] * p.y + V[10] * p.z + V[14]); if (zz < 0.3) continue; const rx = px * s * 0.55 / zz, ry = py * s * 0.55 / zz; if (Math.abs(px * (V[0] * p.x + V[4] * p.y + V[8] * p.z + V[12]) / zz) > 1 + rx || Math.abs(py * (V[1] * p.x + V[5] * p.y + V[9] * p.z + V[13]) / zz) > 1 + ry) continue; const ar = Math.min(1, rx) * Math.min(1, ry); tapa += ar; if (p.z0 > pasa) continue; const cerca = ry > 0.9 ? Math.max(0, 1 - (ry - 0.9) / 0.9) : 1; if (cerca <= 0) continue; P[i] = p.x - O.x; P[i + 1] = p.y - O.y; P[i + 2] = p.z; P[i + 3] = s;
      const f = T.e ? 1 - u : 1; C[i] = T.c[0] * f; C[i + 1] = T.c[1] * f * (T.e ? 1 - u * .5 : 1); C[i + 2] = T.c[2] * f; { const al = T.a * Math.min(1, u * 8) * Math.pow(1 - u, T.e ? .8 : 1.4) * cerca; C[i + 3] = pasa < 1 ? 1 - Math.pow(1 - al, Math.min(3, 1 / pasa)) : al; } R[n * 3] = p.r; R[n * 3 + 1] = p.q; R[n * 3 + 2] = T.e; n++;
    }
    this.tapado = (this.tapado || 0) + (tapa - (this.tapado || 0)) * 0.3; this.g.instanceCount = n; this.o.visible = n > 0; this.P.needsUpdate = this.C.needsUpdate = this.R.needsUpdate = true; this.mat.uniforms.uAmb.value.set(...ambiente);
  }
  limpiar() { this.l = []; }
}
// Cinta que queda flotando: vapor en las puntas con muchas G, o estela blanca a gran altura
export class Estela {
  constructor(escena, n = 70) {
    this.n = n; this.p = []; const g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n * 4), 2)); g.setIndex(ix); this.g = g;
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uColSol: U.uColSol }, vertexShader: 'attribute vec2 a; varying vec2 v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uColSol; varying vec2 v; void main(){ gl_FragColor = vec4(uColSol * .11 + .35, v.x * (1. - v.y * v.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.o.frustumCulled = false; this.o.renderOrder = 4; escena.add(this.o); this.ac = 0;
  }
  actualizar(dt, x, y, z, fuerza, ancho, vida) {
    this.ac += dt; for (const q of this.p) q.t += dt; this.p = this.p.filter((q) => q.t < q.v);
    if (this.p.length && this.ac < 0.016) Object.assign(this.p[0], { x, y, z, f: fuerza }); else if (fuerza > 0.01 || (this.p[0] && this.p[0].f > 0)) { this.p.unshift({ x, y, z, f: fuerza, w: ancho, t: 0, v: vida }); this.ac = 0; }
    if (this.p.length > this.n) this.p.length = this.n; const P = this.g.attributes.position.array, A = this.g.attributes.a.array, m = this.p.length; this.o.visible = m > 2; if (m <= 2) return;
    this.o.position.set(x, y, 0); this.p.forEach((q, i) => { const s = this.p[Math.min(m - 1, i + 1)], r = this.p[Math.max(0, i - 1)]; let tx = r.x - s.x, ty = r.y - s.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const w = q.w * (0.4 + 2.2 * q.t / q.v); const k = i * 6; P[k] = q.x - x - ty * w; P[k + 1] = q.y - y + tx * w; P[k + 2] = q.z; P[k + 3] = q.x - x + ty * w; P[k + 4] = q.y - y - tx * w; P[k + 5] = q.z; const a = q.f * (1 - q.t / q.v) * Math.min(1, i / 2); A[i * 4] = a; A[i * 4 + 1] = -1; A[i * 4 + 2] = a; A[i * 4 + 3] = 1; });
    this.g.setDrawRange(0, (m - 1) * 6); this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true;
  }
  limpiar() { this.p = []; this.o.visible = false; }
}

// Lluvia y nieve: una caja de gotas que acompaña a la cámara. El trazo se inclina con la velocidad a la que las cruzás.
export class Precipitacion {
  constructor(escena, max = 1100) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(max * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('s', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = max; this.d = new THREE.Vector3();
    this.u = { uD: { value: this.d }, uV: { value: new THREE.Vector3() }, uCaja: { value: new THREE.Vector3(70, 40, 46) }, uNieve: { value: 0 }, uTiempo: U.uTiempo, uAmb: { value: new THREE.Vector3() }, uCentro: { value: new THREE.Vector3() } };
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec4 s; uniform vec3 uD, uV, uCaja, uCentro; uniform float uNieve, uTiempo; varying vec2 v; varying float vA;
        void main(){ vec3 p = fract(s.xyz + uD / uCaja) - .5; p *= uCaja; p.x += uNieve * sin(uTiempo * 1.3 + s.w * 40.) * .6; p += uCentro; vec4 a = viewMatrix * vec4(p, 1.); vec4 b = viewMatrix * vec4(p - uV * mix(.036, .012, uNieve), 1.);
          vec2 d = b.xy - a.xy; float l = max(length(d), .001); vec2 t = d / l, n = vec2(-t.y, t.x); float an = mix(.0014 + .0007 * s.w, .0030 + .0034 * s.w, uNieve) * max(-a.z, 5.); l = max(l, an); a.xy += n * position.x * an + t * (position.y - uNieve * .5) * l; v = vec2(position.x + .5, position.y);
          vA = smoothstep(3., 9., -a.z) * mix(.62, .85, uNieve) * (.4 + .6 * s.w) * (1. - smoothstep(.40, .5, abs(fract(s.x + uD.x / uCaja.x) - .5))); gl_Position = projectionMatrix * a; }`,
      fragmentShader: `uniform vec3 uAmb; uniform float uNieve; varying vec2 v; varying float vA; void main(){ float k = smoothstep(.5, .1, abs(v.x - .5)) * smoothstep(0., .15, v.y) * smoothstep(1., .85, v.y); gl_FragColor = vec4(uAmb * mix(2.3, 1.7, uNieve), k * vA);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.o.frustumCulled = false; this.o.renderOrder = 7; this.o.visible = false; escena.add(this.o);
  }
  // cae: 0 nada, 1 agua, 2 nieve. Arriba de la capa no cae nada.
  actualizar(dt, cae, cam, d, vx, vy, viento, amb) {
    const alto = cam.position.y > 1800; this.o.visible = !!cae && !alto; if (!this.o.visible) return; const n = cae === 2, u = this.u; u.uNieve.value = n ? 1 : 0; const vv = viento * 1.1, caida = n ? -1.6 : -8.5; this.d.x += vv * dt; this.d.y += caida * dt; const k = Math.max(1, d / 26); u.uCaja.value.set(70 * k, 40 * k, 46 * k);
    const C = u.uCaja.value, e = cam.matrixWorld.elements; u.uCentro.value.set(cam.position.x - e[8] * C.z * .45, cam.position.y - e[9] * C.z * .45, cam.position.z - e[10] * C.z * .45);
    // la caja va con la cámara, las gotas no: se resta lo que avanzó la cámara
    if (this.cx !== undefined) { this.d.x -= cam.position.x - this.cx; this.d.y -= cam.position.y - this.cy; } this.cx = cam.position.x; this.cy = cam.position.y; for (const i of ['x', 'y']) this.d[i] %= C[i] * 1000;
    u.uV.value.set(vv - vx, caida - vy, 0); u.uAmb.value.set(...amb);
  }
}

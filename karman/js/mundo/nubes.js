// Cúmulos: imágenes volumétricas prehorneadas (luz directa, luz de cielo, opacidad) que se iluminan acá.
import * as THREE from 'three';
import { U, GLSL_AIRE } from './cielo.js';

export class Nubes {
  constructor(escena, tex, cantidad = 46) {
    let s = 99; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    this.l = [];
    for (let i = 0; i < cantidad; i++) {
      const u = i / cantidad, capa = r();
      const z = u < 0.72 ? -(3500 + Math.pow(r(), 0.8) * 30000) : u < 0.93 ? -(500 + r() * 2600) : (r() < 0.5 ? -60 - r() * 90 : 45);
      const w = (z < -3000 ? 1700 + r() * 3000 : 600 + r() * 900) * (capa > 0.85 ? 1.3 : 1);
      this.l.push({ x: r(), z, y: 1450 + r() * 420 + (capa > 0.85 ? 1500 : 0) + (z < -9000 ? 350 : 0), w, h: w * (0.42 + r() * 0.2), tipo: (r() * 8) | 0, giro: 1, a: z > -200 ? 0.55 : 0.97, tramo: z < -3000 ? 90000 : 26000 });
    }
    this.l.sort((a, b) => a.z - b.z);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4), 4); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = cantidad;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...U, tNubes: { value: tex }, uAmb: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: `${GLSL_AIRE} attribute vec4 iA, iB; varying vec2 vUv; varying float vA; varying vec3 vT, vL; varying vec3 vRel;
        void main(){ vec3 c = vec3(iA.xyz); float el = iB.w; vec3 rel = c; // relativo al ojo en x
          vec3 p = rel + vec3(position.x * iA.w, position.y * el, 0.); vRel = p;
          float tipo = iB.x; vUv = (vec2(position.x + .5, position.y) * .98 + .01 + vec2(mod(tipo, 2.), 3. - floor(tipo / 2.))) * vec2(.5, .25);
          vA = iB.y * smoothstep(20., 260., length(rel.xz) * step(rel.z, 0.) + 260. * step(0., iB.z)); aireEntre(p, cameraPosition.y, vT, vL);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.); }`,
      fragmentShader: `uniform sampler2D tNubes; uniform vec3 uColSol, uAmb, uSol; varying vec2 vUv; varying float vA; varying vec3 vT, vL, vRel;
        void main(){ vec4 t = texture2D(tNubes, vUv); float a = t.a * vA; if (a < .004) discard;
          float m = max(dot(normalize(vRel), uSol), 0.); float borde = pow(1. - t.a, 1.5) * pow(m, 8.) * 1.6;
          vec3 c = uColSol * (t.r * .185 + borde * .30) + uAmb * (t.g * .95 + .05); c = c * vT + vL; gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.malla = new THREE.Mesh(g, this.mat); this.malla.frustumCulled = false; this.malla.renderOrder = 3; escena.add(this.malla); this.deriva = 0;
  }
  actualizar(cam, dt, ambiente, viento = -4) {
    this.deriva += viento * dt; const A = this.a.array, B = this.b.array, C = cam.position;
    this.l.forEach((n, i) => {
      let x = n.x * n.tramo + this.deriva - C.x; x -= Math.floor(x / n.tramo + 0.5) * n.tramo;
      const o = i * 4; A[o] = x; A[o + 1] = n.y - C.y - (n.z * n.z + x * x) / 12742000; A[o + 2] = n.z - C.z; A[o + 3] = n.w * n.giro; B[o] = n.tipo; B[o + 1] = n.a * Math.min(1, (n.tramo / 2 - Math.abs(x)) / (n.tramo * 0.06)); B[o + 2] = n.z < -200 ? 1 : 1; B[o + 3] = n.h;
    });
    this.a.needsUpdate = this.b.needsUpdate = true; this.mat.uniforms.uAmb.value.set(...ambiente);
  }
}

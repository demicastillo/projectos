// Cúmulos: volúmenes prehorneados con luz de izquierda, de derecha y de arriba. Acá se mezclan según dónde está el sol.
// Cada nube son tres capas a distinta distancia: al pasar se corren entre sí y se nota el volumen.
import * as THREE from 'three';
import { U, GLSL_AIRE } from './cielo.js';

export class Nubes {
  constructor(escena, tex, cantidad = 46) {
    let s = 99; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    this.l = []; const grupos = Math.round(cantidad / 2.1);
    for (let i = 0; i < grupos; i++) {
      const u = i / grupos, capa = r(), z = u < 0.62 ? -(4300 + Math.pow(r(), 1.5) * 26000) : u < 0.90 ? -(700 + r() * 3000) : (r() < 0.6 ? -70 - r() * 110 : 48), lejos = z < -4000;
      const w = (lejos ? 1900 + r() * r() * 5600 : z > -300 ? 420 + r() * 500 : 800 + r() * 1500), x = r(), y = 1130 + r() * 420 + (capa > 0.88 ? 1500 : 0) + (z < -13000 ? 1500 + r() * 900 : z < -8000 ? 500 : 0), tramo = lejos ? 52000 : 24000, prof = Math.min(w * 0.28, -z * 0.25);
      const uno = (dx, dz, e, dy = 0) => this.l.push({ x: x + dx * w / tramo, z: z > 0 ? z : z + dz * prof, y: y + dy * w, w: w * e, h: w * e * 0.5 * (0.82 + r() * 0.4), tipo: (r() * 8) | 0, giro: r() < 0.5 ? -1 : 1, a: z > -260 ? 0.5 : 0.98, tramo });
      uno(0, 0, 1); if (z < -300) { uno(-0.30 + r() * 0.1, 1, 0.42 + r() * 0.2, -0.004); if (r() < 0.6) uno(0.26 + r() * 0.12, -1, 0.55 + r() * 0.25, 0.01); }
    }
    cantidad = this.l.length; this.l.sort((a, b) => a.z - b.z);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4), 4); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = cantidad;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...U, tNubes: { value: tex }, uAmb: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: `${GLSL_AIRE} attribute vec4 iA, iB; varying vec2 vUv; varying float vA, vGiro; varying vec3 vT, vL; varying vec3 vRel;
        void main(){ vec3 c = vec3(iA.xyz); float el = iB.w; vec3 rel = c; // relativo al ojo en x
          vec2 dd = rel.xz / max(1., length(rel.xz)); float gira = smoothstep(300., 1600., length(rel.xz)); vec2 de = normalize(mix(vec2(1., 0.), vec2(-dd.y, dd.x), gira) + vec2(1e-4, 0.)); // miran al ojo: si no, de punta se ven como tiras
          vec3 p = rel + vec3(position.x * abs(iA.w) * de.x, position.y * el, position.x * abs(iA.w) * de.y); vRel = p;
          float tipo = iB.x; vGiro = sign(iA.w); vUv = (vec2(position.x * sign(iA.w) + .5, position.y) * .98 + .01 + vec2(mod(tipo, 2.), 3. - floor(tipo / 2.))) * vec2(.5, .25);
          vA = iB.y * smoothstep(20., 260., length(rel.xz) * step(rel.z, 0.) + 260. * step(0., iB.z)); aireEntre(p, cameraPosition.y, vT, vL);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.); }`,
      fragmentShader: `uniform sampler2D tNubes; uniform vec3 uColSol, uAmb, uSol, uGris; uniform float uNublado; varying vec2 vUv; varying float vA, vGiro; varying vec3 vT, vL, vRel;
        void main(){ vec4 t = texture2D(tNubes, vUv); float a = t.a * vA; if (a < .004) discard;
          float lado = clamp(.5 - uSol.x * vGiro * .85, 0., 1.); float luz = mix(t.g, t.r, lado); luz = mix(luz, t.b, uSol.y * uSol.y * .7); // sol de costado o de arriba
          float atras = smoothstep(.15, -.55, uSol.z); luz *= mix(1., .50, atras); // con el sol detrás, la cara que vemos queda en sombra
          float m = max(dot(normalize(vRel), uSol), 0.); float borde = pow(1. - t.a, 1.4) * (pow(m, 8.) * 1.8 + atras * .35);
          vec3 c = uColSol * (luz * luz * .24 + borde * .30) + uAmb * (t.b * .92 + .10); c = mix(c, uGris * (.55 + .45 * t.b), uNublado * .8); c = c * vT + vL; gl_FragColor = vec4(c, a);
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

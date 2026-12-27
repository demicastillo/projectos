// Cielo físico: dispersión de la luz del sol en la atmósfera, calculada en una tabla chica
// (dirección → color) que comparten el cielo, la bruma, el agua y la iluminación.
import * as THREE from 'three';

const NA = 32, NE = 72, RT = 6360e3, RA = 6440e3, HR = 8000, HM = 1200, ES = 20;
const BR = [5.802e-6, 13.558e-6, 33.1e-6], OZ = [0.65e-6, 1.881e-6, 0.085e-6];

// Datos que comparten todos los materiales
export const U = {
  tCielo: { value: null }, uSol: { value: new THREE.Vector3(0, 1, 0) }, uColSol: { value: new THREE.Color() },
  uBruma: { value: 4.5e-6 }, uTiempo: { value: 0 }, tRuido: { value: null }, tGrano: { value: null },
  uSoplo: { value: -5 }, uMojado: { value: 0 }, uNevado: { value: 0 }, uNublado: { value: 0 }, // tiempo: viento, piso mojado, nieve, cielo cubierto
};

export const GLSL_AIRE = /* glsl */`
uniform sampler2D tCielo; uniform vec3 uSol; uniform float uBruma;
vec3 colorCielo(vec3 d){
  float az = acos(clamp(dot(normalize(d.xz + vec2(1e-5)), normalize(uSol.xz)), -1., 1.)) / 3.14159265;
  float el = asin(clamp(d.y, -1., 1.)) / 1.5707963;
  float v = sign(el) * sqrt(abs(el)) * .5 + .5;
  return texture2D(tCielo, vec2((az * ${NA - 1}. + .5) / ${NA}., (v * ${NE - 1}. + .5) / ${NE}.)).rgb;
}
float columna(float y0, float y1, float H){ float d = y1 - y0; return abs(d) < 1. ? exp(-max(y0,0.) / H) : (exp(-max(y0,0.) / H) - exp(-max(y1,0.) / H)) * H / d; }
// rel: del ojo al punto. Devuelve transmitancia y luz agregada por el aire.
void aireEntre(vec3 rel, float yOjo, out vec3 T, out vec3 L){
  float dist = length(rel); vec3 d = rel / max(dist, .001);
  vec3 tau = (vec3(5.8e-6, 13.5e-6, 33.1e-6) * columna(yOjo, yOjo + rel.y, 8000.) + uBruma * columna(yOjo, yOjo + rel.y, 1200.)) * dist * .62; // aire seco y limpio de cordillera
  T = exp(-tau);
  L = colorCielo(normalize(vec3(d.x, max(d.y, 0.) + .012, d.z))) * (1. - T);
}`;

// La bruma de three.js se reemplaza por la nuestra, calculada por vértice (barata) y antes del mapeo de tonos.
export function instalarAire() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG\n${GLSL_AIRE}\nvarying vec3 vAireT; varying vec3 vAireL;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n aireEntre((vec4(mvPosition.xyz, 0.) * viewMatrix).xyz, cameraPosition.y, vAireT, vAireL);\n#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vAireT; varying vec3 vAireL;\n#endif`;
  C.opaque_fragment += `\n#ifdef USE_FOG\n gl_FragColor.rgb = gl_FragColor.rgb * vAireT + vAireL;\n#endif\n`;
  C.fog_fragment = '';
}
// Engancha los datos del aire a un material y permite tocar su código.
export function conAire(mat, cambio) {
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); if (cambio) cambio(s); };
  return mat;
}

export const HORAS = {
  manana: { nombre: 'Mañana', el: 34, az: [-0.72, 0.62], exposicion: 0.62 },
  tarde: { nombre: 'Tarde', el: 17, az: [-0.86, 0.50], exposicion: 0.74 },
  ocaso: { nombre: 'Atardecer', el: 3.6, az: [0.80, -0.60], exposicion: 1.15 },
};

export class Cielo {
  constructor(renderer, escena) {
    this.r = renderer; this.escena = escena;
    this.datos = new Float32Array(NA * NE * 4);
    this.media = new Uint16Array(NA * NE * 4);
    const t = new THREE.DataTexture(this.media, NA, NE, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
    this.tex = t; U.tCielo.value = t;

    this.mat = new THREE.ShaderMaterial({
      depthWrite: false, depthTest: true, uniforms: { ...U, uInv: { value: new THREE.Matrix4() } },
      vertexShader: `uniform mat4 uInv; varying vec3 vD; void main(){ gl_Position = vec4(position.xy, .999999, 1.); vec4 p = uInv * vec4(position.xy, 1., 1.); vD = p.xyz / p.w; }`,
      fragmentShader: `${GLSL_AIRE}
        uniform vec3 uColSol; uniform sampler2D tRuido; uniform float uTiempo; varying vec3 vD;
        void main(){
          vec3 d = normalize(vD); vec3 c = colorCielo(d);
          float m = dot(d, uSol);
          // Cirros: hielo a 9 km
          if (d.y > .01 && cameraPosition.y < 9000.) {
            vec2 p = (cameraPosition.xz + d.xz / (d.y + .02) * (9000. - cameraPosition.y)) / 52000. + vec2(uTiempo * .0002, 0.);
            float n = texture2D(tRuido, p * vec2(.55, 1.5)).r * .65 + texture2D(tRuido, p * vec2(1.9, 5.) + .3).g * .35;
            float k = smoothstep(.50, .86, n) * smoothstep(.02, .22, d.y) * .55;
            c = mix(c, uColSol * (.055 + .10 * pow(max(m, 0.), 6.)) + c * .9, k);
          }
          float disco = smoothstep(.99994, .99997, m);
          c += uColSol * (disco * 60. + .10 * pow(max(m, 0.), 350.) + .018 * pow(max(m, 0.), 28.));
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
        }`,
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.malla = new THREE.Mesh(g, this.mat); this.malla.frustumCulled = false; this.malla.renderOrder = 1;
    this.malla.onBeforeRender = (_, __, cam) => {
      const m = this.mat.uniforms.uInv.value; const v = cam.matrixWorld.clone(); v.setPosition(0, 0, 0);
      m.multiplyMatrices(v, cam.projectionMatrixInverse); this.mat.uniformsNeedUpdate = true;
    };
    escena.add(this.malla);

    this.luz = new THREE.DirectionalLight(0xffffff, 1); this.luz.castShadow = true;
    this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.normalBias = 0.03; this.luz.shadow.bias = -0.0004;
    Object.assign(this.luz.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 420 });
    escena.add(this.luz, this.luz.target);
    this.ambiente = new THREE.HemisphereLight(0xffffff, 0x888888, 1); escena.add(this.ambiente);
    this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  ponerHora(h) {
    this.hora = h; const e = THREE.MathUtils.degToRad(h.el), n = Math.hypot(...h.az);
    U.uSol.value.set((h.az[0] / n) * Math.cos(e), Math.sin(e), (h.az[1] / n) * Math.cos(e));
    this.r.toneMappingExposure = h.exposicion;
    this.tablaSol(); this.alturaTabla = null; this.pend = null; this.actualizar(100); this.ambientar(100);
  }

  tablaSol() { // transmitancia del sol según altura y ángulo
    const N = 40; this.TS = new Float32Array(N * N * 3); this.NTS = N;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const h = ((i / (N - 1)) ** 2) * 80e3, mu = -0.25 + 1.25 * (j / (N - 1)) ** 1.5, r = RT + h;
      const b = r * mu, disc = b * b - r * r + RT * RT; let o = [0, 0, 0];
      if (disc > 0 && b < 0) { o = [1e3, 1e3, 1e3]; } else {
        const L = -b + Math.sqrt(b * b - r * r + RA * RA), n = 40, ds = L / n; let dr = 0, dm = 0, doz = 0;
        for (let k = 0; k < n; k++) { const s = (k + 0.5) * ds, hh = Math.sqrt(r * r + s * s + 2 * r * s * mu) - RT; dr += Math.exp(-hh / HR) * ds; dm += Math.exp(-hh / HM) * ds; doz += Math.max(0, 1 - Math.abs(hh - 25e3) / 15e3) * ds; }
        o = [0, 1, 2].map((c) => BR[c] * dr + U.uBruma.value * 1.1 * dm + OZ[c] * doz);
      }
      for (let c = 0; c < 3; c++) this.TS[(i * N + j) * 3 + c] = Math.exp(-o[c]);
    }
  }
  solEn(h, mu, sal) {
    const N = this.NTS, a = Math.min(N - 1.001, Math.sqrt(Math.max(0, h) / 80e3) * (N - 1)), b = Math.min(N - 1.001, Math.max(0, (mu + 0.25) / 1.25) ** (1 / 1.5) * (N - 1));
    const i = a | 0, j = b | 0, u = a - i, v = b - j, T = this.TS;
    for (let c = 0; c < 3; c++) { const f = (x, y) => T[((i + x) * N + j + y) * 3 + c]; sal[c] = (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - v) + (f(0, 1) * (1 - u) + f(1, 1) * u) * v; }
    return sal;
  }

  // Recalcula la tabla del cielo si cambió bastante la altura del ojo. Lo hace de a pocas filas por cuadro para no trabar.
  actualizar(y) {
    if (this.pend) { this.filas(this.pend.y, this.pend.j, Math.min(NE, this.pend.j + 5)); this.pend.j += 5; if (this.pend.j >= NE) { const h = this.pend.y; this.pend = null; this.cerrar(h); return true; } return false; }
    y = Math.max(20, y);
    if (this.alturaTabla !== null && Math.abs(y - this.alturaTabla) < Math.max(150, this.alturaTabla * 0.08)) return false;
    const primera = this.alturaTabla === null; this.alturaTabla = y;
    if (!primera) { this.pend = { y, j: 0 }; return false; }
    this.filas(y, 0, NE); this.cerrar(y); return true;
  }
  filas(y, desde, hasta) {
    const s = U.uSol.value, sH = Math.hypot(s.x, s.z), t = [0, 0, 0], r0 = RT + y, bm = U.uBruma.value;
    for (let j = desde; j < hasta; j++) {
      const q = (j / (NE - 1)) * 2 - 1, el = Math.sign(q) * q * q * Math.PI / 2, se = Math.sin(el), ce = Math.cos(el);
      const b = r0 * se, dSuelo = b * b - r0 * r0 + RT * RT;
      const L = dSuelo > 0 && b < 0 ? -b - Math.sqrt(dSuelo) : -b + Math.sqrt(b * b - r0 * r0 + RA * RA);
      for (let i = 0; i < NA; i++) {
        const az = (i / (NA - 1)) * Math.PI, dx = ce * Math.cos(az), nu = dx * sH + se * s.y;
        const g = 0.78, fr = (3 / (16 * Math.PI)) * (1 + nu * nu), fm = (3 / (8 * Math.PI)) * ((1 - g * g) * (1 + nu * nu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * nu, 1.5));
        let or = 0, om = 0, oo = 0, R = 0, G = 0, B = 0, prev = 0; const n = 22;
        for (let k = 0; k < n; k++) {
          const f = (k + 1) / n, x1 = L * f * f, ds = x1 - prev, x = (prev + x1) / 2; prev = x1;
          const rr = Math.sqrt(r0 * r0 + x * x + 2 * r0 * x * se), h = rr - RT, er = Math.exp(-h / HR) * ds, em = Math.exp(-h / HM) * ds;
          or += er * 0.5; om += em * 0.5; oo += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * ds;
          const mu = (s.y * r0 + x * nu) / rr; this.solEn(h, mu, t);
          const ms = 0.055 * Math.max(0, Math.min(1, s.y * 3 + 0.35)); // rebotes múltiples, aproximados
          for (let c = 0; c < 3; c++) {
            const T = Math.exp(-(BR[c] * or + bm * 1.1 * om + OZ[c] * oo));
            const v = T * ((BR[c] * er) * (t[c] * fr + ms) + bm * em * (t[c] * fm + ms)) * ES;
            if (c === 0) R += v; else if (c === 1) G += v; else B += v;
          }
          or += er * 0.5; om += em * 0.5;
        }
        const o = (j * NA + i) * 4; this.datos[o] = R; this.datos[o + 1] = G; this.datos[o + 2] = B;
      }
    }
  }
  cerrar(y) {
    const t = [0, 0, 0], s = U.uSol.value, F = THREE.DataUtils.toHalfFloat; for (let i = 0; i < this.datos.length; i++) this.media[i] = i % 4 === 3 ? 15360 : F(Math.min(60000, this.datos[i]));
    this.tex.needsUpdate = true;
    // Color del sol y del ambiente
    this.solEn(y, s.y, t); U.uColSol.value.setRGB(t[0] * ES, t[1] * ES, t[2] * ES);
    const m = Math.max(...t, 1e-4); this.luz.color.setRGB(t[0] / m, t[1] / m, t[2] / m); this.luz.intensity = m * ES * 0.22;
    let a = [0, 0, 0], w = 0;
    for (let j = NE >> 1; j < NE; j++) for (let i = 0; i < NA; i++) { const q = (j / (NE - 1)) * 2 - 1, el = q * q * Math.PI / 2, k = Math.sin(el) * Math.cos(el) * q; w += k; for (let c = 0; c < 3; c++) a[c] += this.datos[(j * NA + i) * 4 + c] * k; }
    a = a.map((v) => v / w); this.colorAmbiente = a;
    const ma = Math.max(...a); this.ambiente.color.setRGB(a[0] / ma, a[1] / ma, a[2] / ma); this.ambiente.intensity = ma * 1.35;
    const reb = [0.20, 0.17, 0.11].map((k, c) => k * (a[c] + t[c] * ES * 0.12 * Math.max(0.1, s.y))); this.ambiente.groundColor.setRGB(reb[0] / ma, reb[1] / ma, reb[2] / ma);
  }

  // Reflejos para los metales
  ambientar() {
    const e = new THREE.Scene(), a = this.colorAmbiente, s = U.uSol.value, cs = U.uColSol.value;
    const suelo = new THREE.Vector3(0.21, 0.19, 0.11).multiply(new THREE.Vector3(a[0] + cs.r * 0.09 * s.y, a[1] + cs.g * 0.09 * s.y, a[2] + cs.b * 0.09 * s.y)).multiplyScalar(1.5);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...U, uSuelo: { value: suelo } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `${GLSL_AIRE} uniform vec3 uSuelo; varying vec3 v; void main(){ vec3 d = normalize(v); vec3 c = colorCielo(vec3(d.x, max(d.y, .0) + .01, d.z));
        // montañas lejanas insinuadas para que el metal tenga un horizonte creíble
        float cr = .05 + .035 * sin(atan(d.z, d.x) * 5.) + .02 * sin(atan(d.z, d.x) * 13.);
        vec3 mon = mix(uSuelo * .8, colorCielo(vec3(d.x, .02, d.z)), .45);
        c = mix(mon, c, smoothstep(cr - .012, cr + .012, d.y)); c = mix(uSuelo, c, smoothstep(-.05, .0, d.y)); gl_FragColor = vec4(c, 1.); }` });
    const g = new THREE.SphereGeometry(10, 48, 32); e.add(new THREE.Mesh(g, m));
    const v = this.pmrem.fromScene(e, 0, 0.1, 100); this.escena.environment = v.texture; if (this._env) this._env.dispose(); this._env = v; g.dispose(); m.dispose();
  }

  // La sombra sigue al avión: una columna angosta alineada con el sol, así llega al piso desde cualquier altura.
  seguir(p, alturaSuelo) {
    const s = U.uSol.value, largo = Math.min(380, Math.max(0, alturaSuelo) / Math.max(0.08, s.y) + 30);
    this.luz.position.copy(p).addScaledVector(s, 25); this.luz.target.position.copy(p);
    const c = this.luz.shadow.camera; if (Math.abs(c.far - (largo + 30)) > 4) { c.far = largo + 30; c.updateProjectionMatrix(); }
    this.luz.target.updateMatrixWorld();
  }
}

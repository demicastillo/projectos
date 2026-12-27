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
  uGris: { value: new THREE.Vector3(1, 1, 1) }, uNoche: { value: 0 }, uGiro: { value: 0 }, uAlto: { value: 0 }, // giro: cuánto se corrió el planeta; alto: 0 abajo, 1 cuando el paisaje cercano ya no se ve
};

export const GLSL_AIRE = /* glsl */`
uniform sampler2D tCielo; uniform vec3 uSol, uGris; uniform float uBruma, uNublado;
vec3 colorCielo(vec3 d){
  float az = acos(clamp(dot(normalize(d.xz + vec2(1e-5)), normalize(uSol.xz)), -1., 1.)) / 3.14159265;
  float el = asin(clamp(d.y, -1., 1.)) / 1.5707963;
  float v = sign(el) * sqrt(abs(el)) * .5 + .5;
  vec3 c = texture2D(tCielo, vec2((az * ${NA - 1}. + .5) / ${NA}., (v * ${NE - 1}. + .5) / ${NE}.)).rgb;
  return mix(c, uGris * (.82 + .30 * clamp(d.y, 0., 1.)), uNublado);
}
float columna(float y0, float y1, float H){ float d = y1 - y0; return abs(d) < 1. ? exp(-max(y0,0.) / H) : (exp(-max(y0,0.) / H) - exp(-max(y1,0.) / H)) * H / d; }
// rel: del ojo al punto. Devuelve transmitancia y luz agregada por el aire.
void aireEntre(vec3 rel, float yOjo, out vec3 T, out vec3 L){
  float dist = length(rel); vec3 d = rel / max(dist, .001);
  vec3 tau = (vec3(5.8e-6, 13.5e-6, 33.1e-6) * columna(yOjo, yOjo + rel.y, 8000.) + uBruma * columna(yOjo, yOjo + rel.y, 1200.)) * dist * .62; // aire seco y limpio de cordillera
  T = exp(-tau);
  L = colorCielo(normalize(vec3(d.x, max(d.y, 0.) + .012, d.z))) * (1. - T);
}`;


// El planeta visto de lejos: curvo, con mares, nubes y el borde azul del aire. En millones de metros.
export const GLSL_PLANETA = /* glsl */`
uniform float uGiro;
float masaAire(float mu){ return 1. / (max(mu, 0.) + .025); }
vec3 estrellas(vec3 d){ vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { float es = i == 0 ? 46. : 110.; float co = sqrt(max(0., 1. - d.z * d.z)); vec2 e = vec2(atan(d.y, d.x) * es, asin(clamp(d.z, -1., 1.)) * es), ce = floor(e), f = fract(e) - .5; float h = fract(sin(dot(ce, vec2(127.1, 311.7))) * 43758.5453), h2 = fract(h * 91.7); vec2 q = f - (vec2(h2, fract(h * 37.3)) - .5) * .7; q.x *= max(co, .05); c += vec3(.8 + .3 * h2, .92, 1.15 - .3 * h2) * (pow(h, 26.) * (i == 0 ? 3.4 : 1.)) * smoothstep(i == 0 ? .075 : .13, 0., length(q)); }
  float vl = exp(-pow((d.z * .8 - .15 - d.x * .5 + d.y * .3) * 3.6, 2.)); return c + vec3(.05, .055, .07) * vl * (.4 + texture2D(tRuido, d.xy * 1.4 + d.z).r); }
vec3 colorPlaneta(vec3 d, vec3 ojo, vec3 sol){
  const float R = 6.36, H = .008; const vec3 B = vec3(.0464, .108, .265); float h = max(ojo.y, 10.) * 1e-6, mu = d.y, b = (R + h) * mu, cc = h * (2. * R + h), disc = b * b - cc, ex = exp(-h / H); vec3 c = vec3(0.); float col, hp; vec3 n; bool toca = b < 0. && disc > 0.;
  if (toca) {
    float t = cc / (-b + sqrt(disc)); vec3 p = d * t; float rh = length(p.xz), ang = atan(rh, R + h + p.y) * R; vec2 g = p.xz / max(rh, 1e-6) * ang + vec2(uGiro + ojo.x * 1e-6, ojo.z * 1e-6); n = normalize(vec3(p.x, R + h + p.y, p.z)); float mv = max(dot(n, -d), .0), ms = dot(n, sol);
    float bajo = smoothstep(.02, .35, mv), n1 = texture2D(tRuido, g * .11 + .37).r, n2 = texture2D(tRuido, g * .9 + .1).g, n3 = texture2D(tRuido, g * 7.3).r, n4 = texture2D(tRuido, g * 31.).g;
    float cerca = exp(-pow((g.x - .02) / .42, 2.)) * smoothstep(-2.2, -.9, g.y * 1. ), tierra = smoothstep(.47, .53, n1 * .75 + n2 * .16 + n3 * .06 + n4 * .03 + cerca * .5 - smoothstep(.5, 1.1, g.x) * smoothstep(3.4, 2.4, g.x) * .4);
    vec3 suelo = mix(vec3(.13, .115, .07), vec3(.07, .095, .04), smoothstep(.4, .65, n2)) * (.65 + .7 * n3); float cord = exp(-pow((g.y + .12 + n1 * .1) / .09, 2.)) * cerca; suelo = mix(suelo, vec3(.50, .53, .58), smoothstep(.45, .7, cord * .7 + n3 * .35 + n4 * .15) * .9);
    vec3 mar = vec3(.008, .022, .05); vec3 r = reflect(d, n); float brillo = pow(max(dot(r, sol), 0.), 90.) * .7 + pow(max(dot(r, sol), 0.), 9.) * .05; vec3 a = mix(mar + brillo, suelo, tierra);
    float w1 = texture2D(tRuido, g * vec2(.42, .65) + n2 * .05).r, w2 = texture2D(tRuido, g * 2.7 + .2).r, w3 = texture2D(tRuido, g * 13. + n3 * .05).r; float nub = smoothstep(.55, .78, w1 * .58 + w2 * .27 + w3 * .15) * .92; a = mix(a, vec3(.62, .65, .69) * (.78 + .4 * w3), nub);
    vec3 lz = exp(-B * masaAire(ms + .02)) * max(ms, 0.) * 1.3 + vec3(.05, .07, .11) * smoothstep(-.10, .12, ms); c = a * lz * 5.6; float ci = smoothstep(.05, -.12, ms) * tierra; c += vec3(1., .62, .25) * smoothstep(.80, .93, n4 * .6 + texture2D(tRuido, g * 90.).r * .4) * smoothstep(.55, .7, n2 + n3 * .2) * ci * .35 * (1. - nub);
    col = (1. - ex) * masaAire(mv); hp = 0.;
  } else {
    n = vec3(0., 1., 0.); if (b >= 0.) { col = ex * masaAire(mu); hp = h; } else { float ta = -b, rt = sqrt(max((R + h) * (R + h) - b * b, 0.)); hp = max(rt - R, 0.); col = exp(-hp / H) * 80. - ex * masaAire(-mu); n = normalize(vec3(d.x * ta, R + h + d.y * ta, d.z * ta)); }
  }
  float ms = dot(n, sol), fase = .75 * (1. + pow(dot(d, sol), 2.)), mie = pow(max(dot(d, sol), 0.), 24.) * .8; vec3 tau = B * max(col, 0.), T = exp(-tau * .9), luz = exp(-B * masaAire(ms + .045) * exp(-hp / H) * .8) * smoothstep(-.16, .06, ms);
  vec3 L = luz * (1. - exp(-tau)) * (fase * .95 + mie) * vec3(1., 1.02, 1.12) + vec3(.02, .035, .07) * (1. - exp(-tau * .5)) * smoothstep(-.32, .02, ms);
  return c * T + L;
}`;

// La bruma de three.js se reemplaza por la nuestra, calculada por vértice (barata) y antes del mapeo de tonos.
export function instalarAire() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG\n${GLSL_AIRE}\nvarying vec3 vAireT; varying vec3 vAireL; varying float vLejos;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n aireEntre((vec4(mvPosition.xyz, 0.) * viewMatrix).xyz, cameraPosition.y, vAireT, vAireL); vLejos = length(mvPosition.xyz);\n#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vAireT; varying vec3 vAireL; varying float vLejos; uniform float uAlto;\n#endif`;
  C.opaque_fragment += `\n#ifdef USE_FOG\n if (uAlto > .001 && vLejos > 2500.) { if (uAlto > .995) discard; gl_FragColor.a *= 1. - uAlto; }\n gl_FragColor.rgb = gl_FragColor.rgb * vAireT + vAireL;\n#endif\n`;
  C.fog_fragment = '';
}
// Engancha los datos del aire a un material y permite tocar su código.
// Cualquier material común que se ponga en el mundo también respira este aire
THREE.Material.prototype.onBeforeCompile = function (s) { if (!this.isShaderMaterial && s.uniforms.fogColor) Object.assign(s.uniforms, U); };
export function conAire(mat, cambio) {
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); if (cambio) cambio(s); }; mat.customProgramCacheKey = () => `aire${cambio || ''}${mat.clave || ''}`; // sin esto, dos materiales parecidos comparten dibujo
  return mat;
}

export const HORAS = { // el: altura del sol en grados. De noche, la que alumbra es la luna.
  amanecer: { nombre: 'Amanecer', el: 4.5, az: [0.84, 0.54], exposicion: 1.05 },
  manana: { nombre: 'Mañana', el: 34, az: [-0.72, 0.62], exposicion: 0.62 },
  tarde: { nombre: 'Tarde', el: 17, az: [-0.86, 0.50], exposicion: 0.74 },
  ocaso: { nombre: 'Atardecer', el: 3.6, az: [0.80, -0.60], exposicion: 1.15 },
  noche: { nombre: 'Noche', el: 30, az: [-0.62, 0.42], exposicion: 0.95, noche: 1 },
};
const UNO = [1, 1, 1], LUNA = [0.055, 0.082, 0.135]; // cuánto queda de cada color a la luz de la luna

// Tiempo: cuánto tapa la nube, cuánta bruma hay abajo, cómo queda el piso
export const TIEMPOS = {
  despejado: { nombre: 'Despejado', cubierto: 0, bruma: 4.5e-6, mojado: 0, nevado: 0, cae: 0 },
  nublado: { nombre: 'Nublado', cubierto: 0.82, bruma: 2.2e-5, mojado: 0, nevado: 0, cae: 0 },
  lluvia: { nombre: 'Lluvia', cubierto: 1, bruma: 1.7e-4, mojado: 1, nevado: 0, cae: 1 },
  bruma: { nombre: 'Bruma', cubierto: 0.9, bruma: 3e-4, mojado: 0, nevado: 0, cae: 0 },
  niebla: { nombre: 'Niebla', cubierto: 1, bruma: 1.1e-3, mojado: 0.6, nevado: 0, cae: 0 },
  nieve: { nombre: 'Nieve', cubierto: 1, bruma: 2.6e-4, mojado: 0.2, nevado: 1, cae: 2 },
};
const BRUMA_LIMPIA = 4.5e-6, TECHO = [1700, 2400]; // entre estas alturas se atraviesa la capa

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
        uniform sampler2D tRuido; ${GLSL_PLANETA}
        uniform vec3 uColSol; uniform float uTiempo, uNoche; varying vec3 vD;
        void main(){
          vec3 d = normalize(vD); vec3 c = colorCielo(d);
          float m = dot(d, uSol);
          // Cirros: hielo a 9 km
          if (d.y > .01 && cameraPosition.y < 9000.) {
            vec2 p = (cameraPosition.xz + d.xz / (d.y + .02) * (9000. - cameraPosition.y)) / 52000. + vec2(uTiempo * .0002, 0.);
            float n = texture2D(tRuido, p * vec2(.55, 1.5)).r * .65 + texture2D(tRuido, p * vec2(1.9, 5.) + .3).g * .35;
            float k = smoothstep(.50, .86, n) * smoothstep(.02, .22, d.y) * .55 * (1. - uNublado);
            c = mix(c, uColSol * (.055 + .10 * pow(max(m, 0.), 6.)) + c * .9, k);
          }
          // Capa cubierta: panza de nube con relieve
          if (uNublado > .01 && d.y > .004) {
            vec2 p = (cameraPosition.xz + d.xz / (d.y + .035) * 1500.) / 9000. + vec2(uTiempo * .0012, 0.);
            float n = texture2D(tRuido, p * .35).r * .55 + texture2D(tRuido, p * 1.3 + .4).r * .30 + texture2D(tRuido, p * 4.1).b * .15; c *= 1. + (n - .5) * 1.5 * uNublado * smoothstep(.0, .16, d.y);
          }
          if (uNoche > 0. && d.y > 0.) { // estrellas, y la Vía Láctea apenas
            float co = sqrt(max(0., 1. - d.y * d.y)); vec2 e = vec2(atan(d.z, d.x) * 90., asin(d.y) * 90.), ce = floor(e), f = fract(e) - .5; float h = fract(sin(dot(ce, vec2(127.1, 311.7))) * 43758.5453), h2 = fract(h * 91.7); vec2 q = f - (vec2(h2, fract(h * 37.3)) - .5) * .7; q.x *= co;
            float br = pow(h, 60.) * 7. + step(.80, h) * .12; c += vec3(.8 + .3 * h2, .92, 1.15 - .3 * h2) * br * smoothstep(.13, .0, length(q)) * uNoche * smoothstep(.0, .25, d.y) * (1. - uNublado);
            float vl = exp(-pow((d.y - .55 - d.x * .55) * 4.5, 2.)); c += vec3(.030, .034, .045) * vl * texture2D(tRuido, d.xy * 1.4).r * uNoche * (1. - uNublado);
          }
          float ya = cameraPosition.y; if (ya > 1500.) { float k = max(smoothstep(9000., 26000., ya), smoothstep(1500., 4000., ya) * smoothstep(.004, -.012, d.y)); if (k > 0.) { vec3 p = colorPlaneta(d, cameraPosition, uSol) * mix(vec3(1.), vec3(.055, .082, .135), uNoche); float lu = dot(p, vec3(.3, .5, .2)); if (ya > 20000. && lu < .5) { float b = (6.36 + ya * 1e-6) * d.y, tap = b < 0. && b * b > ya * 1e-6 * (12.72 + ya * 1e-6) ? 0. : 1.; p += estrellas(vec3(d.x * cos(uGiro / 6.36) + d.y * sin(uGiro / 6.36), d.y * cos(uGiro / 6.36) - d.x * sin(uGiro / 6.36), d.z)) * smoothstep(25000., 90000., ya) * tap * exp(-lu * 9.) * .8; } p = mix(p, colorCielo(normalize(vec3(d.x, .012, d.z))), smoothstep(-.17, -.05, d.y) * (1. - smoothstep(.0, .02, d.y)) * (1. - smoothstep(9000., 24000., ya))); c = mix(c, p, k); } }
          float disco = mix(smoothstep(.99994, .99997, m), smoothstep(.99990, .99993, m) * .10, uNoche) * (1. - uNublado);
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
    this.luz.shadow.mapSize.set(2048, 2048); this.luz.shadow.normalBias = 0.03; this.luz.shadow.bias = -0.0004;
    Object.assign(this.luz.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 420 });
    escena.add(this.luz, this.luz.target);
    this.ambiente = new THREE.HemisphereLight(0xffffff, 0x888888, 1); escena.add(this.ambiente);
    this.pmrem = new THREE.PMREMGenerator(renderer);
  }

  ponerTiempo(t) { this.tiempo = t; U.uBruma.value = t.bruma; U.uMojado.value = t.mojado; U.uNevado.value = t.nevado; }
  ponerHora(h, t = this.tiempo || TIEMPOS.despejado) {
    this.ponerTiempo(t); U.uNoche.value = h.noche ? 1 : 0; this.hora = h; const e = THREE.MathUtils.degToRad(h.el), n = Math.hypot(...h.az);
    U.uSol.value.set((h.az[0] / n) * Math.cos(e), Math.sin(e), (h.az[1] / n) * Math.cos(e));
    this.r.toneMappingExposure = h.exposicion;
    this.tablaSol(); this.alturaTabla = null; this.pend = null; this.actualizar(100); this.mezclar(100); this.ambientar();
  }

  tablaSol() { // transmitancia del sol según altura y ángulo
    const N = 40; this.TS = new Float32Array(N * N * 3); this.NTS = N;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const h = ((i / (N - 1)) ** 2) * 80e3, mu = -0.25 + 1.25 * (j / (N - 1)) ** 1.5, r = RT + h;
      const b = r * mu, disc = b * b - r * r + RT * RT; let o = [0, 0, 0];
      if (disc > 0 && b < 0) { o = [1e3, 1e3, 1e3]; } else {
        const L = -b + Math.sqrt(b * b - r * r + RA * RA), n = 40, ds = L / n; let dr = 0, dm = 0, doz = 0;
        for (let k = 0; k < n; k++) { const s = (k + 0.5) * ds, hh = Math.sqrt(r * r + s * s + 2 * r * s * mu) - RT; dr += Math.exp(-hh / HR) * ds; dm += Math.exp(-hh / HM) * ds; doz += Math.max(0, 1 - Math.abs(hh - 25e3) / 15e3) * ds; }
        o = [0, 1, 2].map((c) => BR[c] * dr + BRUMA_LIMPIA * 1.1 * dm + OZ[c] * doz);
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
    y = Math.min(60e3, Math.max(20, y));
    if (this.alturaTabla !== null && Math.abs(y - this.alturaTabla) < Math.max(150, this.alturaTabla * 0.08)) return false;
    const primera = this.alturaTabla === null; this.alturaTabla = y;
    if (!primera) { this.pend = { y, j: 0 }; return false; }
    this.filas(y, 0, NE); this.cerrar(y); return true;
  }
  filas(y, desde, hasta) {
    const s = U.uSol.value, sH = Math.hypot(s.x, s.z), t = [0, 0, 0], r0 = RT + y, bm = BRUMA_LIMPIA;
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
        const o = (j * NA + i) * 4; const N = this.hora.noche ? LUNA : UNO; this.datos[o] = R * N[0]; this.datos[o + 1] = G * N[1]; this.datos[o + 2] = B * N[2];
      }
    }
  }
  cerrar(y) {
    const t = [0, 0, 0], s = U.uSol.value, F = THREE.DataUtils.toHalfFloat; for (let i = 0; i < this.datos.length; i++) this.media[i] = i % 4 === 3 ? 15360 : F(Math.min(60000, this.datos[i]));
    this.tex.needsUpdate = true;
    // Color del sol y del ambiente con cielo limpio; las nubes se mezclan después
    this.solEn(y, s.y, t); const N = this.hora.noche ? LUNA : UNO; this.sol0 = t.map((v, c) => v * ES * N[c]);
    let a = [0, 0, 0], w = 0;
    for (let j = NE >> 1; j < NE; j++) for (let i = 0; i < NA; i++) { const q = (j / (NE - 1)) * 2 - 1, el = q * q * Math.PI / 2, k = Math.sin(el) * Math.cos(el) * q; w += k; for (let c = 0; c < 3; c++) a[c] += this.datos[(j * NA + i) * 4 + c] * k; }
    this.amb0 = a.map((v) => v / w);
  }
  // Sol y cielo según cuánta nube hay encima. Al atravesar la capa se despeja.
  mezclar(y) {
    U.uAlto.value = THREE.MathUtils.smoothstep(y, 17000, 30000);
    const cub = this.tiempo.cubierto * (1 - THREE.MathUtils.smoothstep(y, TECHO[0], TECHO[1])), s = U.uSol.value, S = this.sol0, A = this.amb0.map((v) => Math.max(v, 0.012)); U.uNublado.value = cub;
    const lum = (A[0] + A[1] + A[2]) / 3 + (S[0] + S[1] + S[2]) / 3 * 0.055 * Math.max(0.12, s.y), g = this.hora.noche ? [0.75, 0.92, 1.2] : [0.95, 1, 1.07], G = g.map((v) => v * lum * 0.92); U.uGris.value.set(...G);
    const d = 1 - 0.955 * cub, t = S.map((v) => v * d); U.uColSol.value.setRGB(...t); const m = Math.max(...t, 1e-5); this.luz.color.setRGB(t[0] / m, t[1] / m, t[2] / m); const nc = this.hora.noche ? 2.6 : 1; this.luz.intensity = m * 0.22 * nc;
    const a = A.map((v, c) => v + (G[c] * 0.95 - v) * cub); this.colorAmbiente = a; const ma = Math.max(...a); this.ambiente.color.setRGB(a[0] / ma, a[1] / ma, a[2] / ma); this.ambiente.intensity = ma * 1.35 * nc;
    const nv = U.uNevado.value, reb = [0.20, 0.17, 0.11].map((k, c) => (k + (0.55 - k) * nv) * (a[c] + t[c] * 0.12 * Math.max(0.1, s.y))); this.ambiente.groundColor.setRGB(reb[0] / ma, reb[1] / ma, reb[2] / ma);
  }

  // Reflejos para los metales
  ambientar() {
    const e = new THREE.Scene(), a = this.colorAmbiente, s = U.uSol.value, cs = U.uColSol.value;
    const suelo = new THREE.Vector3(0.21, 0.19, 0.11).lerp(new THREE.Vector3(0.6, 0.62, 0.66), U.uNevado.value).multiply(new THREE.Vector3(a[0] + cs.r * 0.09 * s.y, a[1] + cs.g * 0.09 * s.y, a[2] + cs.b * 0.09 * s.y)).multiplyScalar(1.5);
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

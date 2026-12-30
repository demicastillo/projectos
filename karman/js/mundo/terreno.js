// Terreno por bandas de distancia. Cada banda tiene baldosas que se reciclan a medida que avanzás.
import * as THREE from 'three';
import { altura, suelo, cercaPista, pintaSuelo, PISTAS, AGUA, ruido } from './relieve.js';
import { U, GLSL_AIRE, conAire } from './cielo.js';
import { Bosque, Pastizal } from './arboles.js';

const paso = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// [ancho, segmentos x, filas de z, detalle de ruido, altura máxima de vuelo a la que se ve]
const BANDAS = [
  { ancho: 1024, nx: 48, z0: 420, z1: -1460, filas: 44, exp: 1.0, det: 7, tope: 1500, sombra: true, arboles: true },
  { ancho: 6144, nx: 80, z0: 900, z1: -1460, filas: 26, exp: 1, det: 7, tope: 1e9, desde: 1400 }, // de alto, sobre la montaña: lo que queda debajo del avión
  { ancho: 6144, nx: 64, z0: -1400, z1: -9200, filas: 46, exp: 1.25, det: 7, tope: 9000 },
  { ancho: 12288, nx: 112, z0: -9000, z1: -20500, filas: 74, exp: 1.0, det: 8, tope: 40000 },
  { ancho: 36864, nx: 128, z0: -20000, z1: -47000, filas: 54, exp: 1.1, det: 7, tope: 1e9 },
  { ancho: 262144, nx: 72, z0: -46000, z1: -330000, filas: 26, exp: 2.0, det: 4, tope: 1e9 },
];

// El suelo se pinta en el momento. De cerca: matas, canto rodado y pasto con relieve. De lejos: bosque, roca y nieve.
const GLSL_SUELO = /* glsl */`
uniform sampler2D tRuido, tGrano, tMontana, tPiso; uniform float uMojado, uNevado; varying vec3 vPos; varying vec3 vNor; varying float vPista; vec3 gInc = vec3(0.);
vec3 lin(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
vec3 colorSuelo(out float mancha){
  vec2 p = vPos.xz; float y = vPos.y; float pend = 1. - vNor.y;
  float dist = length(vPos - cameraPosition);
  vec3 n1 = texture2D(tRuido, p / 5300.).rgb, n2 = texture2D(tRuido, p / 790. + .37).rgb, n3 = texture2D(tRuido, p / 97.).rgb;
  vec3 coiron = lin(186., 158., 92.), pasto = lin(108., 116., 54.), tierra = lin(130., 108., 82.);
  vec3 c; float g; float brote = 0.;
  #ifdef CERCA
    // Dos tamaños de mata girados entre sí para que no se note que se repite
    vec4 q1 = texture2D(tPiso, p / 13.), q2 = texture2D(tPiso, mat2(.86, .51, -.51, .86) * p / 47. + .3), q3 = texture2D(tPiso, mat2(.42, -.91, .91, .42) * p / 171. + .6);
    float k1 = 1. - smoothstep(50., 260., dist), k2 = 1. - smoothstep(240., 900., dist) * .75; float ver = smoothstep(.38, .60, n2.r * .6 + n1.g * .4 + (n3.g - .5) * .25);
    float m1 = clamp((q1.a - .25) / .75, 0., 1.), m2 = clamp((q2.a - .25) / .75, 0., 1.), m3 = clamp((q3.a - .25) / .75, 0., 1.);
    float seco = smoothstep(.56, .72, n2.g * .5 + n3.b * .5);
    c = mix(mix(tierra * 1.05, lin(158., 148., 132.), n3.r * .7), mix(coiron * .72, pasto * .9, ver), .62 - .45 * seco); c *= .42 + 1.05 * mix(.55, q1.b, k1);
    vec3 mata = mix(coiron * 1.12, mix(pasto, lin(92., 104., 56.), n3.g), ver * .8);
    c = mix(c, mata * mix(.80, .30 + 1.35 * q1.b, k1), m1 * (.30 + .70 * k1) * (1. - seco * .4));
    vec3 arb = mix(lin(74., 86., 46.), lin(122., 112., 62.), n3.r); c = mix(c, arb * (.30 + 1.25 * q2.b), m2 * k2 * smoothstep(.40, .62, n3.b * .5 + n2.r * .5) * .85);
    c = mix(c, lin(70., 80., 44.) * (.4 + 1.1 * q3.b), m3 * .55 * smoothstep(.48, .66, n2.b)); brote = m1 * k1;
    gInc = -vec3(q1.r - .5, 0., q1.g - .5) * 1.7 * k1 - vec3(q2.r - .5, 0., q2.g - .5) * (1.5 * k2 * (1. - .5 * k1)) - vec3(q3.r - .5, 0., q3.g - .5) * .8;
    g = mix(.5, q1.b, k1); vec3 roca = mix(lin(94., 86., 80.), lin(142., 130., 118.), n3.b) * (.55 + .8 * g);
    c = mix(c, roca, max(smoothstep(.20, .40, pend + (n3.r - .5) * .14), smoothstep(780., 1150., y + 420. * (n2.r - .5)) * .8));
  #else
    g = mix(texture2D(tGrano, p / 9.).b, .5, smoothstep(60., 420., dist));
    c = mix(coiron, pasto, smoothstep(.40, .62, n2.r * .6 + n1.g * .4)); c = mix(c, tierra, smoothstep(.60, .74, n2.g * .55 + n3.b * .45) * .6); c = mix(c, c * vec3(.62, .74, .60), smoothstep(-3500., -7000., p.y) * .8);
    c *= .62 + .55 * g + .30 * (n3.r - .5);
    // Bosque de lengas y cipreses en las laderas bajas
    float dens = n1.b * .35 + n2.r * .40 + n1.r * .25 + .10 * smoothstep(20., 300., y) + .30 * (texture2D(tRuido, p / 340.).g - .5) + .22 * (n3.g - .5) * exp(-dist / 9000.); float suelto = texture2D(tRuido, p / 97.).b * .6 + texture2D(tRuido, p / 41.).g * .4; c = mix(c, c * vec3(.66, .80, .62), smoothstep(.34, .52, dens) * .85); float bosque = smoothstep(.44, .60, dens + (suelto - .5) * .34) * (1. - smoothstep(820., 1120., y + 260. * (n2.r - .5))) * smoothstep(8., 40., y) * (1. - smoothstep(.30, .46, pend)) * smoothstep(1500., 5000., -p.y);
    float copa = texture2D(tRuido, p / 210.).g; vec3 verde = mix(lin(38., 56., 30.), lin(74., 84., 38.), copa); verde = mix(verde, lin(118., 88., 44.), smoothstep(.42, .80, n2.b * .5 + suelto * .5) * smoothstep(420., 950., y) * .6);
    c = mix(c, verde * (.55 + .9 * copa), bosque);
    // Roca, acarreo y nieve
    float veta = texture2D(tRuido, vec2(p.x / 1700. + p.y / 2900., y / 560. + n2.g * .55 + n1.b * .8)).r; vec3 roca = mix(lin(94., 86., 80.), lin(142., 130., 118.), veta) * (.7 + .5 * n3.g);
    float r = max(smoothstep(.26, .44, pend + (n3.r - .5) * .14), smoothstep(780., 1250., y + 420. * (n2.r - .5)));
    c = mix(c, roca, r * smoothstep(30., 220., y));
    float baja = uNevado * 1000.; float nieve = smoothstep(1080. - baja, 1560. - baja, y + 620. * (n2.r - .5) + 240. * (n3.r - .5)) * (1. - smoothstep(.40, .62, pend + (n3.r - .5) * .10 + (n2.b - .5) * .10));
    c = mix(c, vec3(.80, .85, .92), nieve * (1. - bosque * .45 * uNevado)); brote = bosque * .6;
  #endif
  // Playa de canto rodado y fondo del lago
  float orilla = 1. - smoothstep(${(AGUA + 0.6).toFixed(1)}, ${(AGUA + 4.5).toFixed(1)}, y + (n3.r - .5) * 3.); c = mix(c, lin(150., 142., 128.) * (.45 + .9 * g), orilla);
  c = mix(c, lin(96., 88., 74.), (1. - smoothstep(${(AGUA - 1.2).toFixed(1)}, ${(AGUA + 0.4).toFixed(1)}, y)) * .75);
  #ifdef CERCA
    // Césped cortado del aeródromo, en franjas, con huellas y calvas
    float fr = .5 + .5 * smoothstep(-.15, .15, sin(p.x * .131)); vec4 q4 = texture2D(tPiso, p.yx / 5.3); float hoja = mix(.5, q4.b * .6 + q1.b * .4, k1);
    vec3 ces = mix(lin(110., 118., 56.), lin(128., 132., 66.), fr); ces = mix(ces, lin(158., 142., 88.), smoothstep(.44, .72, n2.g * .4 + n3.r * .6) * .75); ces = mix(ces, tierra, smoothstep(.70, .82, n3.b) * .6);
    float cp = clamp(vPista, 0., 1.); c = mix(c, ces * (.45 + 1.1 * hoja) * (.80 + .4 * n3.g), cp); gInc = mix(gInc, -vec3(q4.r - .5, 0., q4.g - .5) * k1, cp);
  #endif
  // Salar: costra blanca con polígonos
  float sal = clamp(-vPista, 0., 1.);
  if (sal > .01) { vec2 q = p / 5.5 + (n3.rg - .5) * 1.2, e = fract(q) - .5; vec2 id = floor(q); float d1 = 9., d2 = 9.; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 o = vec2(float(i), float(j)), h = fract(sin(vec2(dot(id + o, vec2(127.1, 311.7)), dot(id + o, vec2(269.5, 183.3)))) * 43758.5) - .5; float d = length(o + h * .8 - e); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    float cresta = (1. - smoothstep(.02, .13, d2 - d1)) * (1. - smoothstep(60., 420., dist)); vec3 cs = mix(vec3(.60, .59, .57), vec3(.74, .73, .70), n3.r * .6 + n2.g * .4); cs = mix(cs, vec3(.50, .47, .43), smoothstep(.58, .74, n1.g * .5 + n2.r * .5) * .5); cs = mix(cs * .97, vec3(.86, .86, .85), cresta * .8); c = mix(c, cs, sal); gInc *= 1. - sal * .92; }
  c *= 1. - uMojado * .34;
  float eterna = smoothstep(1420., 1600., y + 110. * (n2.r - .5)); float blanco = max(uNevado, eterna) * smoothstep(.16, .50, vNor.y - .45 + (n3.r - .5) * .7 + (n2.g - .5) * .5) * (1. - brote * .45); c = mix(c, vec3(.74, .79, .87) * (.88 + .24 * g), blanco * .96); gInc *= 1. - blanco * .75;
  // Sombras de nubes que pasan
  float s = texture2D(tRuido, (p + vec2(uTiempo * 7., 0.)) / 11000. + .61).r; mancha = mix(.50, 1., smoothstep(.36, .54, s)); mancha = mix(mancha, 1., max(abs(vPista) * .6, uNublado));
  return c;
}`;

export function materialSuelo(tex, lejos) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); if (!lejos) m.defines = { ...m.defines, CERCA: 1 };
  return conAire(m, (s) => {
    s.uniforms.tMontana = { value: tex.montana }; s.uniforms.tPiso = { value: tex.piso };
    s.vertexShader = 'varying vec3 vPos; varying vec3 vNor; attribute float pista; varying float vPista;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vPos = (modelMatrix * vec4(position, 1.)).xyz; vNor = normal; vPista = pista;
        { vec2 dc = vPos.xz - cameraPosition.xz; transformed.y -= dot(dc, dc) / 12742000.; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTiempo, uNublado; float gMancha = 1.;\n${GLSL_SUELO}`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = colorSuelo(gMancha);')
      .replace('#include <normal_fragment_maps>', lejos ? `{ vec3 nm = texture2D(tMontana, vPos.xz / 2600.).xyz * 2. - 1.; vec3 nb = texture2D(tMontana, vPos.zx / 690.).xyz * 2. - 1.;
          float k = smoothstep(40., 600., vPos.y); normal = normalize(normal + (viewMatrix * vec4(vec3(nm.x + nb.x * .7, 0., -(nm.y + nb.y * .7)) * .75 * k, 0.)).xyz); }` : 'normal = normalize(normal + (viewMatrix * vec4(gInc, 0.)).xyz);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= gMancha;');
  });
}

export class Terreno {
  constructor(escena, tex, calidad, renderer) {
    this.grupo = new THREE.Group(); escena.add(this.grupo); this.tex = tex;
    this.matCerca = materialSuelo(tex, false); this.matLejos = materialSuelo(tex, true);
    this.bandas = BANDAS.map((b, i) => ({ ...b, baldosas: new Map(), libres: [], mat: i < 1 ? this.matCerca : this.matLejos, zs: this.filas(b) }));
    this.cola = []; this.calidad = calidad;
    this.arboles = new Bosque(this.grupo, tex, calidad, renderer); this.pasto = new Pastizal(this.grupo, tex, calidad);
    this.agua(tex.agua);
  }
  filas(b) { const f = []; for (let i = 0; i <= b.filas; i++) f.push(b.z0 + (b.z1 - b.z0) * Math.pow(i / b.filas, b.exp)); return f; }

  agua(tNormal) {
    const zs = [40000, 14000, 5000, 1800, 420, -300, -500, -800, -1200, -1800, -2600, -3800, -5500, -8000, -12000, -20000, -47000], xs = []; for (let i = -24; i <= 24; i++) xs.push(Math.sign(i) * Math.pow(Math.abs(i) / 24, 1.6) * 60000);
    const pos = [], ix = []; zs.forEach((z) => xs.forEach((x) => pos.push(x, 0, z)));
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < xs.length - 1; j++) { const a = i * xs.length + j, c = a + xs.length; ix.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    this.reflejo = new THREE.WebGLRenderTarget(1024, 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); // con reducciones: el reflejo se ablanda donde el agua está picada
    this.camReflejo = new THREE.PerspectiveCamera(40, 4, 50, 400000); this.xReflejo = null;
    this.matAgua = new THREE.ShaderMaterial({
      uniforms: { ...U, tAgua: { value: tNormal }, tReflejo: { value: this.reflejo.texture }, uTan: { value: Math.tan(THREE.MathUtils.degToRad(20)) }, uCielo: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vec3 q = vP; vec2 dc = q.xz - cameraPosition.xz; q.y -= dot(dc, dc) / 12742000.; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
      fragmentShader: `${GLSL_AIRE} uniform sampler2D tAgua, tReflejo, tRuido; uniform vec3 uColSol, uCielo; uniform float uTiempo, uTan, uAlto; varying vec3 vP;
        void main(){
          vec3 rel = vP - cameraPosition; float dist = length(rel); vec3 d = rel / dist; float t = uTiempo;
          vec2 a = texture2D(tAgua, vP.xz / 61. + vec2(t * .013, t * .006)).xy - .5, b = texture2D(tAgua, vP.zx / 17. - vec2(t * .021, t * .017)).xy - .5, e = texture2D(tAgua, vP.xz / 410. + t * .002).xy - .5;
          float racha = smoothstep(.35, .65, texture2D(tRuido, vP.xz / 2600. + t * .0015).r);
          t = uTiempo; vec2 o = (a * exp(-dist / 1500.) + b * exp(-dist / 260.) + e * (.25 + .85 * exp(-dist / 2600.))) * mix(.22, .62, racha) * clamp(-d.y * 5. + .06, .10, 1.);
          vec3 n = normalize(vec3(o.x, 1., o.y)); vec3 r = reflect(d, n); r.y = abs(r.y) + .002 + .05 * smoothstep(600., 6000., dist) * racha;
          float f = .02 + .98 * pow(1. - max(dot(-d, n), 0.), 5.); f = min(f, .92);
          vec3 refl = colorCielo(normalize(r));
          if (r.z < -.05) { vec2 q = vec2(r.x / -r.z / (uTan * 4.), r.y / -r.z / uTan) * .5 + .5; if (q.x > .0 && q.x < 1. && q.y < 1.) { vec4 m = texture2D(tReflejo, q, 1.6); refl = mix(refl, m.rgb, smoothstep(.05, .45, -r.z) * smoothstep(0., .22, q.x) * smoothstep(1., .78, q.x) * smoothstep(1., .9, q.y)); } }
          vec3 fondo = vec3(.012, .062, .078) * (uCielo * 1.2 + uColSol * .055 * uSol.y);
          vec3 c = mix(fondo, refl, f);
          float brillo = pow(max(dot(r, uSol), 0.), mix(420., 160., smoothstep(200., 2500., dist))) * mix(26., 9., smoothstep(200., 2500., dist)) + pow(max(dot(r, uSol), 0.), 60.) * .35; c += uColSol * brillo * f * .5;
          vec3 T, L; aireEntre(rel, cameraPosition.y, T, L); c = c * T + L; gl_FragColor = vec4(c, 1. - uAlto);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.lago = new THREE.Mesh(g, this.matAgua); this.lago.position.y = AGUA; this.lago.frustumCulled = false; this.lago.renderOrder = 0; this.grupo.add(this.lago);
  }

  crear(banda, k) {
    const nx = banda.nx, nz = banda.filas, w = nx + 1;
    let m = banda.libres.pop();
    if (!m) {
      const g = new THREE.BufferGeometry(), n = w * (nz + 1), ix = new Uint16Array(nx * nz * 6); let o = 0;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('pista', new THREE.BufferAttribute(new Float32Array(n), 1));
      for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * w + j, c = a + w; ix[o++] = a; ix[o++] = a + 1; ix[o++] = c; ix[o++] = a + 1; ix[o++] = c + 1; ix[o++] = c; }
      g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(banda.ancho / 2, 500, (banda.z0 + banda.z1) / 2), Math.hypot(banda.ancho / 2, (banda.z0 - banda.z1) / 2) + 2500);
      m = new THREE.Mesh(g, banda.mat); m.receiveShadow = !!banda.sombra; this.grupo.add(m);
    }
    m.position.set(k * banda.ancho, 0, 0); m.visible = false; banda.baldosas.set(k, m);
    return { banda, m, k, fila: 0, H: new Float32Array((w + 2) * (nz + 3)) };
  }
  // Genera de a filas, con un presupuesto de tiempo, para no trabar el dibujo.
  trabajar(ms) {
    const fin = performance.now() + ms;
    while (this.cola.length && performance.now() < fin) {
      const t = this.cola[0]; if (t.bosque) { if (this.arboles.seguir(t.bosque, 60)) this.cola.shift(); continue; }
      const { banda: b, m, k, H } = t, nx = b.nx, nz = b.filas, w = nx + 1, dx = b.ancho / nx, x0 = k * b.ancho, W = w + 2;
      const zz = (i) => (i < 0 ? b.zs[0] + (b.zs[0] - b.zs[1]) : i > nz ? b.zs[nz] + (b.zs[nz] - b.zs[nz - 1]) : b.zs[i]);
      if (t.fila < nz + 3) { const z = zz(t.fila - 1), o = t.fila * W; for (let j = 0; j < W; j++) H[o + j] = altura(x0 + (j - 1) * dx, z, b.det); t.fila++; continue; }
      const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, Q = m.geometry.attributes.pista.array;
      for (let i = 0; i <= nz; i++) { const z = zz(i), dz = zz(i - 1) - zz(i + 1); for (let j = 0; j < w; j++) {
        const o = (i + 1) * W + j + 1, q = i * w + j, h = H[o]; let nxv = -(H[o + 1] - H[o - 1]) / (2 * dx), nzv = -(H[o - W] - H[o + W]) / dz; const l = 1 / Math.sqrt(nxv * nxv + nzv * nzv + 1);
        P[q * 3] = j * dx; P[q * 3 + 1] = h; P[q * 3 + 2] = z; N[q * 3] = nxv * l; N[q * 3 + 1] = l; N[q * 3 + 2] = nzv * l;
        Q[q] = pintaSuelo(x0 + j * dx, z);
      } }
      // Las costuras entre bandas se tapan bajando la primera fila de la banda siguiente
      if (!b.arboles) for (let j = 0; j < w; j++) P[j * 3 + 1] -= b.ancho * 0.0012;
      for (const a of ['position', 'normal', 'pista']) m.geometry.attributes[a].needsUpdate = true;
      m.visible = true; m.userData.lista = true; this.cola.shift();
      if (b.arboles) this.cola.unshift({ banda: b, m, k, fila: 1e6, bosque: this.arboles.empezar(k, b.ancho) });
      if (!b.arboles) this.xReflejo = null;
    }
    return this.cola.length;
  }
  actualizar(cam, y, ms = 2.2) {
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
    const E = cam.matrixWorld.elements, de = E[10] > 0.2 ? -E[8] / E[10] : 0, ty = Math.abs(de) > 0.15 ? Math.max(-1.6, Math.min(1.6, de * 1.35)) : 0; // cuánto mira de costado
    const cx = this.foco ?? cam.position.x, alt = y - Math.max(0, suelo(cx)); // cuánto falta hasta el piso, no hasta el mar
    for (const b of this.bandas) {
      const ver = b.desde ? alt > b.desde && y < 30000 : b.arboles ? alt < b.tope : y < b.tope, lejos = Math.max(300, Math.min(-b.z1, Math.max(-b.z0 + (b.z0 - b.z1) * 0.5, y * 4)) + 300);
      const r = (tan + 0.42) * lejos + 200, a = Math.floor((cx - r + Math.min(0, ty) * lejos) / b.ancho), z = Math.floor((cx + r + Math.max(0, ty) * lejos) / b.ancho);
      for (const [k, m] of b.baldosas) if (!ver || k < a - 1 || k > z + 1) { this.cola = this.cola.filter((t) => t.m !== m); m.visible = false; m.userData.lista = false; b.baldosas.delete(k); b.libres.push(m); if (b.arboles) this.arboles.quitar(k); }
      if (ver) for (let k = a; k <= z; k++) if (!b.baldosas.has(k)) this.cola.push(this.crear(b, k));
    }
    if (this.cola.length > 1) { this.cola.sort((p, q) => (q.fila > 0) - (p.fila > 0) || p.banda.ancho - q.banda.ancho || Math.abs((p.k + .5) * p.banda.ancho - cx) - Math.abs((q.k + .5) * q.banda.ancho - cx)); }
    this.trabajar(ms); this.lago.position.x = Math.round(cx / 500) * 500; this.lago.visible = true;
  }
  // Panorama lejano para el reflejo del lago: se redibuja solo cada tanto.
  reflejar(renderer, escena, x, ocultar) {
    if (this.cola.length || (this.xReflejo !== null && Math.abs(x - this.xReflejo) < 500)) return;
    this.xReflejo = x; const c = this.camReflejo; c.position.set(x, AGUA + 3, -900); c.lookAt(x, AGUA + 3, -2000); c.updateMatrixWorld();
    const vis = ocultar.map((o) => o.visible); ocultar.forEach((o) => { o.visible = false; }); this.lago.visible = false;
    const tm = renderer.toneMapping, sm = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.reflejo); renderer.render(escena, c); renderer.setRenderTarget(null);
    renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = sm; ocultar.forEach((o, i) => { o.visible = vis[i]; }); this.lago.visible = true;
  }
  // Muy arriba el paisaje cercano se disuelve sobre el planeta, sin puntitos
  colorAgua(a) { const q = U.uAlto.value > .001; if (this.disuelto !== q) { this.disuelto = q; for (const b of this.bandas) b.mat.transparent = q; this.matAgua.transparent = q; } this.matAgua.uniforms.uCielo.value.set(...a); }
}

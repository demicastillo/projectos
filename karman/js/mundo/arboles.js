// Árboles, matas y pastos. Cada especie se arma rama por rama; los de cerca son modelos y los de lejos,
// una foto que el propio juego les saca al arrancar. Ninguno sale igual a otro: cambia el modelo, el tamaño, la inclinación y el color.
import * as THREE from 'three';
import { altura, cercaPista, AGUA, ruido, PISTAS, salarEn } from './relieve.js';
import { U, conAire } from './cielo.js';

const azar = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const mez = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const CEL = (i) => [(i % 4) / 4, i < 4 ? 0.5 : 0]; // celda de la lámina de follaje

class Armador {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.ix = []; }
  vert(p, n, uv, c) { this.p.push(...p); this.n.push(...n); this.uv.push(...uv); this.c.push(...c); }
  // Tronco o rama: tubo que se afina
  palo(a, b, r0, r1, col, lados = 5) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, w = d.map((v) => v / L); const u = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let s = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; const ls = Math.hypot(...s); s = s.map((v) => v / ls); const t = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]];
    const base = this.p.length / 3; for (const [q, r, luz] of [[a, r0, 0.7], [b, r1, 1]]) for (let i = 0; i < lados; i++) { const g = i / lados * 6.2832, x = Math.cos(g), y = Math.sin(g), n = s.map((v, k) => v * x + t[k] * y); this.vert([q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r], n, [0, 0], [...col.map((v) => v * luz), 0]); }
    for (let i = 0; i < lados; i++) { const j = (i + 1) % lados; this.ix.push(base + i, base + lados + i, base + j, base + j, base + lados + i, base + lados + j); }
  }
  // Manojo de hojas: una hoja de la lámina con la luz calculada como si la copa fuera un volumen
  manojo(c, tam, dir, giro, celda, centro, radio, luz) {
    const [cu, cv] = CEL(celda), L = Math.hypot(...dir) || 1, up = dir.map((v) => v / L); let s = [Math.cos(giro), 0, Math.sin(giro)]; const k = s[0] * up[0] + s[2] * up[2]; s = [s[0] - up[0] * k, -up[1] * k, s[2] - up[2] * k]; const ls = Math.hypot(...s) || 1; s = s.map((v) => v / ls); const base = this.p.length / 3;
    for (const [i, j] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { const p = [0, 1, 2].map((q) => c[q] + (s[q] * i + up[q] * (j - 0.35)) * tam); let n = p.map((v, q) => (v - centro[q]) / radio[q]); const ln = Math.hypot(...n) || 1, dentro = lim(ln, 0, 1); n = n.map((v) => v / ln); this.vert(p, n, [cu + (i + 0.5) * 0.246 + 0.002, cv + j * 0.496 + 0.002], [luz * mez(0.45, 1.08, dentro) * mez(0.72, 1.05, n[1] * 0.5 + 0.5), 0, 0, 1]); }
    this.ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('tinte', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.ix); return g; }
}

const CORTEZA = [0.13, 0.105, 0.085], CORTEZA_GRIS = [0.19, 0.175, 0.16];
// Todas miden 1 de alto; el ancho sale de la especie.
function lenga(r) { // tronco torcido, copa ancha en pisos sueltos
  const A = new Armador(), ti = (r() - .5) * .16, tz = (r() - .5) * .1, h = 0.45 + r() * 0.12; A.palo([0, -.03, 0], [ti * .5, h * .5, tz * .5], .022, .017, CORTEZA_GRIS); A.palo([ti * .5, h * .5, tz * .5], [ti, h, tz], .017, .012, CORTEZA_GRIS);
  const n = 7 + (r() * 3 | 0), cen = [ti, .64, tz], rad = [.36, .34, .34];
  for (let i = 0; i < n; i++) { const f = i / (n - 1), g = i * 2.4 + r(), R = mez(.27, .07, f * f) * (.8 + r() * .5), y = mez(.40, .93, f), c = [ti + Math.cos(g) * R, y, tz + Math.sin(g) * R]; A.palo([ti * mez(.8, 1, f), mez(h * .75, Math.min(h + .3, y), f), tz], c, .009, .004, CORTEZA_GRIS, 3); const m = i < n - 2 ? 4 : 3; for (let k = 0; k < m; k++) { const a = r() * 6.28, q = .09 * r() + .04; A.manojo([c[0] + Math.cos(a) * q, c[1] + (r() - .5) * .08, c[2] + Math.sin(a) * q], .25 + r() * .08, [Math.cos(a) * .55, .8, Math.sin(a) * .55], r() * 3.14, 0, cen, rad, .82 + r() * .36); } } return A.geometria();
}
function coihue(r) { // alto, con las ramas en bandejas
  const A = new Armador(), ti = (r() - .5) * .06; A.palo([0, -.02, 0], [ti, .5, 0], .02, .014, CORTEZA_GRIS, 6); A.palo([ti, .5, 0], [ti * 1.4, .95, 0], .014, .004, CORTEZA_GRIS);
  const pisos = 6 + (r() * 2 | 0), cen = [ti, .62, 0], rad = [.3, .42, .3]; for (let i = 0; i < pisos; i++) { const f = i / (pisos - 1), y = mez(.32, .95, f), R = mez(.27, .06, f) * (.75 + r() * .5), br = f > .85 ? 2 : 3 + (r() * 2 | 0), g0 = r() * 6; for (let k = 0; k < br; k++) { const g = g0 + k / br * 6.28 + r() * .6, x = ti + Math.cos(g) * R, z = Math.sin(g) * R, yy = y + (r() - .5) * .05; A.palo([ti, y - .05, 0], [x, yy, z], .006, .002, CORTEZA_GRIS, 3); for (let m = 0; m < 2; m++) A.manojo([mez(ti, x, .62 + m * .4), yy + r() * .02, mez(0, z, .62 + m * .4)], .19 + r() * .06, [Math.cos(g) * 1.1, .55, Math.sin(g) * 1.1], g + 1.57 + (r() - .5), 0, cen, rad, .7 + r() * .3); } } return A.geometria();
}
function cipres(r) { // columna cónica, de punta fina
  const A = new Armador(), g = .15 + r() * .08; A.palo([0, -.02, 0], [0, .9, 0], .018, .003, CORTEZA); const n = 34, cen = [0, .42, 0], rad = [g, .55, g]; for (let i = 0; i < n; i++) { const f = i / (n - 1), y = mez(.05, .88, Math.pow(f, .92)), R = g * Math.pow(1 - f, .75) * (.45 + r() * .4), a = i * 2.4 + r() * .7, t = mez(.27, .14, f) * (.85 + r() * .3); A.manojo([Math.cos(a) * R, y, Math.sin(a) * R], t, [Math.cos(a) * mez(.55, .15, f), 1, Math.sin(a) * mez(.55, .15, f)], r() * 3.14, 1, cen, rad, .85 + r() * .4); } return A.geometria();
}
function nire(r) { // bajo, de muchos troncos
  const A = new Armador(), t = 3 + (r() * 3 | 0), cen = [0, .55, 0], rad = [.52, .48, .5]; for (let i = 0; i < t; i++) { const g = i / t * 6.28 + r(), R = .16 + r() * .26, c = [Math.cos(g) * R, .5 + r() * .28, Math.sin(g) * R]; A.palo([Math.cos(g) * .03, -.03, Math.sin(g) * .03], [c[0] * .7, c[1] * .6, c[2] * .7], .02, .012, CORTEZA, 4); A.palo([c[0] * .7, c[1] * .6, c[2] * .7], c, .012, .006, CORTEZA, 3); for (let k = 0; k < 6; k++) { const a = r() * 6.28, q = .15 * Math.sqrt(r()); A.manojo([c[0] + Math.cos(a) * q, c[1] + (r() - .45) * .22, c[2] + Math.sin(a) * q], .30 + r() * .1, [Math.cos(a) * .6, .8, Math.sin(a) * .6], r() * 3.14, 2, cen, rad, .8 + r() * .4); } } return A.geometria();
}
function seco(r) { const A = new Armador(); const ti = (r() - .5) * .2; A.palo([0, -.03, 0], [ti * .6, .55, 0], .022, .014, [.30, .285, .265], 5); A.palo([ti * .6, .55, 0], [ti, .95, 0], .014, .003, [.34, .32, .30], 4); for (let i = 0; i < 9; i++) { const g = r() * 6.28, y = .3 + r() * .55, L = .1 + r() * .2; A.palo([ti * y, y, 0], [ti * y + Math.cos(g) * L, y + .04 + r() * .14, Math.sin(g) * L], .007, .0015, [.33, .31, .29], 3); } return A.geometria(); }

const ESPECIES = [ // [armar, variantes, alto mínimo, alto máximo, medio ancho de la foto]
  { f: lenga, v: 4, h: [9, 17], a: .52 }, { f: coihue, v: 3, h: [15, 27], a: .46 }, { f: cipres, v: 3, h: [8, 17], a: .34 }, { f: nire, v: 3, h: [3, 6.5], a: .68 }, { f: seco, v: 2, h: [7, 13], a: .4 },
];
// Colores de fines de verano: verdes que ya se pasan al ocre y al rojo
const TINTES = [
  (r, o) => (r() < o ? [2.0 + r() * .5, .95 + r() * .3, .5] : r() < o ? [1.7, 1.32, .55] : [.82 + r() * .32, .80 + r() * .20, .62 + r() * .25]),
  (r) => [.60 + r() * .2, .66 + r() * .18, .60 + r() * .2], (r) => [.82 + r() * .35, .84 + r() * .25, .9 + r() * .3],
  (r, o) => (r() < o * 1.8 ? [1.35 + r() * .4, .55 + r() * .25, .35] : [.8 + r() * .3, .85 + r() * .2, .7]), () => [1, 1, 1],
];
const FILAS = 4, COLS = 4;

export const LUZ_HOJA = `
 { vec3 nw = normalize(vNorM); float tr = pow(max(dot(normalize(vPosM - cameraPosition), uSol), 0.), 3.); normal = normalize((viewMatrix * vec4(nw + vec3(0., .25, 0.), 0.)).xyz); vTras = tr * .55; }`;
function materialHoja(mapa, cambio, extra = {}) {
  return conAire(new THREE.MeshLambertMaterial({ map: mapa, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true, ...extra }), (s) => {
    s.vertexShader = 'attribute vec4 tinte; varying vec4 vTinte; varying vec3 vNorM, vPosM, vTono; uniform float uTiempo, uSoplo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTinte = tinte; vTono = vec3(1.); mat4 mM = modelMatrix;
      #ifdef USE_INSTANCING
        mM = modelMatrix * instanceMatrix;
      #endif
      vNorM = normalize(mat3(mM) * normal); vPosM = (mM * vec4(position, 1.)).xyz;
      transformed.x += position.y * position.y * (.012 * sin(uTiempo * 1.7 + vPosM.x * .21 + vPosM.z * .13) * (.3 + abs(uSoplo) * .10) + uSoplo * .0016);`);
    s.fragmentShader = 'varying vec4 vTinte; varying vec3 vNorM, vPosM, vTono; uniform vec3 uSol; uniform float uNevado; float vTras = 0.;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n if (vTinte.a > .5) { diffuseColor.rgb *= vTinte.r * vTono * 1.5; } else { diffuseColor = vec4(vTinte.rgb, 1.); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .88), uNevado * smoothstep(-.1, .55, normalize(vNorM).y) * .85);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + LUZ_HOJA)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse += diffuseColor.rgb * directLightColorSeguro() * vTras * vTinte.a;')
      .replace('void main() {', 'vec3 directLightColorSeguro(){\n #if NUM_DIR_LIGHTS > 0\n return directionalLights[0].color * .32;\n #else\n return vec3(0.);\n #endif\n}\nvoid main() {');
    cambio?.(s);
  });
}
const conTono = (s) => { s.vertexShader = 'attribute vec3 tono;\n' + s.vertexShader.replace('vTono = vec3(1.);', 'vTono = tono;'); };

// Le saca a cada modelo una foto de frente y las junta en una lámina
function fotografiar(renderer, modelos, tex) {
  const T = 384, rt = new THREE.WebGLRenderTarget(T * COLS, T * FILAS, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); rt.texture.anisotropy = 4;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { m: { value: tex } }, vertexShader: 'attribute vec4 tinte; varying vec4 t; varying vec2 v; void main(){ t = tinte; v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D m; varying vec4 t; varying vec2 v; void main(){ vec4 c = texture2D(m, v, -.6); if (t.a > .5) { if (c.a < .4) discard; c.rgb *= t.r * .75; } else c.rgb = t.rgb; gl_FragColor = vec4(sqrt(clamp(c.rgb, 0., 1.)), 1.); }' });
  const e = new THREE.Scene(), c = new THREE.OrthographicCamera(-.5, .5, 1.02, -.02, -5, 5), color = new THREE.Color(), alfa = renderer.getClearAlpha(); renderer.getClearColor(color); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const au = renderer.autoClear;
  renderer.setRenderTarget(rt); renderer.setClearColor(new THREE.Color().setRGB(.36, .40, .24), 0); renderer.clear(); renderer.autoClear = false;
  modelos.forEach((m, i) => { const o = new THREE.Mesh(m.geo, mat); e.add(o); c.left = -m.a; c.right = m.a; c.updateProjectionMatrix(); rt.viewport.set((i % COLS) * T, Math.floor(i / COLS) * T, T, T); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(e, c); e.remove(o); });
  rt.scissorTest = false; rt.viewport.set(0, 0, T * COLS, T * FILAS); renderer.setRenderTarget(null); renderer.autoClear = au; renderer.toneMapping = tm; renderer.setClearColor(color, alfa); mat.dispose(); return rt.texture;
}

export class Bosque {
  constructor(grupo, tex, calidad, renderer) {
    this.grupo = grupo; this.tex = tex; this.usados = new Map(); this.libres = []; this.dens = calidad.arboles; let i = 0; this.modelos = [];
    ESPECIES.forEach((e, k) => { for (let v = 0; v < e.v; v++) this.modelos.push({ geo: e.f(azar(911 + k * 77 + v * 13)), esp: k, a: e.a, id: i++ }); });
    this.modelos.forEach((m) => { m.geo.computeBoundingSphere(); });
    this.mat3d = materialHoja(tex.follaje, conTono);
    const foto = fotografiar(renderer, this.modelos, tex.follaje), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -.02, 0, 1, -.02, 0, 1, 1.02, 0, -1, 1.02, 0], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); this.plano = q;
    this.matFoto = conAire(new THREE.MeshLambertMaterial({ map: foto, alphaTest: .4, alphaToCoverage: true }), (s) => {
      s.vertexShader = 'attribute vec4 sitio, tono4; varying vec3 vTono; varying vec2 vQ; varying vec3 vPosM;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n { float t = tono4.w, esp = abs(t) - 1.; vec2 c = uv; if (t < 0.) c.x = 1. - c.x; vMapUv = (c * .985 + .0075 + vec2(mod(esp, ${COLS}.), floor(esp / ${COLS}.))) / vec2(${COLS}., ${FILAS}.); vQ = uv * 2. - 1.; vTono = tono4.rgb; }`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 0., 1.);')
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x * sitio.w * ANCHO(tono4.w), position.y * sitio.w, 0.) + sitio.xyz; vPosM = (modelMatrix * vec4(transformed, 1.)).xyz;')
        .replace('void main() {', `float ANCHO(float t){ int i = int(abs(t) - .5); ${this.modelos.map((m) => `if (i == ${m.id}) return ${m.a.toFixed(2)};`).join(' ')} return .5; }\nvoid main() {`);
      s.fragmentShader = 'varying vec3 vTono, vPosM; varying vec2 vQ; uniform vec3 uSol; uniform float uNevado; float vTras = 0.;\n' + s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuseColor.rgb * diffuseColor.rgb * 2.; diffuseColor.rgb *= vTono; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .88), uNevado * smoothstep(-.2, .8, vQ.y + dot(diffuseColor.rgb, vec3(3.)) - .5) * .55);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n { vec3 nw = normalize(vec3(vQ.x * .95, vQ.y * .75 + .25, .62)); normal = normalize((viewMatrix * vec4(nw, 0.)).xyz); diffuseColor.rgb *= .62 + .38 * smoothstep(-1., .5, vQ.y); }');
    });
    this.matSombra = this.sombra();
  }
  sombra() {
    return conAire(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), (s) => { s.vertexShader = 'varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = position.xz;'); s.fragmentShader = 'varying vec2 vS; uniform float uNublado;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor = vec4(.012, .016, .02, .62 * (1. - uNublado * .75) * (1. - smoothstep(.15, 1., length(vS))));').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, diffuseColor.a);'); });
  }
  nuevo() {
    const n = this.nFoto = Math.round(1100 * this.dens), g = new THREE.InstancedBufferGeometry(); g.index = this.plano.index; g.attributes.position = this.plano.attributes.position; g.attributes.uv = this.plano.attributes.uv; g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('sitio', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('tono4', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(512, 40, -700), 940);
    const lejos = new THREE.Mesh(g, this.matFoto), o = new THREE.Group(); o.add(lejos); this.max3 = 26; const cerca = this.modelos.map((m) => { const q = new THREE.BufferGeometry(); q.index = m.geo.index; for (const k in m.geo.attributes) q.attributes[k] = m.geo.attributes[k]; q.setAttribute('tono', new THREE.InstancedBufferAttribute(new Float32Array(this.max3 * 3), 3)); const i = new THREE.InstancedMesh(q, this.mat3d, this.max3); i.boundingSphere = new THREE.Sphere(new THREE.Vector3(512, 20, -150), 540); o.add(i); return i; });
    const ps = new THREE.PlaneGeometry(2, 2); ps.rotateX(-Math.PI / 2); const som = new THREE.InstancedMesh(ps, this.matSombra, 260); som.boundingSphere = new THREE.Sphere(new THREE.Vector3(512, 20, -200), 600); som.renderOrder = 1; o.add(som); this.grupo.add(o); return { o, lejos, cerca, som };
  }
  // Devuelve un trabajo que se hace de a poquito
  empezar(k, ancho) { const m = this.libres.pop() || this.nuevo(); m.o.visible = false; m.lejos.geometry.instanceCount = 0; m.cerca.forEach((c) => { c.count = 0; }); m.som.count = 0; m.o.position.set(k * ancho, 0, 0); this.usados.set(k, m); return { m, k, ancho, r: azar((k * 7919 + 104729) >>> 0), i: 0, n: 0, ns: 0 }; }
  seguir(t, vueltas) {
    const { m, k, ancho, r } = t, A = m.lejos.geometry.attributes, S = A.sitio.array, C = A.tono4.array, tope = this.nFoto * 4; M ??= new THREE.Matrix4();
    for (let q = 0; q < vueltas && t.i < tope && t.n < this.nFoto; q++, t.i++) {
      const cerca = t.i < tope * 0.16, x = r() * ancho, z = cerca ? -30 - r() * 260 : -290 - Math.pow(r(), 1.25) * 1120, X = k * ancho + x, p = cercaPista(X), a = r(), b = r(); if (salarEn(X, z) > .05 || (X > 2700 && X < 4400 && z > -300) || (X > 15250 && X < 15620 && z > -110)) continue;
      const masa = ruido(X / 420, z / 420) * .62 + ruido(X / 130 + 7, z / 130) * .38; if (masa < (cerca ? .16 : -.02) + a * .26) continue; if (p > .02 && z > -330) continue; if (PISTAS.some((w) => X > w.x0 - 300 && X < w.x1 + 300 && z > -420)) continue;
      const y = altura(X, z, 6); if (y < AGUA + 3.2 || y > 880 + ruido(X / 300, z / 300) * 160) continue; const orilla = y < 14, tipo = ruido(X / 700 + 31, z / 500 + 4);
      let e = b < .035 ? 4 : orilla ? (b < .5 ? 1 : b < .75 ? 3 : 0) : tipo > .18 ? (b < .8 ? 2 : 0) : masa < .16 ? (b < .72 ? 3 : 0) : b < .72 ? 0 : b < .84 ? 3 : b < .93 ? 2 : 1; const E = ESPECIES[e], jov = r(), h = mez(E.h[0], E.h[1], jov * jov * .5 + jov * .5) * (r() < .16 ? .55 : 1), otono = .10 + .22 * lim(ruido(X / 260 + 3, z / 260) + .2, 0, 1) + lim(y / 900, 0, .3), c = TINTES[e](r, otono);
      let base = 0; for (let j = 0; j < e; j++) base += ESPECIES[j].v; const id = base + (r() * E.v | 0), mod = m.cerca[id];
      if (cerca && mod.count < this.max3) { Q ??= new THREE.Quaternion(); EU ??= new THREE.Euler(); V1 ??= new THREE.Vector3(); V2 ??= new THREE.Vector3(); EU.set((r() - .5) * .09, r() * 6.28, (r() - .5) * .09 - .02); const w = h * (.86 + r() * .3); mod.setMatrixAt(mod.count, M.compose(V1.set(x, y - .15, z), Q.setFromEuler(EU), V2.set(w, h, w))); mod.geometry.attributes.tono.setXYZ(mod.count, ...c); mod.count++;
        if (t.ns < 260 && e !== 4) { const s = U.uSol.value, l = lim(.35 / Math.max(.12, s.y), .3, 1.8) * h, R = E.a * w * .85; EU.set(0, Math.atan2(s.z, -s.x), 0); m.som.setMatrixAt(t.ns++, M.compose(V1.set(x - s.x * l * .8, y + .35, z - s.z * l * .8), Q.setFromEuler(EU), V2.set(R + l * .75, 1, R))); } continue; }
      const o = t.n * 4; S[o] = x; S[o + 1] = y - .2; S[o + 2] = z; S[o + 3] = h; C[o] = c[0]; C[o + 1] = c[1]; C[o + 2] = c[2]; C[o + 3] = (id + 1) * (r() < .5 ? -1 : 1); t.n++;
    }
    if (t.i < tope && t.n < this.nFoto) return false;
    m.lejos.geometry.instanceCount = t.n; A.sitio.needsUpdate = A.tono4.needsUpdate = true; m.cerca.forEach((c) => { c.instanceMatrix.needsUpdate = true; c.geometry.attributes.tono.needsUpdate = true; c.visible = c.count > 0; }); m.som.count = t.ns; m.som.instanceMatrix.needsUpdate = true; m.o.visible = true; return true;
  }
  quitar(k) { const m = this.usados.get(k); if (m) { m.o.visible = false; this.usados.delete(k); this.libres.push(m); } }
}
let M, Q, EU, V1, V2;

// Pastos, coirones y matas alrededor del avión. Se reciclan por parcelas de 16 m.
const PARC = 16, NP = 17, POR = 78;
export class Pastizal {
  constructor(grupo, tex, calidad) {
    const pos = [], nor = [], uv = [], ix = []; for (const a of [0.35, 1.95]) { const b = pos.length / 3, c = Math.cos(a) / 2, s = Math.sin(a) / 2; pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); for (let i = 0; i < 4; i++) nor.push(0, 1, .25); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.por = Math.round(POR * Math.min(1.4, calidad.arboles)); const n = NP * this.por; this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('sitio', this.A); g.setAttribute('tono4', this.B); g.instanceCount = n; this.parc = new Array(NP).fill(null);
    const m = conAire(new THREE.MeshLambertMaterial({ map: tex.follaje, side: THREE.DoubleSide, alphaTest: .36, alphaToCoverage: true }), (s) => {
      s.vertexShader = 'attribute vec4 sitio, tono4; varying vec3 vTono; varying float vAlto; uniform float uTiempo, uSoplo;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n { float c = floor(tono4.w); vMapUv = uv * vec2(.246, .496) + vec2(c * .25 + .002, .002); vTono = tono4.rgb; vAlto = uv.y; }')
        .replace('#include <begin_vertex>', `float gi = sitio.x * 3.7; mat2 R = mat2(cos(gi), sin(gi), -sin(gi), cos(gi)); vec3 transformed = position * sitio.w; transformed.xz = R * transformed.xz; float d = abs(modelMatrix[3][0] + sitio.x - cameraPosition.x); transformed *= 1. - smoothstep(80., 128., d);
          transformed.x += uv.y * uv.y * sitio.w * (uSoplo * .022 + sin(uTiempo * 2.6 + sitio.x * .5 + sitio.z * .3) * (.03 + abs(uSoplo) * .012)); transformed += sitio.xyz;`);
      s.fragmentShader = 'varying vec3 vTono; varying float vAlto; uniform float uNevado, uMojado; uniform vec3 uSol;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vTono * (.50 + .75 * vAlto) * (1. - uMojado * .3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .88), uNevado * vAlto * .7);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize((viewMatrix * vec4(vec3(0., .8, .1) + uSol * .5, 0.)).xyz);');
    });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; grupo.add(this.o);
  }
  llenar(i, k) {
    const r = azar((k * 48271 + 7) >>> 0), A = this.A.array, B = this.B.array; let o = i * this.por * 4; this.parc[i] = k;
    for (let j = 0; j < this.por; j++, o += 4) {
      const X = (k + r()) * PARC, pista = PISTAS.find((p) => X > p.x0 - 120 && X < p.x1 + 120), cerca = cercaPista(X); let z = pista ? -(pista.ancho / 2 + 2.5) - Math.pow(r(), 1.4) * 95 : 14 - Math.pow(r(), 1.25) * 110; const a = r(), b = r(), c = r(); let esc = 0, y = 0, cel = 0, t = [1, 1, 1];
      const mancha = ruido(X / 23, z / 23) + ruido(X / 7 + 9, z / 7) * .5; if (pista?.base && z < -56 && X > 400 && X < 1200) z = -9999;
      if (z > -900 && salarEn(X, z) < .05 && !(X > 2850 && X < 4250 && z < -30) && mancha > (cerca > .6 ? .05 : -.45) * (1 + a)) { y = altura(X, z, 6); if (y > AGUA + 1.4 && y < 1350) { if (cerca > .6) { cel = 3; esc = .22 + b * .34; t = [1.0 + c * .4, 1 + c * .2, .8]; if (a > .93) { cel = 0; esc = .5 + b * .3; } } else { cel = a < .70 ? 0 : a < .82 ? 3 : a < .92 ? 1 : 2; esc = cel === 0 ? .45 + b * .55 : cel === 3 ? .3 + b * .4 : .6 + b * 1.1; const v = .75 + c * .55; t = [v, v * (.92 + b * .12), v * .9]; } } }
      A[o] = X; A[o + 1] = y - .04; A[o + 2] = z; A[o + 3] = esc; B[o] = t[0]; B[o + 1] = t[1]; B[o + 2] = t[2]; B[o + 3] = cel + .1;
    }
  }
  actualizar(x, alto, d) {
    this.o.visible = alto < 90 && d < 170; if (!this.o.visible) return; const c = Math.round(x / PARC), x0 = this.x0 ?? c * PARC; let cambio = false;
    // El origen se corre cada tanto para no perder precisión lejos de casa
    if (this.x0 === undefined || Math.abs(x - x0) > 4000) { this.x0 = c * PARC; this.parc.fill(null); }
    for (let k = c - (NP >> 1); k <= c + (NP >> 1); k++) { const i = ((k % NP) + NP) % NP; if (this.parc[i] !== k) { this.llenar(i, k); const A = this.A.array; for (let j = 0, o = i * this.por * 4; j < this.por; j++, o += 4) A[o] -= this.x0; cambio = true; } }
    this.o.position.x = this.x0; if (cambio) this.A.needsUpdate = this.B.needsUpdate = true;
  }
}

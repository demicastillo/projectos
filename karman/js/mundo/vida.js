// La gente y las cosas que se mueven en el aeródromo. Todo se dibuja de a grupos: una sola orden por tipo.
import * as THREE from 'three';
import { U, conAire } from './cielo.js';
import { malla, tubo, caja, unir } from '../modelos/formas.js';

const lim = (v, a, b) => Math.min(b, Math.max(a, v)), mez = (a, b, t) => a + (b - a) * t;
// Junta piezas con color, número de miembro (para moverlo) y si toma el color de la ropa
function armar(lista) {
  const g = unir(lista.map((p) => p.g)), n = g.attributes.position.count, c = new Float32Array(n * 4), m = new Float32Array(n * 3), col = new THREE.Color(); let o = 0;
  for (const p of lista) { col.set(p.c ?? 0xffffff); for (let i = 0; i < p.g.attributes.position.count; i++, o++) { c.set([col.r, col.g, col.b, p.ropa || 0], o * 4); m.set([p.m || 0, p.px || 0, p.py || 0], o * 3); } }
  g.setAttribute('tinte', new THREE.BufferAttribute(c, 4)); g.setAttribute('miembro', new THREE.BufferAttribute(m, 3)); return g;
}
const bola = (x, y, z, r, ex = 1, ey = 1, ez = 1) => { const g = new THREE.SphereGeometry(r, 8, 6); g.scale(ex, ey, ez); g.translate(x, y, z); return g; };

// Persona mirando a +x. Miembros: 1 y 2 piernas, 3 y 4 brazos.
function persona() {
  const P = 0x8d6448, L = [];
  for (const [l, m] of [[1, 1], [-1, 2]]) { L.push({ g: tubo([0, .88, l * .09], [0.02, .46, l * .1], .085, .068, 7), ropa: 2, m, py: .88 }, { g: tubo([.02, .47, l * .1], [0, .07, l * .1], .068, .052, 7), ropa: 2, m, py: .88 }, { g: caja(.05, .045, l * .1, .27, .09, .1), c: 0x1c1714, m, py: .88 }); }
  const torso = malla([[.86, .10, .15], [1.02, .115, .165], [1.22, .125, .19], [1.40, .10, .195], [1.47, .055, .08]].map(([y, a, b]) => Array.from({ length: 8 }, (_, i) => { const t = i / 8 * 6.2832; return [Math.cos(t) * a, y, Math.sin(t) * b]; })), { tapaInicio: true, tapaFin: true }); L.push({ g: torso, ropa: 1 });
  for (const [l, m] of [[1, 3], [-1, 4]]) L.push({ g: tubo([0, 1.40, l * .2], [-.02, 1.13, l * .235], .055, .046, 6), ropa: 1, m, py: 1.4 }, { g: tubo([-.02, 1.13, l * .235], [.05, .88, l * .22], .046, .036, 6), ropa: 1, m, py: 1.4 }, { g: bola(.06, .84, l * .22, .045), c: P, m, py: 1.4 });
  L.push({ g: tubo([0, 1.45, 0], [.01, 1.54, 0], .05, .05, 6), c: P }, { g: bola(.015, 1.62, 0, .105, .95, 1.15, .82), c: P }, { g: bola(-.01, 1.685, 0, .112, 1.08, .62, .95), ropa: 3 }, { g: caja(.11, 1.685, 0, .1, .015, .15), ropa: 3 }); return armar(L);
}
function perro() { const C = 0xb98a4e, L = [{ g: tubo([-.3, .42, 0], [.25, .46, 0], .1, .13, 7), c: C }, { g: tubo([.24, .5, 0], [.4, .64, 0], .075, .06, 6), c: C }, { g: bola(.46, .67, 0, .085, 1.2, .9, .85), c: C }, { g: tubo([.5, .65, 0], [.62, .62, 0], .045, .03, 5), c: 0x3a2a1c }, { g: tubo([-.3, .46, 0], [-.52, .64, 0], .025, .012, 4), c: 0xe9dcc2, m: 3, px: -.3, py: .46 }]; for (const [x, l, m] of [[.2, 1, 1], [.2, -1, 2], [-.24, 1, 2], [-.24, -1, 1]]) L.push({ g: tubo([x, .42, l * .07], [x, .02, l * .07], .035, .022, 5), c: l > 0 ? C : 0xe9dcc2, m, px: x, py: .42 }); for (const l of [1, -1]) L.push({ g: caja(.42, .76, l * .05, .04, .07, .04), c: 0x5d4224 }); return armar(L); }

const rueda = (x, z, r, a = .2) => { const g = new THREE.CylinderGeometry(r, r, a, 14); g.rotateX(Math.PI / 2); g.translate(x, r, z); const t = new THREE.CylinderGeometry(r * .5, r * .5, a + .02, 10); t.rotateX(Math.PI / 2); t.translate(x, r, z); return [{ g, c: 0x141414 }, { g: t, c: 0xc9c2ae }]; };
function jeep() { const V = 0x4b5638; const L = [{ g: caja(0, .72, 0, 3.1, .34, 1.35), c: V }, { g: caja(1.05, 1.0, 0, 1.0, .28, 1.2), c: V }, { g: caja(1.56, .86, 0, .08, .5, 1.2), c: 0x343d28 }, { g: caja(-.95, 1.05, .62, 1.1, .34, .08), c: V }, { g: caja(-.95, 1.05, -.62, 1.1, .34, .08), c: V }, { g: caja(-.1, 1.12, .3, .1, .5, .45), c: 0x54402a }, { g: caja(-.1, 1.12, -.3, .1, .5, .45), c: 0x54402a }, { g: caja(.05, .95, 0, .45, .12, 1.1), c: 0x54402a }, { g: tubo([.52, 1.12, -.62], [.42, 1.62, -.62], .03, .03, 5), c: V }, { g: tubo([.52, 1.12, .62], [.42, 1.62, .62], .03, .03, 5), c: V }, { g: caja(.42, 1.62, 0, .05, .05, 1.28), c: V }, { g: caja(1.62, .98, .42, .06, .18, .18), c: 0xfff3cf }, { g: caja(1.62, .98, -.42, .06, .18, .18), c: 0xfff3cf },
  { g: bola(-.02, 1.72, -.3, .12), c: 0x8d6448 }, { g: tubo([-.06, 1.0, -.3], [-.02, 1.6, -.3], .19, .13, 7), c: 0x37506b }]; for (const x of [1.02, -1.02]) for (const z of [.62, -.62]) L.push(...rueda(x, z, .38)); return armar(L); }
function tractor() { const R = 0xa8331b; const L = [{ g: caja(.75, 1.05, 0, 1.7, .6, .6), c: R }, { g: caja(1.62, 1.0, 0, .08, .55, .55), c: 0xd8d2c0 }, { g: tubo([.8, 1.3, .18], [.8, 1.95, .18], .04, .04, 6), c: 0x222222 }, { g: caja(-.45, 1.1, 0, .5, .12, .5), c: 0x222222 }, { g: tubo([-.45, 1.15, 0], [-.4, 1.7, 0], .19, .13, 7), c: 0x6a5a3c }, { g: bola(-.38, 1.83, 0, .12), c: 0x8d6448 }, { g: bola(-.39, 1.9, 0, .13, 1.1, .5, 1), c: 0x2b2a28 }, { g: caja(-3.4, .85, 0, 2.6, .12, 1.7), c: 0x8a6b43 }, { g: caja(-3.4, 1.05, .82, 2.6, .3, .06), c: 0x8a6b43 }, { g: caja(-3.4, 1.05, -.82, 2.6, .3, .06), c: 0x8a6b43 }, { g: tubo([-.8, .6, 0], [-2.1, .75, 0], .05, .05, 5), c: 0x333333 }]; for (let i = 0; i < 4; i++) L.push({ g: caja(-4.2 + i * .55, 1.18 + (i % 2) * .1, (i % 2) * .4 - .2, .5, .5, .6), c: [0x7a5a34, 0x51603a, 0x8c7b5a, 0x7a5a34][i] }); for (const z of [.55, -.55]) L.push(...rueda(-.5, z, .68, .3), ...rueda(1.3, z * .8, .36), ...rueda(-3.4, z * 1.5, .38)); return armar(L); }
// Piper PA-11: ala alta, tela amarilla
function piper() {
  const A = 0xe0a21a, sec = [[1.55, .55, .28, .30], [1.2, .55, .36, .40], [.4, .60, .40, .52], [-.6, .60, .38, .55], [-2.2, .55, .22, .30], [-4.4, .55, .05, .12]], anillo = ([x, y, a, b]) => Array.from({ length: 10 }, (_, i) => { const t = i / 10 * 6.2832; return [x, 1.0 + y + Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), .7) * b, Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), .7) * a]; });
  const L = [{ g: malla(sec.map(anillo), { tapaInicio: true, tapaFin: true }), c: A }, { g: caja(.15, 2.18, 0, 1.6, .11, 10.7), c: A }, { g: caja(-4.1, 1.62, 0, 1.0, .05, 2.9), c: A }, { g: caja(-4.35, 2.0, 0, .9, .85, .05), c: A }, { g: caja(.35, 1.88, .39, 1.5, .34, .04), c: 0x22343a }, { g: caja(.35, 1.88, -.39, 1.5, .34, .04), c: 0x22343a }, { g: caja(1.62, 1.55, 0, .06, 1.9, .12), c: 0x5a3a20 }, { g: bola(1.62, 1.55, 0, .12), c: 0x111111 }, { g: caja(-1.6, 1.58, .27, 1.7, .10, .01), c: 0x111111 }, { g: caja(-1.6, 1.58, -.27, 1.7, .10, .01), c: 0x111111 }];
  for (const l of [1, -1]) { L.push({ g: tubo([.6, 1.15, l * .3], [.5, 2.12, l * 2.9], .035, .03, 5), c: A }, { g: tubo([-.3, 1.15, l * .3], [-.2, 2.12, l * 2.9], .03, .03, 5), c: A }, { g: tubo([.7, 1.1, l * .3], [.75, .32, l * .85], .04, .03, 5), c: 0x222222 }); const r = rueda(.75, l * .92, .3, .16); L.push(...r); } L.push({ g: tubo([-4.4, 1.45, 0], [-4.6, 1.2, 0], .03, .03, 4), c: 0x222222 }); return armar(L).applyMatrix4(new THREE.Matrix4().makeRotationZ(.13)).translate(0, .06, 0);
}

const MOV = `attribute vec4 tinte; attribute vec3 miembro; varying vec4 vTin; varying float vClaro;
  attribute vec4 iPos, iAnda; attribute vec3 iR1, iR2, iR3; // x, y, z, rumbo · fase, paso, saludo, tamaño
  mat2 giroM(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
`;
function materialVida() {
  return conAire(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), (s) => {
    s.vertexShader = MOV + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; float mi = miembro.x, sg = (mi == 1. || mi == 4.) ? 1. : -1.; float ang = 0.;
        if (mi > .5) { ang = sg * sin(iAnda.x) * iAnda.y * (mi < 2.5 ? .55 : .42); if (mi > 2.5 && mi < 3.5 && iAnda.z > 0.) ang = mix(ang, 2.75 + sin(iAnda.x * 1.6) * .32, iAnda.z); objectNormal.xy = giroM(ang) * objectNormal.xy; } float ch = cos(iPos.w), sh = sin(iPos.w); objectNormal = vec3(ch * objectNormal.x + sh * objectNormal.z, objectNormal.y, -sh * objectNormal.x + ch * objectNormal.z);`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; if (mi > .5) { transformed.xy -= miembro.yz; transformed.xy = giroM(ang) * transformed.xy; transformed.xy += miembro.yz; } transformed.y += abs(sin(iAnda.x)) * .035 * iAnda.y; transformed *= iAnda.w; transformed = vec3(ch * transformed.x + sh * transformed.z, transformed.y, -sh * transformed.x + ch * transformed.z) + iPos.xyz;
        vTin = vec4(tinte.a < .5 ? tinte.rgb : tinte.a < 1.5 ? iR1 : tinte.a < 2.5 ? iR2 : iR3, 1.);`);
    s.fragmentShader = 'varying vec4 vTin;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb = vTin.rgb;');
  });
}
class Grupo { // varias copias de lo mismo en una sola orden de dibujo
  constructor(padre, geo, mat, n) { const g = this.g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.attributes[k] = geo.attributes[k]; const at = (k, t) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t); g.setAttribute(k, a); return a; }; this.P = at('iPos', 4); this.A = at('iAnda', 4); this.R = ['iR1', 'iR2', 'iR3'].map((k) => at(k, 3)); g.instanceCount = n; this.n = n; this.o = new THREE.Mesh(g, mat); this.o.frustumCulled = false; padre.add(this.o); }
  poner(i, x, y, z, rumbo, fase = 0, paso = 0, saludo = 0, tam = 1) { this.P.setXYZW(i, x, y, z, rumbo); this.A.setXYZW(i, fase, paso, saludo, tam); this.P.needsUpdate = this.A.needsUpdate = true; }
  ropa(i, ...c) { c.forEach((h, k) => { const q = new THREE.Color(h); this.R[k].setXYZ(i, q.r, q.g, q.b); }); }
}

const ROPAS = [[0x3f5878, 0x3f5878, 0x2a2f36], [0x7a7358, 0x7a7358, 0x4a3a28], [0x8c3526, 0x3a3c42, 0x1e1e20], [0xd9cfb4, 0x4b4436, 0x6b5a3c], [0x4e5d3a, 0x4e5d3a, 0x39452c], [0x2e4a4f, 0x57503f, 0x8a7a55], [0xb9b19a, 0x2c3038, 0x2c3038], [0x6d3f52, 0x35323a, 0x2a1d18]];
export class Vida {
  constructor(escena, part) {
    this.e = new THREE.Group(); escena.add(this.e); this.part = part; const mat = materialVida(); let s = 5; const r = this.r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    // Quién está y qué hace. ruta: por dónde camina; sin ruta, se queda mirando los aviones.
    const G = (x, z, o = {}) => ({ x, z, rumbo: -Math.PI / 2, fase: r() * 6, tam: .96 + r() * .08, saludo: 0, i: 0, espera: r() * 4, ...o });
    this.gente = [G(584, -26, { mira: 1 }), G(586.4, -27.4, { mira: 1, tam: .9 }), G(508, -36, { ruta: [[508, -36], [540, -78], [560, -118], [530, -84]] }), G(560, -92, { ruta: [[560, -92], [612, -104], [600, -88]] }), G(604, -109, { mira: 1 }), G(640, -98, { ruta: [[640, -98], [712, -122], [736, -120], [690, -88]] }), G(500, -80.5, {}), G(497, -88.5, { rumbo: 0.6 }), G(790, -118, { ruta: [[790, -118], [846, -120], [822, -130]] }), G(832, -138, { mira: 1 }), G(834, -137, { mira: 1, tam: .72 }), G(1010, -118, { ruta: [[1010, -118], [1052, -122], [1030, -90]] }), G(1100, -96, { mira: 1 }),
      G(24330, -40, { mira: 1 }), G(24334, -41, { mira: 1, tam: .7 }), G(24352, -55, { ruta: [[24352, -55], [24310, -52], [24330, -48]] })];
    this.personas = new Grupo(this.e, persona(), mat, this.gente.length); this.gente.forEach((_, i) => this.personas.ropa(i, ...ROPAS[(i * 5 + 1) % ROPAS.length]));
    this.perro = { x: 590, z: -24, rumbo: 0, fase: 0, v: 0 }; this.gPerro = new Grupo(this.e, perro(), mat, 1);
    this.autos = [{ g: new Grupo(this.e, jeep(), mat, 1), ruta: [[430, -100], [450, -76], [700, -72], [980, -74], [1130, -84], [1130, -104], [900, -110], [700, -104], [480, -108]], v: 9, d: 60 }, { g: new Grupo(this.e, tractor(), mat, 1), ruta: [[560, -84], [820, -90], [960, -96], [940, -112], [760, -112], [590, -100]], v: 3.6, d: 10 }];
    this.quietos = new Grupo(this.e, piper(), mat, 3); this.quietos.poner(0, 500, 0, -84, 2.5); this.quietos.poner(1, 1020, 0, -100, 2.1); this.quietos.poner(2, 24290, 0, -48, 2.4);
    this.autos.forEach((a) => { a.L = a.ruta.map((p, i) => { const q = a.ruta[(i + 1) % a.ruta.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }); a.T = a.L.reduce((x, y) => x + y); });
    this.aves(); this.bandera(); this.t = 0; this.humo = 0;
  }
  // Teros que levantan vuelo cuando te acercás, y un par de cóndores que aprovechan las corrientes
  aves() {
    const g = new THREE.InstancedBufferGeometry(), w = [], c = []; const tri = (a, b, d, k, ala) => { w.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) c.push(k, ala[i]); };
    for (const l of [1, -1]) { tri([.16, 0, l * .04], [-.14, 0, l * .04], [.06, 0, l * .42], .25, [0, 0, 1]); tri([-.14, 0, l * .04], [-.05, 0, l * .44], [.06, 0, l * .42], .12, [0, 1, 1]); tri([.06, 0, l * .42], [-.05, 0, l * .44], [-.10, 0, l * .80], .02, [1, 1, 2]); } tri([.34, .01, 0], [-.18, 0, .06], [-.18, 0, -.06], .5, [0, 0, 0]); tri([.34, .01, 0], [-.18, .06, 0], [-.18, -.06, 0], .35, [0, 0, 0]); tri([-.16, 0, 0], [-.42, 0, .09], [-.42, 0, -.09], .8, [0, 0, 0]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(c, 2)); const n = 17; this.avA = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.avB = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('iA', this.avA); g.setAttribute('iB', this.avB); g.instanceCount = n;
    const m = conAire(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), (s) => { s.uniforms.uAmbA = this.uAmb = { value: new THREE.Vector3(1, 1, 1) }; s.vertexShader = 'attribute vec2 q; attribute vec4 iA, iB; varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', `float al = q.y * iB.y, sn = sin(iB.x) * al; vec3 p = position; if (iB.y < .02) p.z *= .18; p.y += abs(p.z) * sn * .75 + (iB.w > 2. ? abs(p.z) * .12 : 0.); p *= iB.w; float ch = cos(iA.w), sh = sin(iA.w); vec3 transformed = vec3(ch * p.x + sh * p.z, p.y, -sh * p.x + ch * p.z) + iA.xyz; vK = q.x;`); s.fragmentShader = 'varying float vK; uniform vec3 uAmbA;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb = uAmbA * mix(.12, 1.15, vK);'); });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.e.add(o); this.av = Array.from({ length: n }, (_, i) => (i < 13 ? { ox: 700 + (i < 7 ? 0 : 560) + this.r() * 34, oz: -26 - this.r() * 16, tam: .62, f: this.r() * 6, est: 0 } : { condor: 1, cx: 640 + (i % 2) * 2600, cz: -520, y: 190 + i * 9, rad: 90 + i * 12, tam: 4.2, f: this.r() * 6, a: this.r() * 6 })); this.av.forEach((v) => { v.x = v.ox; v.y ??= 0; v.z = v.oz; v.r = this.r() * 6; });
  }
  bandera() {
    const c = document.createElement('canvas'); c.width = 192; c.height = 120; const x = c.getContext('2d'); x.fillStyle = '#6ea9d8'; x.fillRect(0, 0, 192, 120); x.fillStyle = '#f4f1e6'; x.fillRect(0, 40, 192, 40); x.fillStyle = '#d99a1c'; x.beginPath(); x.arc(96, 60, 9, 0, 7); x.fill(); for (let i = 0; i < 16; i++) { x.save(); x.translate(96, 60); x.rotate(i * Math.PI / 8); x.fillRect(-1.2, 9, 2.4, 7); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(4.2, 2.6, 18, 4); g.translate(2.1, 0, 0);
    const m = conAire(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }), (s) => { s.vertexShader = 'uniform float uTiempo, uSoplo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float f = clamp(abs(uSoplo) / 7., .12, 1.), u = position.x; transformed.z += sin(u * 2.4 - uTiempo * (3. + f * 6.)) * .22 * u / 4.2 * (.4 + f); transformed.y -= (1. - f) * u * .75; transformed.x = u * (.35 + .65 * f) * (uSoplo < 0. ? -1. : 1.); }`); });
    for (const [px, pz, h] of [[566, -44, 11], [24344, -52, 8]]) { const o = new THREE.Mesh(g, m); o.position.set(px, h - 1.5, pz); this.e.add(o); const q = new THREE.Mesh(armar([{ g: tubo([0, 0, 0], [0, h, 0], .09, .05, 7), c: 0xe8e4d8 }, { g: bola(0, h + .08, 0, .12), c: 0xd99a1c }, { g: caja(0, .15, 0, .9, .3, .9), c: 0xb8b2a0 }]), new THREE.MeshLambertMaterial()); q.geometry.deleteAttribute('miembro'); q.geometry.setAttribute('color', new THREE.BufferAttribute(q.geometry.attributes.tinte.array, 4)); q.material = conAire(new THREE.MeshLambertMaterial({ vertexColors: true })); q.position.set(px, 0, pz); this.e.add(q); }
  }
  actualizar(dt, t, a, viento, amb) {
    const x = a.x, cerca = x > -2600 && x < 4600, condor = x > 22000 && x < 27500; this.e.visible = (cerca || condor) && a.y < 2600; if (!this.e.visible) return; dt = Math.min(dt, .05);
    // Gente
    this.gente.forEach((g, i) => {
      const dx = x - g.x, d = Math.hypot(dx, a.y - 1, g.z); let paso = 0; const cercaAv = d < 170 && Math.abs(a.vx) > 12;
      if (g.ruta && !(cercaAv && a.y > 6)) { if (g.espera > 0) g.espera -= dt; else { const q = g.ruta[g.i], ex = q[0] - g.x, ez = q[1] - g.z, L = Math.hypot(ex, ez); if (L < .4) { g.i = (g.i + 1) % g.ruta.length; g.espera = 1.5 + this.r() * 6; } else { const v = 1.35; g.x += ex / L * v * dt; g.z += ez / L * v * dt; g.fase += v * dt * 4.4; g.meta = Math.atan2(-ez, ex); paso = 1; } } } else if (g.mira || cercaAv) g.meta = Math.atan2(g.z, dx) ;
      if (g.meta !== undefined) { let e = g.meta - g.rumbo; e -= Math.round(e / 6.2832) * 6.2832; g.rumbo += e * Math.min(1, dt * 4); } g.saludo += ((cercaAv && !a.estrellado && (g.mira || a.y > 3) ? 1 : 0) - g.saludo) * Math.min(1, dt * 3); if (g.saludo > .02) g.fase += dt * 5; this.personas.poner(i, g.x, 0, g.z, g.rumbo, g.fase, paso, g.saludo > .02 ? g.saludo : 0, g.tam);
    });
    // El perro corre al avión hasta que no le da más
    { const p = this.perro, v = a.vx, corre = a.enSuelo && Math.abs(v) > 1.2 && Math.abs(x - p.x) < 60 && x > 200 && x < 1700 && Math.abs(v) < 34; const meta = corre ? Math.sign(v) * Math.min(12.5, Math.abs(v) + 1.5) : lim((590 - p.x) * .4, -3, 3); p.v += (meta - p.v) * Math.min(1, dt * 1.6); if (Math.abs(p.v) < .15) p.v = 0; p.x += p.v * dt; p.fase += Math.abs(p.v) * dt * 2.6; const s = p.v < -.1 ? Math.PI : p.v > .1 ? 0 : p.rumbo; p.rumbo += (s - p.rumbo) * Math.min(1, dt * 6); this.gPerro.poner(0, p.x, 0, p.z, p.rumbo, p.v ? p.fase : t * 9, p.v ? Math.min(1.3, .5 + Math.abs(p.v) * .08) : 0, p.v ? 0 : .12); }
    for (const q of this.autos) { q.d = (q.d + q.v * dt) % q.T; let d = q.d, i = 0; while (d > q.L[i]) d -= q.L[i++]; const A = q.ruta[i], B = q.ruta[(i + 1) % q.ruta.length], u = d / q.L[i], r = Math.atan2(-(B[1] - A[1]), B[0] - A[0]); q.r ??= r; let e = r - q.r; e -= Math.round(e / 6.2832) * 6.2832; q.r += e * Math.min(1, dt * 1.6); q.g.poner(0, mez(A[0], B[0], u), Math.sin(t * 17 + q.v) * .012, mez(A[1], B[1], u), q.r); }
    // Aves
    this.av.forEach((v, i) => {
      if (v.condor) { v.a += dt * 11 / v.rad; v.x = v.cx + Math.cos(v.a) * v.rad; v.z = v.cz + Math.sin(v.a) * v.rad * .6; const al = Math.sin(t * .13 + v.f) > .93 ? 1 : .06; v.f2 = (v.f2 || 0) + dt * 6; this.avA.setXYZW(i, v.x, v.y + Math.sin(t * .1 + v.f) * 12, v.z, -v.a - Math.PI / 2); this.avB.setXYZW(i, v.f2, al, 0, v.tam); return; }
      const d = Math.hypot(x - v.x, a.y - v.y); if (v.est === 0) { if (d < 75 && Math.abs(a.vx) > 8) { v.est = 1; v.vx = 7 + this.r() * 5; v.vy = 3 + this.r() * 3; v.vz = -5 - this.r() * 7; v.vx *= Math.sign(a.vx) || 1; } if (this.r() < dt * .25) { v.x += (this.r() - .5) * .8; v.z += (this.r() - .5) * .6; v.r = this.r() * 6; } this.avA.setXYZW(i, v.x, .22, v.z, v.r); this.avB.setXYZW(i, 0, 0, 0, v.tam); return; }
      v.est += dt; v.f += dt * 17; v.vy += ((v.est < 7 ? 1.2 : -.6) - v.vy) * dt * .4; v.x += v.vx * dt; v.y = Math.max(0, v.y + v.vy * dt); v.z += v.vz * dt; if (v.est > 3) v.vz += dt * 1.4; if (v.est > 22) { Object.assign(v, { x: v.ox, y: 0, z: v.oz, est: d < 260 ? 21 : 0 }); } this.avA.setXYZW(i, v.x, v.y, v.z, Math.atan2(-v.vz, v.vx)); this.avB.setXYZW(i, v.f + i, 1, 0, v.tam);
    }); this.avA.needsUpdate = this.avB.needsUpdate = true; if (this.uAmb) this.uAmb.value.set(...amb);
    this.humo -= dt; if (this.humo < 0 && Math.abs(x - 820) < 900) { this.humo = .22; this.part.echar('chimenea', 829, 7.6, -152, viento * .3, 1, 0, .7); }
  }
}

// El hangar es el menú: se toca el avión, la libreta, el mapa, el banco o la radio y la cámara va hasta ahí.
// La luz viene precalculada (herramientas/hangar.py) en tres capas que se mezclan según la hora: cielo, sol y lámparas.
import * as THREE from 'three';
import { U } from './mundo/cielo.js';

export const EN_MUNDO = new THREE.Vector3(655, 0, 47); // dónde está parado el hangar en la base
const TOPES = { cielo: 1, sol: 0.953, lamparas: 0.515 };    // los imprime hangar.py al hornear
const V3 = (a) => new THREE.Vector3(...a), lim = (v, a, b) => Math.min(b, Math.max(a, v));

export async function cargarHangar(avance) {
  const l = new THREE.TextureLoader(), b = fetch('recursos/hangar.json').then((r) => { if (!r.ok) throw new Error('hangar'); return r.json(); }).then((d) => Uint8Array.from(atob(d.mallas), (q) => q.charCodeAt(0)).buffer);
  const T = {}; await Promise.all(Object.keys(TOPES).map(async (k) => { const t = await l.loadAsync(`recursos/hangar-${k}.webp`); t.anisotropy = 2; T[k] = t; avance?.(); })); return { bin: await b, T };
}
function leerMalla(bin) {
  const n = new DataView(bin).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))); let o = 4 + n; const g = new THREE.BufferGeometry(), N = h.n;
  const at = (nombre, Tipo, k) => { g.setAttribute(nombre, new THREE.BufferAttribute(new Tipo(bin, o, N * k), k, true)); o += N * k * Tipo.BYTES_PER_ELEMENT; };
  at('aP', Uint16Array, 4); at('aN', Int8Array, 4); at('aC', Uint8Array, 4); at('aL', Uint16Array, 2); g.setIndex(new THREE.BufferAttribute(new (h.ancho === 4 ? Uint32Array : Uint16Array)(bin, o, h.t), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 30); return { g, h };
}

const LUZ = /* glsl */`
uniform sampler2D tCie, tSol, tLam; uniform vec3 uCie, uSolC, uLam, uAfuera; varying vec2 vL; varying vec3 vP;
vec3 luzEn(vec2 u){ float a = texture2D(tCie, u).r, b = texture2D(tSol, u).r, c = texture2D(tLam, u).r; return uCie * a * a * ${TOPES.cielo.toFixed(3)} + uSolC * b * b * ${TOPES.sol.toFixed(3)} + uLam * c * c * ${TOPES.lamparas.toFixed(3)}; }
// Lo que se ve en un reflejo: el portón abierto, las chapas traslúcidas y las lámparas
vec3 reflejo(vec3 p, vec3 r, float a){
  float s = .10 + a * a * 7.; vec3 c = uCie * .035 + uLam * .02;
  if (r.z < -.01) { vec3 h = p + r * ((-9. - p.z) / r.z); c += uAfuera * smoothstep(9.6 + s, 9.6 - s, abs(h.x)) * smoothstep(6. + s, 6. - s, h.y) * smoothstep(-s, s, h.y) / (1. + a * a * 2.5); }
  if (r.y > .02) { vec3 h = p + r * ((7.7 - p.y) / r.y); float w = s * .7, f = abs(fract((h.z + 9.) / 4.182 - .75) - .5) * 4.182; c += uCie * .8 * smoothstep(1.3 + w, 1.3 - w, abs(abs(h.x) - 6.2)) * smoothstep(1.05 + w, 1.05 - w, f) * step(-9., h.z) * step(h.z, 14.) / (1. + a * 5.); }
  return c;
}`;
const FIN = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;`;

export class Hangar {
  constructor(esc, datos, papeles) {
    this.esc = esc; this.r = esc.r; this.s = new THREE.Scene(); this.c = new THREE.PerspectiveCamera(37, 2, 0.08, 120); this.papeles = papeles; this.t = 0; this.foco = 'general'; this.mezcla = 0;
    const { g, h } = leerMalla(datos.bin); this.h = h; const T = datos.T, tr = U.tRuido, tg = U.tGrano;
    this.u = { tCie: { value: T.cielo }, tSol: { value: T.sol }, tLam: { value: T.lamparas }, uCie: { value: new THREE.Vector3(1, 1, 1) }, uSolC: { value: new THREE.Vector3() }, uLam: { value: new THREE.Vector3() }, uAfuera: { value: new THREE.Vector3(1, 1, 1) }, tRuido: tr, tGrano: tg, uMojado: U.uMojado, uTiempo: U.uTiempo, uFoco: { value: 0 }, uLibre: { value: 0 },
      uLo: { value: V3(h.lo) }, uTam: { value: V3(h.hi).sub(V3(h.lo)) }, uPote0: { value: V3(h.hojas.pote0.p) }, uPoteD: { value: V3(h.hojas.pote1.p).sub(V3(h.hojas.pote0.p)) }, uPotes: { value: papeles.pinturas.map((p) => new THREE.Color(p.c)) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `attribute vec4 aP, aN, aC; attribute vec2 aL; uniform vec3 uLo, uTam; varying vec3 vP, vN, vC; varying vec2 vL; varying float vA; flat varying float vT;
        void main(){ vP = uLo + aP.xyz * uTam; vT = floor(aP.w * 65535. + .5); vN = aN.xyz; vA = aN.w; vC = aC.rgb * aC.rgb; vL = aL; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `${LUZ} uniform sampler2D tRuido, tGrano; uniform float uMojado, uLibre; uniform vec3 uPote0, uPoteD, uPotes[6]; varying vec3 vN, vC; varying float vA; flat varying float vT;
        void main(){
          if (uLibre > .5 && vT != 1. && ((abs(vP.x + 3.55) < 1.25 && abs(vP.z - 5.) < .85 && vP.y < 2.6) || (abs(vP.x - 2.07) < .95 && abs(vP.z - 3.2) < .5 && vP.y < 2.4))) discard;
          vec3 N = normalize(vN), V = normalize(cameraPosition - vP), c = vC, luz = luzEn(vL); float a = vA, metal = 0., d = length(cameraPosition - vP), fino = smoothstep(9., 1.5, d); int t = int(vT + .5);
          if (t == 1) { // piso de cemento alisado: juntas, manchas de aceite, marcas de goma
            vec2 p = vP.xz; vec3 n = texture2D(tRuido, p / 9.).rgb, m = texture2D(tRuido, p / 2.3 + .3).rgb; float g = texture2D(tGrano, p / 1.1).g; vec2 j = abs(fract(p / 4.) - .5); float w = fwidth(p.x) / 4. + .0016;
            c *= .70 + .42 * n.r + .22 * (m.g - .5) + .22 * (g - .5); c *= 1. - .55 * smoothstep(.5 - w * 2., .5 - w * .4, max(j.x, j.y)); float ac = smoothstep(.70, .84, m.r * .55 + n.b * .45); c = mix(c, vec3(.045, .042, .038), ac * .6);
            a = mix(.40, .27, smoothstep(.3, .8, n.g * .7 + n.b * .3)) - ac * .1; float af = smoothstep(-7.5, -9.6, vP.z); a = mix(a, .8 - .62 * uMojado * smoothstep(.4, .6, n.r), af); c *= 1. - af * uMojado * .45; metal = 0.;
          } else if (t == 2) { // chapa acanalada, con óxido que chorrea desde arriba
            float u = abs(N.z) > .6 ? vP.x : vP.z, f = fwidth(u) * 6.; float s = sin(u * 25.13), k = 1. - smoothstep(.5, 1.6, f); luz *= 1. + .30 * s * k; vec3 q = texture2D(tRuido, vec2(u / 1.7, vP.y / 7.)).rgb, q2 = texture2D(tRuido, vec2(u / .31, vP.y / 3.1)).rgb; c *= .78 + .36 * q.r; c = mix(c, vec3(.17, .075, .03), smoothstep(.60, .82, q.g * .6 + q2.r * .4) * .6); a = .62;
          } else if (t == 3) { // madera: veta a lo largo de la tabla
            vec3 p = N.y > .6 ? vP.xzy : vP.yxz; if (N.y <= .6) p.y = vP.x + vP.z; vec3 v = texture2D(tRuido, vec2(p.x / 2.6, p.y * 3.1)).rgb, w = texture2D(tRuido, vec2(p.x * .9, p.y * 17.)).rgb; c *= .62 + .5 * v.r + .45 * (w.g - .5) * (.4 + .6 * fino); c = mix(c, vec3(.03, .018, .01), smoothstep(.66, .8, v.b) * .35); a += (w.r - .5) * .2;
          } else if (t == 4) { metal = 1.; float g = texture2D(tRuido, vP.xy * 1.3 + vP.z).g; a = clamp(a + (g - .5) * .28, .1, 1.); c *= .85 + .3 * g; }
          else if (t == 5) { gl_FragColor = vec4(uLam * vec3(3.2, 3., 2.6), 1.); ${FIN} return; }
          else if (t == 6) { gl_FragColor = vec4(uCie * (.62 + .25 * texture2D(tRuido, vP.xz / 3.).r) * vec3(.93, 1., .93), 1.); ${FIN} return; }
          else if (t == 7) { float g = texture2D(tGrano, (vP.xy + vP.z) * 2.6).r; c *= .72 + .55 * g; }
          else if (t == 8) { float i = clamp(floor(dot(vP - uPote0, uPoteD) / dot(uPoteD, uPoteD) + .5), 0., 5.); c = uPotes[int(i)]; a = .10; vec2 o = texture2D(tRuido, vP.xz * 2.7).rg - .5; N = normalize(N + vec3(o.x, 0., o.y) * .10); }
          else { float g = texture2D(tRuido, vP.xy * .8 + vP.z * .6).r; c *= .86 + .28 * g; }
          float fr = pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflejo(vP, reflect(-V, N), a); vec3 col;
          if (metal > .5) col = c * luz * (.35 + .5 * a) + R * mix(c, vec3(1.), fr * .6) * (1.15 - a * .75); else col = c * luz + R * (.035 + .55 * fr) * (1. - a * .85) * smoothstep(.0, .12, dot(luz, vec3(.33)) + .03);
          gl_FragColor = vec4(col, 1.); ${FIN}
        }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.s.add(o);

    // Papeles, pizarra, mapa y dial: dibujos en lienzos, puestos en su lugar de la escena
    this.hojas = {}; for (const [k, v] of Object.entries(h.hojas)) if (v.v) this.hojas[k] = this.hoja(k, v.v.map(V3), v.luz);
    { const a = [[-3.6, 6.36, -8.72], [3.6, 6.36, -8.72], [3.6, 7.46, -8.72], [-3.6, 7.46, -8.72]]; this.hojas.letrero = this.hoja('letrero', a.map(V3), null); }

    // Portón encendido, solo para calcular el reflejo en la chapa del avión
    this.brillo = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 6), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uAfuera; varying vec2 v; void main(){ gl_FragColor = vec4(mix(uAfuera * vec3(.42, .40, .32), uAfuera * 1.5, smoothstep(.16, .24, v.y)), 1.); }' })); this.brillo.position.set(0, 3, -9.3); this.brillo.visible = false; this.s.add(this.brillo);
    this.lugar = new THREE.Group(); this.lugar.position.set(h.avion.x, 0, h.avion.z); this.lugar.rotation.y = h.avion.ry; this.s.add(this.lugar);
    this.luzP = new THREE.DirectionalLight(0xffffff, 1); this.luzP.position.set(-3, 5, -9); this.luzP.target.position.set(0, 1.4, 0); this.s.add(this.luzP, this.luzP.target); this.luzL = new THREE.DirectionalLight(0xffb870, 1); this.luzL.position.set(2, 8, 6); this.luzH = new THREE.HemisphereLight(0xffffff, 0x888888, 1); this.s.add(this.luzL, this.luzL.target, this.luzH);
    this.polvo(); this.poses(); this.pose = this.copia(this.P.general); this.aplicar(this.pose); this.pm = new THREE.PMREMGenerator(this.r);
    this.cajas = [['avion', [-0.35, 1.9, -1.7], [9, 3.4, 5]], ['pizarra', [2.07, 1.05, 3.2], [1.5, 2.1, 0.5]], ['libreta', [-0.22, 0.82, 9.8], [0.72, 0.14, 0.56]], ['radio', [0.80, 0.95, 9.62], [0.66, 0.42, 0.42]], ['mapa', [-3.55, 1.3, 5], [2.1, 2, 1.1]], ['banco', [4.45, 1.2, 4.75], [2.9, 2.4, 2.3]]].map(([k, p, t]) => [k, new THREE.Box3().setFromCenterAndSize(V3(p), V3(t))]);
    this.rayo = new THREE.Raycaster(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion();
  }
  hoja(k, v, luz) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((p) => p.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute('aL', new THREE.Float32BufferAttribute((luz || [[0, 0], [0, 0], [0, 0], [0, 0]]).flat(), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const X = v[1].clone().sub(v[0]), Y = v[3].clone().sub(v[0]), N = X.clone().cross(Y).normalize(), u = { ...this.u, tHoja: { value: this.papeles.hojas[k].tex }, uN: { value: N }, uLeer: { value: 0 }, uBrillo: { value: k === 'dial' ? 1 : 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: !luz, depthWrite: !!luz, vertexShader: 'attribute vec2 aL; varying vec3 vP; varying vec2 vL, v; void main(){ v = uv; vL = aL; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `${LUZ} uniform sampler2D tHoja; uniform vec3 uN; uniform float uLeer, uBrillo; varying vec2 v; void main(){ vec4 t = texture2D(tHoja, v); ${luz ? 'vec3 luz = luzEn(vL);' : 'vec3 luz = uCie * .10 + uLam * .16;'}
        float m = max(max(luz.r, luz.g), luz.b); luz = mix(luz, mix(vec3(1.), luz / max(m, .001), .3) * uLeer, step(.001, uLeer) * clamp(uLeer * 1.2, 0., 1.)); vec3 c = t.rgb * luz; c += t.rgb * t.rgb * uLam * uBrillo * .55;
        gl_FragColor = vec4(c, ${luz ? '1.' : 't.a * .85'}); ${FIN} }` });
    const o = new THREE.Mesh(g, m); o.renderOrder = luz ? 0 : 2; this.s.add(o); return { o, v, X, Y, N, u };
  }
  // Haces de sol por las ventanas y el polvo que flota adentro
  polvo() {
    const d = new THREE.Vector3(1, -0.62, -0.34).normalize(), pos = [], a = [], ix = []; let b = 0;
    for (const zc of [-6.4, -2.2, 2.2, 6.6, 11]) for (let i = 0; i < 7; i++) { const z = zc - 1.1 + (i + 0.5) * 2.2 / 7; for (const [y, l, u, v] of [[1.08, 0, 0, 0], [2.58, 0, 1, 0], [2.58, 1, 1, 1], [1.08, 1, 0, 1]]) { const L = l * y / -d.y; pos.push(-12.98 + d.x * L, y + d.y * L, z + d.z * L); a.push(u, v, i + zc); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); b += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); const com = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.u };
    this.haces = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...com, vertexShader: 'attribute vec3 a; varying vec3 v; varying vec3 vP; void main(){ v = a; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D tRuido; uniform vec3 uSolC; uniform float uTiempo; varying vec3 v, vP; void main(){ float n = texture2D(tRuido, vec2(vP.x * .06 + uTiempo * .004 + v.z * .13, vP.y * .11 - uTiempo * .003)).r; float k = smoothstep(0., .12, v.x) * smoothstep(1., .88, v.x) * smoothstep(1., .55, v.y) * (.35 + n); gl_FragColor = vec4(uSolC * k * .020, 1.); ${FIN} }` })); this.haces.frustumCulled = false; this.haces.renderOrder = 5; this.s.add(this.haces);
    const n = 220, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 12 - 7; p[i * 3 + 1] = Math.random() * 3.2 + 0.1; p[i * 3 + 2] = Math.random() * 15 - 5; s[i] = Math.random(); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.motas = new THREE.Points(q, new THREE.ShaderMaterial({ ...com, vertexShader: 'attribute float s; uniform float uTiempo; varying float k; void main(){ vec3 p = position; float t = uTiempo * .05; p.x += sin(t * (1. + s) + s * 40.) * .5; p.y += sin(t * 1.7 + s * 90.) * .3; p.z += cos(t * 1.3 + s * 70.) * .5; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(9. / -m.z, 1., 5.); k = (.35 + .65 * sin(uTiempo * .7 + s * 50.) * .5 + .3) * smoothstep(.4, 1.6, -m.z); }', fragmentShader: `uniform vec3 uCie, uLam; varying float k; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4((uCie + uLam) * .05 * k * smoothstep(.5, .1, r), 1.); ${FIN} }` })); this.motas.frustumCulled = false; this.motas.renderOrder = 6; this.s.add(this.motas);
  }

  // ————— Cámara —————
  mirar(p, m, f) { const M = new THREE.Matrix4().lookAt(p, m, new THREE.Vector3(0, 1, 0)); return { p: p.clone(), q: new THREE.Quaternion().setFromRotationMatrix(M), f }; }
  frente(cen, X, Y, N, w, h, f, alto, ancho, corre = 0, sube = 0) { const t = Math.tan(f * Math.PI / 360), as = this.c.aspect || 2, d = Math.max(h / 2 / t / alto, w / 2 / (t * as) / ancho), p = cen.clone().addScaledVector(N, d).addScaledVector(X, -corre * d * t * as).addScaledVector(Y, -sube * d * t); return { p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, N)), f }; }
  poses() {
    const as = this.c.aspect || 2, k = lim(2.1 / as, 0.85, 1.5), H = this.hojas, n = (v) => v.clone().normalize(), cen = (h) => h.v[0].clone().add(h.v[2]).multiplyScalar(0.5); this.P = {};
    this.P.general = this.mirar(V3([0, 1.70, 12.0]), V3([0, 1.12, 6]), lim(37 * k, 34, 52));
    { const h = H.pizarra; this.P.avion = this.frente(cen(h), n(h.X), n(h.Y), h.N, h.X.length(), h.Y.length(), 34, 0.93, 0.62, 0.36); }
    { const h = H.mapa; this.P.mapa = this.frente(cen(h), n(h.X), n(h.Y), h.N, h.X.length(), h.Y.length(), 34, 0.95, 0.92); }
    { const h = H.pagD, i = H.pagI, c = cen(h).add(cen(i)).multiplyScalar(0.5); this.P.libreta = this.frente(c, n(h.X), n(h.Y), h.N, 0.60, 0.43, 34, 0.99, 0.95); }
    { const h = H.dial, c = cen(h).addScaledVector(n(h.Y), 0.006).addScaledVector(h.N, 0); this.P.radio = this.frente(c, n(h.X), n(h.Y), h.N, 0.62, 0.345, 34, 0.98, 0.95); }
    this.P.banco = this.mirar(V3([3.42, 1.72, 6.28]), V3([4.23, 1.02, 4.72]), lim(38 * k, 34, 50)); this.P.pintar = this.mirar(V3([5.3, 1.75, 3.9]), V3([1.35, 1.75, -0.7]), lim(36 * k, 32, 48));
  }
  copia(p) { return { p: p.p.clone(), q: p.q.clone(), f: p.f }; }
  aplicar(p) { this.c.position.copy(p.p); this.c.quaternion.copy(p.q); if (this.c.fov !== p.f) { this.c.fov = p.f; this.c.updateProjectionMatrix(); } this.c.updateMatrixWorld(); }
  tamano(w, h) { this.w = w; this.h_ = h; this.c.aspect = w / h; this.c.updateProjectionMatrix(); this.poses(); const d = this.P[this.foco]; if (d) { this.desde = null; this.pose = this.copia(d); } }
  ir(k, seg = 0.95) { if (!this.P[k]) return; this.antes = this.foco; this.foco = k; this.desde = this.copia(this.pose); this.tc = 0; this.dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.01 : seg; }
  get quieta() { return !this.desde; }

  // ————— Tocar —————
  apuntar(x, y) { this.rayo.setFromCamera(new THREE.Vector2(x, y), this.c); return this.rayo.ray; }
  objeto(x, y) { const r = this.apuntar(x, y); let m = null, d = 1e9; for (const [k, b] of this.cajas) { const p = r.intersectBox(b, this.v); if (p) { const q = p.distanceTo(r.origin); if (q < d) { d = q; m = k; } } } return m === 'pizarra' ? 'avion' : m; }
  // Punto tocado en una hoja, en sus propias medidas (0..1, desde arriba a la izquierda)
  enHoja(k, x, y, suelto = false) { const h = this.hojas[k], r = this.apuntar(x, y), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(h.N, h.v[0]), p = r.intersectPlane(pl, this.v); if (!p) return null; p.sub(h.v[0]); const u = p.dot(h.X) / h.X.lengthSq(), v = 1 - p.dot(h.Y) / h.Y.lengthSq(); return suelto || (u >= 0 && u <= 1 && v >= 0 && v <= 1) ? [u, v] : null; }
  pote(x, y) { const r = this.apuntar(x, y); let m = -1, d = 0.13; for (let i = 0; i < 6; i++) { const q = r.distanceToPoint(this.v.fromArray(this.h.hojas['pote' + i].p)); if (q < d) { d = q; m = i; } } return m; }
  enPantalla(p) { const v = this.v.fromArray(p).project(this.c); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h_]; }

  // ————— Dibujo —————
  entrar(a) { // el avión se muda del campo al hangar
    const e = this.esc, m = e.modelo; m.actualizar(a, 0.016);  for (const q of e.nave.discos) { q.o.visible = false; q.h.palas.visible = true; } for (const q of e.nave.llamas) q.o.visible = false; e.nave.matLlama?.color.setRGB(0, 0, 0); m.raiz.visible = true; this.lugar.add(m.raiz); m.raiz.position.set(0, a.y - a.e.suelo(a.x), 0); m.raiz.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a.theta); m.p.helice.rotation.x = 0.42; this.adentro = true; this.iluminar();
  }
  // Sin el mapa ni el pizarrón en el medio: para las escenas
  libre(si) { this.u.uLibre.value = si ? 1 : 0; this.hojas.mapa.o.visible = this.hojas.pizarra.o.visible = !si; }
  salir() { this.libre(false); this.adentro = false; this.esc.s.add(this.esc.modelo.raiz); }
  iluminar() {
    const c = this.esc.cielo, h = c.hora, noche = !!h.noche, cub = c.tiempo.cubierto, A = c.colorAmbiente, S = U.uColSol.value, ma = Math.max(...A), ms = Math.max(S.r, S.g, S.b, 1e-5), ex = 1 / h.exposicion, dia = noche ? 0.06 : lim(0.42 + h.el / 34, 0, 1) * (1 - 0.22 * cub), u = this.u;
    // El cielo entra por el portón ya mezclado con la chapa y el cemento: menos azul que afuera
    const gris = (A[0] + A[1] + A[2]) / 3, tib = (v, k) => (v * 0.42 + gris * 0.58) * k; u.uCie.value.set(tib(A[0], 1.05), tib(A[1], 1), tib(A[2], 0.93)).multiplyScalar((noche ? 1.9 : 3.3) * dia * ex / ma); u.uSolC.value.set(S.r, S.g, S.b).multiplyScalar((noche ? 0.05 : 2.6) * (1 - cub) * ex / ms); u.uLam.value.set(1, 0.7, 0.4).multiplyScalar((noche ? 3.8 : 3.4 - 1.7 * dia) * ex); u.uAfuera.value.set(A[0], A[1], A[2]).multiplyScalar((noche ? 0.12 : 1.15 * dia) * ex / ma);
    const f = u.uAfuera.value, mf = Math.max(f.x, f.y, f.z), C = u.uCie.value; this.luzP.color.setRGB(f.x / mf, f.y / mf, f.z / mf); this.luzP.intensity = mf * 2.6; this.luzL.intensity = u.uLam.value.x * 0.75; this.luzH.color.setRGB(C.x, C.y, C.z).multiplyScalar(0.34); this.luzH.color.r += u.uLam.value.x * 0.2; this.luzH.color.g += u.uLam.value.y * 0.2; this.luzH.color.b += u.uLam.value.z * 0.2; this.luzH.groundColor.copy(this.luzH.color).multiplyScalar(0.45); this.haces.visible = cub < 0.5 && !noche; this.exFoco = ex;
    // Lo que refleja la chapa es este mismo hangar
    const r = this.esc.modelo.raiz, tm = this.r.toneMapping, ver = r.visible; r.visible = false; this.brillo.visible = true; this.haces.visible = false; this.motas.visible = false; const L = [this.luzP.visible, this.luzL.visible]; this.r.toneMapping = THREE.NoToneMapping;
    const e = this.pm.fromScene(this.s, 0, 0.05, 60, { position: new THREE.Vector3(0.6, 1.7, -0.6) }); this.r.toneMapping = tm; this.s.environment = e.texture; this.s.environmentIntensity = 1.3; this._env?.dispose(); this._env = e; r.visible = ver; this.brillo.visible = false; this.motas.visible = true; this.haces.visible = cub < 0.5 && !noche; [this.luzP.visible, this.luzL.visible] = L;
  }
  dibujar(dt, viento, t, a) {
    this.t += dt; if (this.desde) { this.tc += dt; const u = lim(this.tc / this.dur, 0, 1), k = u * u * u * (u * (u * 6 - 15) + 10), d = this.P[this.foco], s = this.desde; this.pose.p.lerpVectors(s.p, d.p, k); this.pose.p.y += Math.sin(k * Math.PI) * Math.min(0.10, s.p.distanceTo(d.p) * 0.03); this.pose.q.slerpQuaternions(s.q, d.q, k); this.pose.f = s.f + (d.f - s.f) * k; if (u >= 1) { this.desde = null; this.pose = this.copia(d); } }
    const lee = { avion: ['pizarra'], libreta: ['pagI', 'pagD'], mapa: ['mapa'], radio: ['dial', 'teclas'] }[this.foco] || []; for (const [k, h] of Object.entries(this.hojas)) { const m = lee.includes(k) ? this.exFoco * (k === 'pizarra' ? 1.5 : 0.92) : 0; h.u.uLeer.value += (m - h.u.uLeer.value) * Math.min(1, dt * 4); if (h.u.uLeer.value < 0.002) h.u.uLeer.value = 0; }
    this.aplicar(this.pose); if (this.foco === 'general' || this.foco === 'pintar') { const b = 0.012; this.c.position.x += Math.sin(this.t * 0.37) * b; this.c.position.y += Math.sin(this.t * 0.51 + 1) * b * 0.6; this.c.updateMatrixWorld(); }
    const r = this.r, vis = this.vano(); r.info.reset(); r.autoClear = false; const e = this.esc.cielo.hora, f = this.u.uAfuera.value, m = Math.max(f.x, f.y, f.z); r.setClearColor(this._cc ||= new THREE.Color()); this._cc.setRGB(...(e.noche ? [0.02, 0.03, 0.06] : [f.x / m * 0.86, f.y / m * 0.86, f.z / m * 0.86])); r.setClearColor(this._cc); r.clear();
    if (vis) { r.setScissorTest(true); r.setScissor(...vis); this.esc.fondo(this.c, EN_MUNDO, dt, viento, t, a); r.setScissorTest(false); r.clearDepth(); }
    r.render(this.s, this.c); r.autoClear = true;
  }
  // Rectángulo de pantalla que ocupa el portón: afuera se dibuja solo ahí
  vano() {
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1; const e = this.c.matrixWorldInverse; for (const [x, y] of [[-9.6, 0], [9.6, 0], [9.6, 6], [-9.6, 6]]) { const v = this.v.set(x, y, -9).applyMatrix4(e); if (v.z > -0.5) return this.c.getWorldDirection(this.v).z < 0.1 ? [0, 0, this.w, this.h_] : null; v.applyMatrix4(this.c.projectionMatrix); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    x0 = Math.max(-1, x0); x1 = Math.min(1, x1); y0 = Math.max(-1, y0); y1 = Math.min(1, y1); if (x1 - x0 < 0.005 || y1 - y0 < 0.005) return null; const X = Math.floor((x0 + 1) / 2 * this.w), Y = Math.floor((y0 + 1) / 2 * this.h_); return [X, Y, Math.ceil((x1 + 1) / 2 * this.w) - X, Math.ceil((y1 + 1) / 2 * this.h_) - Y];
  }
}

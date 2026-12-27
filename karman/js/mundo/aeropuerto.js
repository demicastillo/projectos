// Pistas y edificios de cada aeródromo.
import * as THREE from 'three';
import { U, conAire } from './cielo.js';
import { PISTAS, altura } from './relieve.js';
import { unir, caja, tubo } from '../modelos/formas.js';
import { ponerPueblo } from './pueblo.js';

function texturaNumeros() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 230px "B612", Arial, sans-serif';
  x.fillText('09', 128, 140); x.fillText('27', 384, 140); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
export const pinta = (g, col, em = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col); for (let i = 0; i < n; i++) a.set([c.r * (1 + em), c.g * (1 + em), c.b * (1 + em)], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export function unirColor(lista) { const g = unir(lista); const n = g.attributes.position.count, C = new Float32Array(n * 3); let o = 0; for (const l of lista) { C.set(l.attributes.color.array, o * 3); o += l.attributes.position.count; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }

function hangar(x, z, ancho, largo, alto) { // galpón abovedado con portón hacia la pista (+z)
  const L = [], n = 16, arco = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; arco.push([Math.cos(a) * ancho / 2, 1.8 + Math.sin(a) * (alto - 1.8)]); }
  arco.unshift([ancho / 2, 0]); arco.push([-ancho / 2, 0]);
  const pos = [], ix = [], uv = []; arco.forEach(([a, b], i) => { pos.push(x + a, b, z, x + a, b, z - largo); uv.push(i * 1.6, 0, i * 1.6, largo / 3); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const techo = new THREE.BufferGeometry(); techo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); techo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); techo.setIndex(ix); techo.computeVertexNormals(); L.push(pinta(techo, 0x8b938f));
  const frente = new THREE.Shape(); arco.forEach(([a, b], i) => (i ? frente.lineTo(a, b) : frente.moveTo(a, b))); const boca = new THREE.Path(), w = ancho * 0.36, h = alto * 0.66; boca.moveTo(-w, 0.02); boca.lineTo(-w, h); boca.lineTo(w, h); boca.lineTo(w, 0.02); boca.closePath(); frente.holes.push(boca);
  const f = new THREE.ShapeGeometry(frente); f.translate(x, 0, z + 0.02); L.push(pinta(f, 0x9aa19a));
  const fondo = new THREE.PlaneGeometry(w * 2, h); fondo.translate(x, h / 2, z - 9); L.push(pinta(fondo, 0x17191a));
  L.push(pinta(caja(x - w * 0.72, h / 2, z + 0.35, w * 0.56, h, 0.18), 0x6e2a1c), pinta(caja(x + w * 0.72, h / 2, z + 0.35, w * 0.56, h, 0.18), 0x6e2a1c));
  L.push(pinta(caja(x, h + 0.35, z + 0.3, w * 2.1, 0.35, 0.5), 0x444a4a)); for (const s of [-1, 1]) L.push(pinta(caja(x + s * w * 0.72, h * 0.72, z + 0.46, w * 0.4, 0.8, 0.04), 0x9fb4bd));
  return L;
}
function torre(x, z) {
  const L = [pinta(caja(x, 5, z, 6.4, 10, 6.4), 0xcfc9b8), pinta(caja(x, 10.3, z, 8, 0.5, 8), 0x7d8482), pinta(caja(x, 13.9, z, 8.6, 0.5, 8.6), 0x7a2516), pinta(caja(x + 6.2, 1.9, z + 0.4, 6.5, 3.8, 5.4), 0xc7c0ad), pinta(caja(x + 6.2, 3.95, z + 0.4, 7, 0.3, 6), 0x7a2516)];
  const v = new THREE.CylinderGeometry(4.7, 3.9, 3.1, 8); v.rotateY(Math.PI / 8); v.translate(x, 12.1, z); L.push(pinta(v, 0x24383d));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L.push(pinta(tubo([x + Math.cos(a) * 4, 10.5, z + Math.sin(a) * 4], [x + Math.cos(a) * 4.75, 13.7, z + Math.sin(a) * 4.75], 0.09, 0.09, 5), 0xe6e2d6)); }
  for (const y of [2.5, 5.5, 8]) L.push(pinta(caja(x, y, z + 3.22, 2.6, 1.1, 0.06), 0x2a3c42)); L.push(pinta(caja(x + 6.2, 2, z + 3.14, 4.6, 1.2, 0.06), 0x2a3c42), pinta(tubo([x, 14, z], [x, 18.5, z], 0.08, 0.03, 5), 0xb8b8b8));
  return L;
}
function camion(x, z) {
  const L = [pinta(caja(x - 0.9, 1.15, z, 6.4, 0.35, 2.1), 0x2b2b2b), pinta(caja(x + 2.6, 2.0, z, 1.6, 1.7, 2.1), 0xd8ba3a), pinta(caja(x + 3.75, 1.65, z, 0.9, 1, 1.9), 0xd8ba3a), pinta(caja(x + 2.85, 2.35, z, 1.2, 0.7, 2.14), 0x23343a)];
  const t = new THREE.CylinderGeometry(1.05, 1.05, 4.5, 16); t.rotateZ(Math.PI / 2); t.translate(x - 1.4, 2.35, z); L.push(pinta(t, 0xd9d5c6)); const f = new THREE.CylinderGeometry(1.07, 1.07, 0.5, 16); f.rotateZ(Math.PI / 2); f.translate(x - 1.4, 2.35, z); L.push(pinta(f, 0xa81a0c));
  for (const a of [-3.2, -2.1, 2.9]) for (const s of [-0.95, 0.95]) { const w = new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12); w.rotateX(Math.PI / 2); w.translate(x + a, 0.5, z + s); L.push(pinta(w, 0x18181a)); } return L;
}

export class Aeropuertos {
  constructor(escena, tex) {
    this.g = new THREE.Group(); escena.add(this.g); this.mangas = []; const num = texturaNumeros();
    const matEd = conAire(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.0, side: THREE.DoubleSide }), (s) => { s.vertexShader = 'varying vec3 vNW, vPW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNW = normal; vPW = position;'); s.fragmentShader = 'varying vec3 vNW, vPW; uniform float uNevado, uMojado; uniform sampler2D tRuido, tGrano;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { float cu = .5 + .5 * sin(vPW.x * 14.); vec3 n = texture2D(tRuido, (vPW.xy + vPW.zz * .3) / 11.).rgb, m = texture2D(tRuido, vec2(vPW.x + vPW.z, vPW.y * .12) / 3.1).rgb; diffuseColor.rgb *= .80 + .24 * n.r + .20 * (m.g - .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .10, .055), smoothstep(.62, .80, m.b * .55 + n.g * .45) * .45 * smoothstep(.02, .10, diffuseColor.g)); // chapa con chorreaduras y óxido
 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76, .81, .88), uNevado * smoothstep(.35, .75, vNW.y + (n.r - .5) * .4)); }`); });
    this.pueblo = ponerPueblo(this.g, matEd);
    for (const p of PISTAS) {
      const g = new THREE.Group(); g.position.set(p.x0, p.h, 0); p.grupo = g; this.g.add(g); const largo = p.x1 - p.x0;
      const q = new THREE.PlaneGeometry(largo + 120, p.ancho + 8, 60, 2); q.rotateX(-Math.PI / 2); q.translate(largo / 2, 0.03, 0); g.add(this.pista(q, p, largo, num));
      const cosas = [];
      if (p.base) {
        // Plataforma y calles de rodaje
        for (const [a, b, c, d] of [[420, 1180, -150, -62], [440, 480, -63, -19], [1120, 1160, -63, -19]]) { const r = new THREE.PlaneGeometry(b - a, d - c, Math.ceil((b - a) / 40), 2); r.rotateX(-Math.PI / 2); r.translate((a + b) / 2, 0.022, (c + d) / 2); g.add(this.plataforma(r)); }
        cosas.push(...hangar(520, -150, 36, 40, 13), ...hangar(566, -150, 36, 40, 13), ...hangar(640, -152, 48, 46, 16), ...torre(742, -146), ...camion(612, -112), ...hangar(1010, -150, 30, 30, 11), ...hangar(1050, -150, 30, 30, 11));
        cosas.push(pinta(caja(820, 2.4, -152, 46, 4.8, 12), 0xcfc9b8), pinta(caja(820, 5, -152, 48, 0.5, 14), 0x7a2516)); for (let i = 0; i < 9; i++) cosas.push(pinta(caja(801 + i * 4.8, 2.5, -145.9, 2.4, 1.5, 0.1), 0x2a3c42));
        for (const [i, z] of [[0, -172], [1, -186]]) for (let k = 0; k < 2; k++) { const t = new THREE.CylinderGeometry(6, 6, 7, 24); t.translate(905 + k * 16, 3.5, z); cosas.push(pinta(t, 0xdedbcf)); }
        for (let i = 0; i < 26; i++) cosas.push(pinta(caja(560 + (i % 13) * 2.2, 0.5 + ((i / 13) | 0) * 0.9, -139 + (i % 3) * 0.3, 1, 0.85, 0.7), i % 4 ? 0x5a4630 : 0x3f4a2c));
        // Tanque de agua, cartel, tambores, escaleras, carretilla de incendio y postes de luz
        { const t = new THREE.CylinderGeometry(3, 3, 3.6, 18); t.translate(770, 12.5, -170); cosas.push(pinta(t, 0xb9b2a0)); const c = new THREE.ConeGeometry(3.2, 1.2, 18); c.translate(770, 14.9, -170); cosas.push(pinta(c, 0x7a2516)); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cosas.push(pinta(tubo([770 + a * 2.6, 0, -170 + b * 2.6], [770 + a * 1.9, 10.8, -170 + b * 1.9], 0.13, 0.11, 5), 0x6b6a64)); }
        cosas.push(pinta(tubo([829, 5, -152], [829, 7.4, -152], .32, .28, 8), 0x7a4a36));
        for (let i = 0; i < 17; i++) cosas.push(pinta((() => { const b = new THREE.CylinderGeometry(.29, .29, .88, 12); b.translate(489 + (i % 6) * .62, .44 + (i > 11 ? .88 : 0), -72 - ((i / 6) | 0) % 2 * .64); return b; })(), [0x9b2415, 0x3f4a2c, 0xc9a12e, 0x36506b][i % 4]));
        for (const [a, b] of [[523, -118], [648, -121]]) for (const s of [-.35, .35]) cosas.push(pinta(tubo([a, 0, b + s], [a + 1.5, 3.4, b + s], .04, .04, 4), 0xc08a2e), ...[.6, 1.2, 1.8, 2.4, 3].map((y) => pinta(caja(a + y * .44, y, b, .05, .05, .7), 0xc08a2e)));
        cosas.push(pinta(caja(578, .55, -28, 1.2, .8, .7), 0xa81a0c), pinta(tubo([578.6, .7, -28], [579.8, .9, -28], .03, .03, 4), 0x222222));
        for (let i = 0; i < 26; i++) { const a = 380 + i * 34; cosas.push(pinta(tubo([a, 0, -190], [a, 8, -190], .13, .09, 5), 0x5d4a35), pinta(caja(a, 7.4, -190, .1, .1, 1.8), 0x5d4a35)); for (const s of [-.75, .75]) cosas.push(pinta(caja(a + 17, 7.3, -190 + s, 34, .025, .025), 0x2a2a2a)); }
        for (let i = 0; i < 5; i++) { const a = 850 + i * 26 + (i % 2) * 7, w = 9 + (i % 3) * 2, zc = -226 - (i % 2) * 12; cosas.push(pinta(caja(a, 1.7, zc, w, 3.4, 7), [0xe5e0d0, 0xb9c4b8, 0xd8c39a][i % 3])); const t = new THREE.ConeGeometry(w * .74, 2.4, 4); t.rotateY(Math.PI / 4); t.scale(1, 1, .72); t.translate(a, 4.5, zc); cosas.push(pinta(t, [0xa03a22, 0x5c665e, 0x7a4a36][(i * 2) % 3]), pinta(caja(a - w * .2, 1.7, zc + 3.55, 1.1, 1.2, .05), 0x2a3c42), pinta(caja(a + w * .22, 1.3, zc + 3.55, 1, 2.2, .05), 0x5d3b26)); }
      } else if (p.sola) { this.puesto(p, largo, cosas);
      } else {
        cosas.push(...hangar(300, -70, 22, 24, 9)); cosas.push(pinta(caja(350, 2.2, -72, 14, 4.4, 8), 0xe5e0d0)); const t = new THREE.ConeGeometry(11, 3.4, 4); t.rotateY(Math.PI / 4); t.scale(1, 1, 0.62); t.translate(350, 6.1, -72); cosas.push(pinta(t, 0xa03a22));
        cosas.push(...[0, 1, 2, 3].map((i) => pinta(tubo([392 + (i & 1) * 3, 0, -76 + (i >> 1) * 3], [393.5, 13, -74.5], 0.09, 0.05, 5), 0x9aa0a0))); const m = new THREE.CylinderGeometry(2.6, 2.6, 0.08, 18); m.rotateX(Math.PI / 2); m.translate(393.5, 13, -73.8); cosas.push(pinta(m, 0xb9bfbf));
      }
      // Alambrado, balizas y conos
      if (!p.sola) for (let x = -200; x < largo + 200; x += 9) { cosas.push(pinta(caja(x, 0.65, -205, 0.14, 1.3, 0.14), 0x6a5a45)); } if (!p.sola) for (const y of [0.5, 0.85, 1.2]) cosas.push(pinta(caja(largo / 2, y, -205, largo + 400, 0.02, 0.02), 0x8a8a84));
      for (let x = 0; x <= largo; x += 60) for (const s of [-1, 1]) { cosas.push(pinta(caja(x, 0.17, s * (p.ancho / 2 + 1.6), 0.22, 0.34, 0.22), p.tipo === 'asfalto' ? 0xf4e7b0 : p.tipo === 'nieve' ? 0x17171a : p.tipo === 'sal' ? 0xd2410f : 0xffffff, 0.6)); }
      const ed = new THREE.Mesh(unirColor(cosas), matEd); ed.receiveShadow = true; g.add(ed);
      if (!p.sola) this.sombras(g, p);
      if (p.base) this.papi(g, p, largo); this.manga(g, p.base ? 396 : 140, p.base ? -34 : -58); this.luces(g, p, largo);
    }
  }
  // Campos solitarios: el puesto de altura, el campamento del glaciar y el polígono del salar
  puesto(p, largo, L) {
    const casa = (x, z, w, h, d, pared, techo) => { L.push(pinta(caja(x, h / 2, z, w, h, d), pared)); const t = new THREE.CylinderGeometry(d * 0.62, d * 0.62, w + 0.8, 3, 1); t.rotateX(Math.PI / 2); t.rotateY(Math.PI / 2); t.scale(1, 0.62, 1); t.translate(x, h + d * 0.19, z); L.push(pinta(t, techo), pinta(caja(x - w * 0.22, h * 0.52, z + d / 2 + 0.03, 1.1, 1, 0.06), 0x24343a), pinta(caja(x + w * 0.2, h * 0.38, z + d / 2 + 0.03, 1, h * 0.72, 0.06), 0x54331f)); };
    const mastil = (x, z, h) => { for (const [a, b] of [[-1, -1], [1, -1], [0, 1.2]]) L.push(pinta(tubo([x + a, 0, z + b], [x + a * 0.15, h, z + b * 0.15], 0.07, 0.04, 5), 0xa8aaa6)); for (let y = 2; y < h; y += 2) { const k = 1 - y / h * 0.85; L.push(pinta(caja(x, y, z, 2 * k, 0.05, 0.05), 0xa8aaa6)); } };
    const x = largo * 0.45;
    if (p.id === 'paso') { casa(x, -34, 9, 2.9, 5.5, 0x8a8378, 0x6a2718); casa(x + 11, -36, 4, 2.4, 3.6, 0x7a7368, 0x3d4542); mastil(x + 20, -34, 17); L.push(pinta(tubo([x + 7, 0, -31], [x + 7, 1.2, -31], .06, .06, 5), 0xeeeae0), pinta(caja(x + 7, 1.7, -31, 1.1, 1, .9), 0xeeeae0)); for (let i = 0; i < 40; i++) L.push(pinta(caja(x - 18 + i * 1.05, .45, -27.5, 1.1, .9 - (i * 7 % 5) * .06, .7), i % 3 ? 0x7d766b : 0x6a635a)); }
    if (p.id === 'glaciar') { for (let i = 0; i < 3; i++) { const t = new THREE.CylinderGeometry(1.9, 1.9, 5, 14, 1, false, 0, Math.PI); t.rotateX(-Math.PI / 2); t.rotateY(Math.PI / 2); t.translate(x + i * 8, 0, -32); L.push(pinta(t, i === 1 ? 0xc05a18 : 0x9a3520)); } mastil(x + 26, -34, 9); for (let i = 0; i < 12; i++) L.push(pinta(caja(x - 7 + (i % 4) * .8, .35 + ((i / 4) | 0) * .6, -30, .7, .55, .6), 0x6a5236)); }
    if (p.id === 'salar') { L.push(...hangar(x, -110, 44, 36, 14)); casa(x + 44, -104, 14, 3, 6, 0xd9d2c0, 0x5c665e); mastil(x + 62, -106, 24); const c = new THREE.CylinderGeometry(3, 3, 3.4, 18); c.translate(x - 38, 8, -112); L.push(pinta(c, 0xcfc9b8)); for (const s of [-2, 2]) L.push(pinta(tubo([x - 38 + s, 0, -112], [x - 38 + s, 7, -112], .16, .16, 5), 0x6b6a64)); L.push(...camion(x + 20, -84)); }
  }
  pista(geo, p, largo, num) {
    const m = conAire(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), (s) => {
      s.uniforms.tNum = { value: num }; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tNum, tRuido, tGrano; uniform float uMojado, uNevado, uTiempo; varying vec3 vL; float gAgua = 0.;
        float caja(float v, float a, float b, float f){ return smoothstep(a - f, a + f, v) * (1. - smoothstep(b - f, b + f, v)); }`)
        .replace('#include <map_fragment>', `{
          float x = vL.x, z = vL.z, L = ${largo.toFixed(1)}, A = ${(p.ancho / 2).toFixed(1)}; float fx = max(fwidth(x), .01), fz = max(fwidth(z), .01);
          vec3 n1 = texture2D(tRuido, vec2(x, z) / 90.).rgb, n2 = texture2D(tRuido, vec2(x, z) / 17.).rgb; float g = texture2D(tGrano, vec2(x, z) / 3.).g; g = mix(g, .5, smoothstep(.1, .6, fx));
          float borde = 1. - smoothstep(A - .3, A + .6 + n2.r * 1.6, abs(z)); borde *= caja(x, -40. - n2.r * 3., L + 40. + n2.g * 3., 1.5);
          ${p.tipo === 'asfalto' ? `
          vec3 c = mix(vec3(.070, .070, .073), vec3(.115, .112, .106), n1.r * .7 + n2.g * .3) * (.72 + .55 * g);
          float fino = mix(texture2D(tGrano, vec2(x, z) / .8).r, .5, smoothstep(.01, .06, fx)); c *= .62 + .76 * fino;
          vec2 w = vec2(x, z) + (n2.rg - .5) * 5.; float gr = abs(texture2D(tRuido, w / 37.).r - .5) + abs(n1.g - .5) * .25; c = mix(c, vec3(.018), (1. - smoothstep(.0, .008 + fx * .02, gr)) * .75 / (1. + fx * 12.)); // grietas selladas con brea
          c = mix(c, vec3(.058, .057, .060), caja(fract(x / 61.), .0, .13, fx / 61.) * step(.5, fract(sin(floor(x / 61.) * 12.9) * 437.)) * caja(z, -9. + 6. * fract(floor(x / 61.) * .37), 1. + 6. * fract(floor(x / 61.) * .37), fz) * .7); // parches
          c *= 1. - .45 * caja(fract(x / 7.5), .0, .010, fx / 7.5) / (1. + fx * 6.); c = mix(c, vec3(.03), smoothstep(.70, .78, n1.b) * .35);
          float goma = (exp(-pow((x - 330.) / 150., 2.)) + exp(-pow((x - L + 330.) / 150., 2.))) * exp(-pow(z / 6.5, 2.)) * (.45 + .5 * n2.r); c = mix(c, vec3(.022), goma * .85);
          float bl = 0.; float u = x < L * .5 ? x : L - x; float zz = x < L * .5 ? z : -z;
          bl = max(bl, caja(fract((x - 90.) / 50.), 0., .6, fx / 50.) * caja(abs(z), -.1, .45, fz) * step(110., u));
          bl = max(bl, caja(u, 6., 36., fx) * caja(abs(z), 2., A - 2., fz) * caja(fract(abs(z) / 3.), .15, .72, fz / 3.));
          bl = max(bl, caja(u, 300., 345., fx) * caja(abs(z), 6., 12., fz)); bl = max(bl, caja(u, 150., 172., fx) * (caja(abs(z), 6., 7.8, fz) + caja(abs(z), 8.8, 10.6, fz)));
          bl = max(bl, caja(abs(z), A - 1.4, A - .5, fz)); bl = max(bl, caja(u, 0., 1.8, fx) * step(abs(z), A));
          vec2 q = vec2(zz / 13. + .5, (u - 48.) / 20.); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) bl = max(bl, texture2D(tNum, vec2((x < L * .5 ? 0. : .5) + (1. - q.x) * .5, q.y)).r);
          bl *= .92 - .30 * smoothstep(.35, .9, n2.b) - .35 * smoothstep(.52, .8, g); bl *= 1. - goma * .6; c = mix(c, vec3(.74, .73, .69), bl);` : p.tipo === 'nieve' ? `
          vec3 c = mix(vec3(.70, .75, .84), vec3(.80, .84, .90), n1.r) * (.86 + .22 * g); float hu = exp(-pow((abs(z) - 1.2) / .5, 2.)); c *= 1. - hu * .22; borde *= .75;` : p.tipo === 'sal' ? `
          vec3 c = mix(vec3(.60, .59, .57), vec3(.72, .71, .69), n1.r) * (.9 + .16 * g); float hu = exp(-pow((abs(z) - 2.4) / 1.1, 2.)); c = mix(c, vec3(.36, .33, .30), hu * .4 * smoothstep(.3, .6, n1.g)); float u = min(x, L - x); c = mix(c, vec3(.10), (caja(u, 6., 34., fx) * caja(abs(z), 3., A - 3., fz) * caja(fract(abs(z) / 5.), .2, .6, fz / 5.) + caja(abs(z), A - 1.6, A - .5, fz) * caja(fract(x / 40.), 0., .5, fx / 40.)) * .7);` : p.tipo === 'tierra' ? `
          vec3 c = mix(vec3(.20, .155, .105), vec3(.30, .24, .17), n1.r) * (.65 + .65 * g); float hu = exp(-pow((abs(z) - 1.6) / .7, 2.)); c *= 1. - hu * .22; c = mix(c, vec3(.34, .31, .28), smoothstep(.6, .75, n2.b) * .5);` : `
          vec3 c = mix(vec3(.19, .215, .045), vec3(.33, .27, .075), n1.r) * (.6 + .7 * g); float hu = exp(-pow((abs(z) - 1.8) / .8, 2.)); c = mix(c, vec3(.20, .145, .085), hu * .55 * smoothstep(.3, .6, n1.g)); borde *= .8;`}
          ${p.tipo === 'asfalto' ? 'gAgua = uMojado * (.42 + .58 * smoothstep(.50, .74, n1.r * .55 + n2.g * .30 + n2.r * .15));' : ''}
          c *= 1. - uMojado * .42; float nv = uNevado * smoothstep(.40, .62, n2.r * .5 + n1.b * .3 + .25 * smoothstep(3., A, abs(z)) + (g - .5) * .25 - .12 * exp(-pow((abs(z) - 2.) / .7, 2.))); c = mix(c, vec3(.74, .79, .87) * (.85 + .3 * g), nv * .92); gAgua *= 1. - nv;
          diffuseColor = vec4(c, borde); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .20, gAgua);')
        .replace('#include <normal_fragment_maps>', 'if (gAgua > .1) { vec2 o = texture2D(tGrano, vL.xz / 1.7 + uTiempo * .9).rg - .5; normal = normalize(normal + (viewMatrix * vec4(o.x, 0., o.y, 0.)).xyz * .10 * gAgua); }');
    });
    m.clave = p.id; const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.renderOrder = 2; return o;
  }
  plataforma(geo) {
    const m = conAire(new THREE.MeshStandardMaterial({ roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), (s) => {
      s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRuido, tGrano; uniform float uMojado, uNevado; varying vec3 vL;').replace('#include <map_fragment>', `{ vec2 p = vL.xz; vec3 n = texture2D(tRuido, p / 60.).rgb; float g = mix(texture2D(tGrano, p / 3.).g, .5, smoothstep(.1, .6, fwidth(p.x)));
        vec2 b = floor(p / 6.); float id = fract(sin(dot(b, vec2(12.98, 78.2))) * 4375.5); vec2 f = abs(fract(p / 6.) - .5); float fw = fwidth(p.x) / 6. + fwidth(p.y) / 6.; float j = smoothstep(.49 - fw, .495, max(f.x, f.y));
        vec3 c = mix(vec3(.21, .205, .19), vec3(.30, .29, .27), id * .5 + n.r * .5) * (.8 + .35 * g); c = mix(c, vec3(.08), j * .6 / (1. + fw * 30.)); c = mix(c, vec3(.05), smoothstep(.72, .84, n.b) * .28); c *= 1. - uMojado * .4; c = mix(c, vec3(.74, .79, .87), uNevado * smoothstep(.38, .6, n.r * .7 + g * .3) * .9); diffuseColor.rgb = c; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .30, uMojado);'); });
    const o = new THREE.Mesh(geo, m); o.receiveShadow = true; return o;
  }
  sombras(g, p) { // sombra suave al pie de los edificios
    const L = p.base ? [[543, -166, 100, 52], [640, -172, 58, 58], [745, -146, 22, 14], [1030, -164, 80, 40], [820, -152, 54, 20], [612, -112, 10, 4], [913, -179, 34, 30]] : [[300, -80, 28, 32], [350, -72, 20, 14]];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 10, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false }); const gs = L.map(([a, z, w, d]) => { const q = new THREE.PlaneGeometry(w * 1.35, d * 1.5); q.rotateX(-Math.PI / 2); q.translate(a + 3, 0.05, z + 2); return q; }); const o = new THREE.Mesh(unir(gs), m); o.renderOrder = 2; g.add(o);
  }
  // Balizas, ventanas y reflectores: de día casi no se ven, de noche y con lluvia mandan
  luces(g, p, largo) {
    const L = []; const l = (x, y, z, r, v, b, s, dia = 0) => L.push([x, y, z, s, r, v, b, dia]);
    if (p.base) { for (let x = 0; x <= largo; x += 60) for (const s of [-1, 1]) l(x, .4, s * (p.ancho / 2 + 1.6), 1, .82, .5, .55, .12); for (let i = 0; i < 9; i++) { l(-4, .4, -16 + i * 4, .2, 1, .35, .6, .15); l(largo + 4, .4, -16 + i * 4, 1, .12, .06, .6, .15); } for (let i = 1; i < 9; i++) l(-i * 45, .6, 0, 1, .9, .72, .8, .1);
      for (const [x, y, z] of [[520, 9.6, -149], [566, 9.6, -149], [640, 11.6, -151], [1010, 8.2, -149], [1050, 8.2, -149]]) l(x, y, z, 1, .74, .38, 1.6); l(742, 12.2, -140, 1, .86, .6, 1.3); for (let i = 0; i < 9; i++) if (i % 3 !== 1) l(801 + i * 4.8, 2.5, -145.6, 1, .72, .36, .9); l(742, 19, -146, 1, .1, .05, .9, .5); }
    else for (let x = 0; x <= largo; x += 90) for (const s of [-1, 1]) l(x, .5, s * (p.ancho / 2 + 1.6), 1, .55, .2, .7); // faroles a querosén
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((v) => v.slice(0, 4))), 4)); q.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((v) => v.slice(4))), 4)); q.instanceCount = L.length;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNoche: U.uNoche, uNublado: U.uNublado, uBruma: U.uBruma }, vertexShader: 'attribute vec4 a, b; varying vec2 v; varying vec3 c; uniform float uNoche, uNublado, uBruma; void main(){ vec4 p = modelViewMatrix * vec4(a.xyz, 1.); float d = -p.z; float f = max(uNoche, max(b.w, uNublado * .35)); float t = a.w * (1. + uNoche * .8) + d * .0045; p.xy += position.xy * t * 2.2; p.z += .6; v = position.xy * 2.; c = b.rgb * f * exp(-d * uBruma * .5) * min(1., 1.6 - d / 16000.); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float r = length(v); float k = exp(-r * r * 26.) * 1.6 + exp(-r * 5.5) * .55; k *= smoothstep(1., .6, r); gl_FragColor = vec4(c * k, 1.); }' });
    const o = new THREE.Mesh(q, m); o.frustumCulled = false; o.renderOrder = 6; g.add(o); this.focos = this.focos || []; this.focos.push(o);
    if (p.base) { // charcos de luz delante de los hangares
      const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,100,.55)'); gr.addColorStop(.5, 'rgba(255,170,80,.18)'); gr.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const gs = [[520, 34], [566, 34], [640, 44], [1010, 28], [1050, 28], [742, 24], [820, 46]].map(([a, w]) => { const c = new THREE.PlaneGeometry(w * 1.3, w * 1.2); c.rotateX(-Math.PI / 2); c.translate(a, .08, -136); return c; }); this.charcos = new THREE.Mesh(unir(gs), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.charcos.renderOrder = 3; g.add(this.charcos); }
  }
  papi(g, p, largo) { // luces de senda: rojas si venís bajo, blancas si venís alto
    this.papis = this.papis || []; for (const [x, dir] of [[300, 1], [largo - 300, -1]]) for (let i = 0; i < 4; i++) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }); const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), m); o.position.set(x, 0.75, -(p.ancho / 2 + 8 + i * 5)); g.add(o); this.papis.push({ m, o, x: p.x0 + x, dir, ang: (2.5 + i * 0.33) * Math.PI / 180 }); }
  }
  manga(g, x, z) {
    const poste = new THREE.Mesh(unirColor([pinta(tubo([0, 0, 0], [0, 7, 0], 0.09, 0.06, 6), 0xe8e4d8)]), conAire(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))); const t = new THREE.Group(); t.position.set(x, 0, z); t.add(poste); const segs = [], n = 6;
    for (let i = 0; i < n; i++) { const s = new THREE.Group(), r0 = 0.48 - i * 0.05, c = new THREE.CylinderGeometry(r0 - 0.05, r0, 0.72, 12, 1, true); c.rotateZ(-Math.PI / 2); c.translate(0.36, 0, 0); s.add(new THREE.Mesh(c, conAire(new THREE.MeshLambertMaterial({ color: i % 2 ? 0xf0ece0 : 0xd2410f, side: THREE.DoubleSide })))); if (i) { s.position.x = 0.72; segs[i - 1].add(s); } else { s.position.y = 6.8; t.add(s); } segs.push(s); }
    g.add(t); this.mangas.push(segs);
  }
  actualizar(t, viento, pos) {
    { const n = U.uNoche.value, k = n ? 2.2 : 0.16 + U.uNublado.value * .5; this.pueblo.ventanas.color.setRGB(k, k * .92, k * .8); }
    if (this.charcos) this.charcos.visible = U.uNoche.value > 0;
    const v = Math.abs(viento), caida = 1.35 * Math.exp(-v / 4.5);
    for (const s of this.mangas) { s[0].rotation.y = viento < 0 ? Math.PI : 0; s.forEach((q, i) => { q.rotation.z = -caida / 3.2 * (i < 4 ? 1 : 0.35) + Math.sin(t * (2.2 + v * 0.25) - i * 0.8) * 0.05 * Math.min(1, v / 4); }); }
    for (const p of this.papis) { const dx = (p.x - pos.x) * p.dir, a = Math.atan2(pos.y - 1, Math.max(1, dx)), alto = dx > 0 && a > p.ang; p.m.color.setRGB(alto ? 2.4 : 2.6, alto ? 2.3 : 0.16, alto ? 1.9 : 0.08); const d = Math.abs(pos.x - p.x); p.o.scale.setScalar(1 + Math.min(14, d / 160)); }
  }
}

// Pistas y edificios de cada aeródromo.
import * as THREE from 'three';
import { conAire } from './cielo.js';
import { PISTAS, altura } from './relieve.js';
import { unir, caja, tubo } from '../modelos/formas.js';

function texturaNumeros() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 230px "B612", Arial, sans-serif';
  x.fillText('09', 128, 140); x.fillText('27', 384, 140); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
const pinta = (g, col, em = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col); for (let i = 0; i < n; i++) a.set([c.r * (1 + em), c.g * (1 + em), c.b * (1 + em)], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function unirColor(lista) { const g = unir(lista); const n = g.attributes.position.count, C = new Float32Array(n * 3); let o = 0; for (const l of lista) { C.set(l.attributes.color.array, o * 3); o += l.attributes.position.count; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }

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
    const matEd = conAire(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.0, side: THREE.DoubleSide }));
    for (const p of PISTAS) {
      const g = new THREE.Group(); g.position.x = p.x0; this.g.add(g); const largo = p.x1 - p.x0;
      const q = new THREE.PlaneGeometry(largo + 120, p.ancho + 8, 60, 2); q.rotateX(-Math.PI / 2); q.translate(largo / 2, 0.03, 0); g.add(this.pista(q, p, largo, num));
      const cosas = [];
      if (p.base) {
        // Plataforma y calles de rodaje
        for (const [a, b, c, d] of [[420, 1180, -150, -62], [440, 480, -63, -19], [1120, 1160, -63, -19]]) { const r = new THREE.PlaneGeometry(b - a, d - c, Math.ceil((b - a) / 40), 2); r.rotateX(-Math.PI / 2); r.translate((a + b) / 2, 0.022, (c + d) / 2); g.add(this.plataforma(r)); }
        cosas.push(...hangar(520, -150, 36, 40, 13), ...hangar(566, -150, 36, 40, 13), ...hangar(640, -152, 48, 46, 16), ...torre(742, -146), ...camion(612, -112), ...hangar(1010, -150, 30, 30, 11), ...hangar(1050, -150, 30, 30, 11));
        cosas.push(pinta(caja(820, 2.4, -152, 46, 4.8, 12), 0xcfc9b8), pinta(caja(820, 5, -152, 48, 0.5, 14), 0x7a2516)); for (let i = 0; i < 9; i++) cosas.push(pinta(caja(801 + i * 4.8, 2.5, -145.9, 2.4, 1.5, 0.1), 0x2a3c42));
        for (const [i, z] of [[0, -172], [1, -186]]) for (let k = 0; k < 2; k++) { const t = new THREE.CylinderGeometry(6, 6, 7, 24); t.translate(905 + k * 16, 3.5, z); cosas.push(pinta(t, 0xdedbcf)); }
        for (let i = 0; i < 26; i++) cosas.push(pinta(caja(560 + (i % 13) * 2.2, 0.5 + ((i / 13) | 0) * 0.9, -139 + (i % 3) * 0.3, 1, 0.85, 0.7), i % 4 ? 0x5a4630 : 0x3f4a2c));
      } else {
        cosas.push(...hangar(300, -70, 22, 24, 9)); cosas.push(pinta(caja(350, 2.2, -72, 14, 4.4, 8), 0xe5e0d0)); const t = new THREE.ConeGeometry(11, 3.4, 4); t.rotateY(Math.PI / 4); t.scale(1, 1, 0.62); t.translate(350, 6.1, -72); cosas.push(pinta(t, 0xa03a22));
        cosas.push(...[0, 1, 2, 3].map((i) => pinta(tubo([392 + (i & 1) * 3, 0, -76 + (i >> 1) * 3], [393.5, 13, -74.5], 0.09, 0.05, 5), 0x9aa0a0))); const m = new THREE.CylinderGeometry(2.6, 2.6, 0.08, 18); m.rotateX(Math.PI / 2); m.translate(393.5, 13, -73.8); cosas.push(pinta(m, 0xb9bfbf));
      }
      // Alambrado, balizas y conos
      for (let x = -200; x < largo + 200; x += 9) { cosas.push(pinta(caja(x, 0.65, -205, 0.14, 1.3, 0.14), 0x6a5a45)); } for (const y of [0.5, 0.85, 1.2]) cosas.push(pinta(caja(largo / 2, y, -205, largo + 400, 0.02, 0.02), 0x8a8a84));
      for (let x = 0; x <= largo; x += 60) for (const s of [-1, 1]) { cosas.push(pinta(caja(x, 0.17, s * (p.ancho / 2 + 1.6), 0.22, 0.34, 0.22), p.tipo === 'asfalto' ? 0xf4e7b0 : 0xffffff, 0.6)); }
      const ed = new THREE.Mesh(unirColor(cosas), matEd); ed.receiveShadow = true; g.add(ed);
      this.sombras(g, p);
      this.papi(g, p, largo); this.manga(g, p.base ? 250 : 140, -58);
    }
  }
  pista(geo, p, largo, num) {
    const m = conAire(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), (s) => {
      s.uniforms.tNum = { value: num }; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tNum, tRuido, tGrano; varying vec3 vL;
        float caja(float v, float a, float b, float f){ return smoothstep(a - f, a + f, v) * (1. - smoothstep(b - f, b + f, v)); }`)
        .replace('#include <map_fragment>', `{
          float x = vL.x, z = vL.z, L = ${largo.toFixed(1)}, A = ${(p.ancho / 2).toFixed(1)}; float fx = max(fwidth(x), .01), fz = max(fwidth(z), .01);
          vec3 n1 = texture2D(tRuido, vec2(x, z) / 90.).rgb, n2 = texture2D(tRuido, vec2(x, z) / 17.).rgb; float g = texture2D(tGrano, vec2(x, z) / 3.).g; g = mix(g, .5, smoothstep(.1, .6, fx));
          float borde = 1. - smoothstep(A - .3, A + .6 + n2.r * 1.6, abs(z)); borde *= caja(x, -40. - n2.r * 3., L + 40. + n2.g * 3., 1.5);
          ${p.tipo === 'asfalto' ? `
          vec3 c = mix(vec3(.070, .070, .073), vec3(.115, .112, .106), n1.r * .7 + n2.g * .3) * (.72 + .55 * g);
          c *= 1. - .35 * caja(fract(x / 7.5), .0, .012, fx / 7.5) ; c = mix(c, vec3(.03), smoothstep(.70, .78, n1.b) * .35);
          float goma = (exp(-pow((x - 330.) / 150., 2.)) + exp(-pow((x - L + 330.) / 150., 2.))) * exp(-pow(z / 6.5, 2.)) * (.45 + .5 * n2.r); c = mix(c, vec3(.022), goma * .85);
          float bl = 0.; float u = x < L * .5 ? x : L - x; float zz = x < L * .5 ? z : -z;
          bl = max(bl, caja(fract((x - 90.) / 50.), 0., .6, fx / 50.) * caja(abs(z), -.1, .45, fz) * step(110., u));
          bl = max(bl, caja(u, 6., 36., fx) * caja(abs(z), 2., A - 2., fz) * caja(fract(abs(z) / 3.), .15, .72, fz / 3.));
          bl = max(bl, caja(u, 300., 345., fx) * caja(abs(z), 6., 12., fz)); bl = max(bl, caja(u, 150., 172., fx) * (caja(abs(z), 6., 7.8, fz) + caja(abs(z), 8.8, 10.6, fz)));
          bl = max(bl, caja(abs(z), A - 1.4, A - .5, fz)); bl = max(bl, caja(u, 0., 1.8, fx) * step(abs(z), A));
          vec2 q = vec2(zz / 13. + .5, (u - 48.) / 20.); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) bl = max(bl, texture2D(tNum, vec2((x < L * .5 ? 0. : .5) + (1. - q.x) * .5, q.y)).r);
          bl *= .92 - .30 * smoothstep(.35, .9, n2.b) - .35 * smoothstep(.52, .8, g); bl *= 1. - goma * .6; c = mix(c, vec3(.74, .73, .69), bl);` : `
          vec3 c = mix(vec3(.16, .19, .055), vec3(.25, .22, .085), n1.r) * (.6 + .7 * g); float hu = exp(-pow((abs(z) - 1.8) / .8, 2.)); c = mix(c, vec3(.20, .145, .085), hu * .55 * smoothstep(.3, .6, n1.g)); borde *= .8;`}
          diffuseColor = vec4(c, borde); }`);
    });
    const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.renderOrder = 2; return o;
  }
  plataforma(geo) {
    const m = conAire(new THREE.MeshStandardMaterial({ roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), (s) => {
      s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRuido, tGrano; varying vec3 vL;').replace('#include <map_fragment>', `{ vec2 p = vL.xz; vec3 n = texture2D(tRuido, p / 60.).rgb; float g = mix(texture2D(tGrano, p / 3.).g, .5, smoothstep(.1, .6, fwidth(p.x)));
        vec2 b = floor(p / 6.); float id = fract(sin(dot(b, vec2(12.98, 78.2))) * 4375.5); vec2 f = abs(fract(p / 6.) - .5); float fw = fwidth(p.x) / 6. + fwidth(p.y) / 6.; float j = smoothstep(.49 - fw, .495, max(f.x, f.y));
        vec3 c = mix(vec3(.21, .205, .19), vec3(.30, .29, .27), id * .5 + n.r * .5) * (.8 + .35 * g); c = mix(c, vec3(.08), j * .6 / (1. + fw * 30.)); c = mix(c, vec3(.05), smoothstep(.66, .8, n.b) * .5); diffuseColor.rgb = c; }`); });
    const o = new THREE.Mesh(geo, m); o.receiveShadow = true; return o;
  }
  sombras(g, p) { // sombra suave al pie de los edificios
    const L = p.base ? [[543, -166, 100, 52], [640, -172, 58, 58], [745, -146, 22, 14], [1030, -164, 80, 40], [820, -152, 54, 20], [612, -112, 10, 4], [913, -179, 34, 30]] : [[300, -80, 28, 32], [350, -72, 20, 14]];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 10, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false }); const gs = L.map(([a, z, w, d]) => { const q = new THREE.PlaneGeometry(w * 1.35, d * 1.5); q.rotateX(-Math.PI / 2); q.translate(a + 3, 0.05, z + 2); return q; }); const o = new THREE.Mesh(unir(gs), m); o.renderOrder = 2; g.add(o);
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
    const v = Math.abs(viento), caida = 1.35 * Math.exp(-v / 4.5);
    for (const s of this.mangas) { s[0].rotation.y = viento < 0 ? Math.PI : 0; s.forEach((q, i) => { q.rotation.z = -caida / 3.2 * (i < 4 ? 1 : 0.35) + Math.sin(t * (2.2 + v * 0.25) - i * 0.8) * 0.05 * Math.min(1, v / 4); }); }
    for (const p of this.papis) { const dx = (p.x - pos.x) * p.dir, a = Math.atan2(pos.y - 1, Math.max(1, dx)), alto = dx > 0 && a > p.ang; p.m.color.setRGB(alto ? 2.4 : 2.6, alto ? 2.3 : 0.16, alto ? 1.9 : 0.08); const d = Math.abs(pos.x - p.x); p.o.scale.setScalar(1 + Math.min(14, d / 160)); }
  }
}

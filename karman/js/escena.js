// Junta todo lo que se ve. No sabe nada de botones ni de reglas del juego.
import * as THREE from 'three';
import { Cielo, U, HORAS, TIEMPOS, instalarAire } from './mundo/cielo.js';
import { Terreno } from './mundo/terreno.js';
import { Nubes } from './mundo/nubes.js';
import { Aeropuertos } from './mundo/aeropuerto.js';
import { Vida } from './mundo/vida.js';
import { Particulas, Estela, Precipitacion } from './mundo/particulas.js';
import { suelo, ponerPiso } from './mundo/relieve.js';
import { crearP51 } from './modelos/p51.js';
import { Camara } from './camara.js';

const ARCHIVOS = { fuselaje: 'p51-fuselaje', fuselajeRM: 'p51-fuselaje-rm', fuselajeN: 'p51-fuselaje-n', ala: 'p51-ala', alaRM: 'p51-ala-rm', alaN: 'p51-ala-n', ruido: 'ruido', grano: 'grano', montana: 'montana-n', agua: 'agua-n', nubes: 'nubes', follaje: 'follaje', humo: 'humo', piso: 'piso' };
const REPITE = ['ruido', 'grano', 'montana', 'agua', 'piso'], COLOR = ['fuselaje', 'ala', 'follaje'];

export async function cargarTexturas(avance) {
  const l = new THREE.TextureLoader(), T = {}, claves = Object.keys(ARCHIVOS); let n = 0;
  await Promise.all(claves.map(async (k) => { const t = await l.loadAsync(`recursos/${ARCHIVOS[k]}.webp`); if (REPITE.includes(k)) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (COLOR.includes(k)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = k === 'nubes' || k === 'humo' ? 1 : k === 'piso' || k === 'fuselaje' ? 8 : 4; T[k] = t; avance(++n / claves.length); }));
  return T;
}

export class Escena {
  constructor(lienzo, tex, calidad) {
    instalarAire(); this.calidad = calidad;
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: calidad.suavizado, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = calidad.sombras; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    U.tRuido.value = tex.ruido; U.tGrano.value = tex.grano;
    const s = this.s = new THREE.Scene(); s.fog = new THREE.Fog(0xffffff, 1, 2);
    this.camara = new Camara(); this.cielo = new Cielo(r, s); this.terreno = new Terreno(s, tex, calidad, r); this.nubes = new Nubes(s, tex.nubes, calidad.nubes); this.aero = new Aeropuertos(s, tex);
    this.part = new Particulas(s, tex.humo, calidad.particulas); this.vida = new Vida(s, this.part); this.lluvia = new Precipitacion(s, calidad.gotas || 1100); this.estelas = [new Estela(s), new Estela(s)];
    this.modelo = crearP51(tex); this.modelo.raiz.traverse((o) => { if (o.material) o.material.fog = false; }); s.add(this.modelo.raiz); this.tenir(); this.disco(); this.llamas(tex.humo); this.restos = [];
    this.escala = 1; this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion();
  }
  ponerHora(h, t = TIEMPOS.despejado) { ponerPiso(t); this.cielo.ponerHora(h, t); this.terreno.xReflejo = null; }
  // La pintura del taller: todo lo rojo del avión toma el color elegido, de la trompa a la cola
  tenir() {
    this.pint = { uNuevo: { value: new THREE.Color(0xb3200e) }, uViejo: { value: new THREE.Color(0xb3200e) }, uFrente: { value: -9 } }; const M = this.modelo.M; M.pintura.color.set(0xffffff);
    for (const m of [M.piel, M.ala, M.pintura]) { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.pint); s.vertexShader = 'varying vec3 vMundoP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMundoP = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vMundoP; uniform vec3 uNuevo, uViejo; uniform float uFrente;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 q = diffuseColor.rgb; float k = ${m === M.pintura ? '1.' : 'smoothstep(.10, .30, q.r - max(q.g, q.b) * 1.6)'}; float b = ${m === M.pintura ? '1.' : 'clamp(q.r / .38, 0., 1.35)'}; float f = uFrente > -8. ? smoothstep(uFrente - .06, uFrente + .06, vMundoP.x + sin(vMundoP.y * 9.) * .05) : 1.; diffuseColor.rgb = mix(q, mix(uViejo, uNuevo, f) * b, k); }`); }; m.customProgramCacheKey = () => (m === M.pintura ? 'pintura' : 'piel'); }
  }
  pintar(c, x = null) { if (x === null) { this.pint.uNuevo.value.set(c); this.pint.uViejo.value.set(c); this.pint.uFrente.value = -9; } else { this.pint.uViejo.value.copy(this.pint.uNuevo.value); this.pint.uNuevo.value.set(c); this.pint.uFrente.value = x; } }
  // Hélice girando: disco difuso con las palas insinuadas
  disco() {
    const g = new THREE.CircleGeometry(1.7, 48); g.rotateY(Math.PI / 2);
    this.matDisco = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uG: { value: 0 }, uColSol: U.uColSol, uAmb: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 v; void main(){ v = position.zy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uA, uG; uniform vec3 uColSol, uAmb; varying vec2 v; void main(){ float r = length(v), a = atan(v.y, v.x); if (r < .3) discard; float p = pow(abs(cos((a - uG) * 2.)), 14.); float punta = smoothstep(1.58, 1.61, r) * smoothstep(1.70, 1.67, r); float f = mix(.20, .11, r / 1.7) + p * .20; vec3 c = mix(vec3(.02), vec3(.75, .45, .03), punta) * (uColSol * .10 + uAmb); c += uColSol * .012 * pow(abs(cos(a - .8)), 24.); gl_FragColor = vec4(c, (f + punta * .12) * uA * smoothstep(1.7, 1.66, r));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = this.oDisco = new THREE.Mesh(g, this.matDisco); o.position.copy(this.modelo.p.helice.position); o.position.x -= 0.40; o.renderOrder = 4; this.modelo.raiz.add(o);
  }
  llamas(tex) {
    const g = new THREE.BufferGeometry(), pos = [], uv = [], ix = []; let b = 0;
    for (const l of [1, -1]) for (let i = 0; i < 6; i++) { const x = 3.2 - (1.16 + i * 0.235) - 0.14, z = l * (0.47 + i * 0.004), y = 0.36; for (const [dx, dy, u, v] of [[0.04, -.045, 1, 0], [-0.40, -.07, 0, 0], [-0.40, .06, 0, 1], [0.04, .045, 1, 1]]) { pos.push(x + dx, y + dy, z + (dx < 0 ? l * 0.05 : 0)); uv.push(u * .5, v * .5); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); b += 4; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.matLlama = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, color: 0x000000 }); const o = new THREE.Mesh(g, this.matLlama); o.renderOrder = 5; this.modelo.raiz.add(o);
  }
  tamano(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr * this.escala); this.r.setSize(w, h, false); this.camara.tamano(w, h); }
  ponerEscala(e) { this.escala = e; this.tamano(this.w, this.h, this.dpr); }

  // Llena el terreno alrededor antes de empezar, así no aparece de golpe.
  async preparar(a, avance) {
    this.camara.colocar(a, suelo, true); let total = 0;
    for (let i = 0; i < 400; i++) { this.terreno.actualizar(this.camara.c, a.y, 14); total = Math.max(total, this.terreno.cola.length); avance?.(1 - this.terreno.cola.length / Math.max(1, total)); if (!this.terreno.cola.length) break; await new Promise((ok) => setTimeout(ok, 0)); }
  }

  // Lo que se ve por el portón del hangar: el mismo campo, desde la cámara de adentro
  fondo(cam, corre, dt, viento, t, a) {
    U.uTiempo.value = t % 4000; U.uSoplo.value = viento; const c = this.camara.c; c.position.copy(cam.position).add(corre); c.quaternion.copy(cam.quaternion); c.aspect = cam.aspect; c.fov = cam.fov; c.near = 6; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.cielo.actualizar(c.position.y); this.cielo.mezclar(c.position.y); const amb = this.cielo.colorAmbiente;
    this.part.actualizar(dt, c, amb, viento, suelo); this.lluvia.actualizar(dt, this.cielo.tiempo.cae, c, 26, 0, 0, viento, amb); this.terreno.actualizar(c, c.position.y); this.terreno.colorAgua(amb); this.terreno.pasto.actualizar(c.position.x, 0, 24); this.nubes.actualizar(c, dt, amb, viento * 1.4); this.aero.actualizar(t, viento, a); this.vida.actualizar(dt, t, a, viento, amb);
    this.estelas.forEach((e) => { e.o.visible = false; }); this.r.render(this.s, c);
  }

  dibujar(a, dt, viento, t) {
    U.uTiempo.value = t % 4000; U.uSoplo.value = viento; const m = this.modelo, C = this.camara; if (C.c.near === 6) C.tamano(this.w, this.h);
    C.colocar(a, suelo, false, dt); this.cielo.actualizar(C.c.position.y); this.cielo.mezclar(C.c.position.y); const amb = this.cielo.colorAmbiente;
    this.ubicar(a); m.raiz.visible = !a.estrellado;
    m.actualizar(a, dt);
    const giro = a.rpm * 0.479, k = THREE.MathUtils.smoothstep(giro, 140, 420); m.p.palasGrupo.visible = k < 0.98 && !a.roto.helice; this.oDisco.visible = k > 0.02 && !a.roto.helice; this.matDisco.uniforms.uA.value = k; this.matDisco.uniforms.uG.value = t * 7; this.matDisco.uniforms.uAmb.value.set(...amb); if (m.p.palasGrupo.visible) m.p.palasGrupo.scale.setScalar(1);
    const f = a.kW > 30 ? (0.10 + 0.5 * Math.max(0, a.potencia - 0.5)) * (0.7 + 0.5 * Math.random()) * ((this.cielo.hora.noche || this.cielo.hora === HORAS.ocaso) ? 1.8 : 0.5) : 0; this.matLlama.color.setRGB(f * 1.0, f * 0.42, f * 0.55);
    this.cielo.seguir(m.raiz.position, a.altura);
    this.estelasAla(a, dt); this.part.actualizar(dt, C.c, amb, viento, suelo); this.moverRestos(dt); this.lluvia.actualizar(dt, this.cielo.tiempo.cae, C.c, C.d, a.vx, a.vy, viento, amb);
    this.terreno.actualizar(C.c, C.c.position.y); this.terreno.colorAgua(amb); this.terreno.pasto.actualizar(C.c.position.x, a.altura, C.d);
    this.nubes.actualizar(C.c, dt, amb, viento * 1.4); this.aero.actualizar(t, viento, a); this.vida.actualizar(dt, t, a, viento, amb);
    this.terreno.reflejar(this.r, this.s, C.c.position.x, [this.nubes.malla, this.part.o, this.lluvia.o, m.raiz, this.aero.g, this.vida.e, this.estelas[0].o, this.estelas[1].o]);
    this.r.info.reset(); this.r.render(this.s, C.c);
  }
  estelasAla(a, dt) {
    const alto = Math.max(0, Math.min(1, (a.y - 8200) / 700)), g = Math.max(0, Math.min(1, (Math.abs(a.nzAero || 0) - 3.6) / 2.5)) * (a.y < 5000 ? 1 : 0.2), v = new THREE.Vector3();
    this.estelas.forEach((e, i) => { const l = i ? -1 : 1; if (alto > 0) v.set(-2.5, 0.2, l * 0.5); else v.set(-0.4, 0.05, l * 5.6); v.applyQuaternion(this.modelo.raiz.quaternion); e.actualizar(dt, a.x + v.x, a.y + v.y, v.z, a.estrellado ? 0 : Math.max(alto * 0.75, g * 0.55), alto > 0 ? 0.55 : 0.05, alto > 0 ? 9 : 0.9); });
  }
  ubicar(a) { const r = this.modelo.raiz; r.position.set(a.x, a.y, 0); this.q1.setFromAxisAngle(EZ, a.theta); this.q2.setFromAxisAngle(EX, a.phi); r.quaternion.copy(this.q1).multiply(this.q2); }
  // Rotura: el modelo se parte en pedazos que vuelan con su propia física
  romper(a) {
    const m = this.modelo; this.ubicar(a); m.raiz.updateMatrixWorld(true); const lista = [];
    m.raiz.traverse((o) => { if (o.isMesh && o.visible && o.material !== m.M.vidrio && o !== this.oDisco && !(o.material.isMeshBasicMaterial)) lista.push(o); });
    for (const o of lista) { const c = new THREE.Mesh(o.geometry, o.material); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); o.geometry.computeBoundingSphere(); const grande = o.geometry.boundingSphere.radius > 2; const v = 0.35 + Math.random() * 0.5;
      this.s.add(c); this.restos.push({ o: c, vx: a.vx * v + (Math.random() - .5) * 14, vy: Math.abs(a.vy) * 0.3 + Math.random() * (grande ? 4 : 14), vz: (Math.random() - .5) * (grande ? 3 : 16), w: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(grande ? 1.6 : 12), quieto: false, grande }); }
  }
  moverRestos(dt) {
    for (const r of this.restos) { if (r.quieto) continue; r.vy -= 9.8 * dt; const p = r.o.position; p.x += r.vx * dt; p.y += r.vy * dt; p.z += r.vz * dt; const w = r.w.length(); if (w > 0.01) { this.q1.setFromAxisAngle(r.w.clone().divideScalar(w), w * dt); r.o.quaternion.premultiply(this.q1); }
      const h = suelo(p.x) + (r.grande ? 0.5 : 0.15); if (p.y < h) { p.y = h; r.vy = Math.abs(r.vy) * 0.28; r.vx *= 0.72; r.vz *= 0.7; r.w.multiplyScalar(0.6); if (Math.hypot(r.vx, r.vy, r.vz) < 0.8) r.quieto = true; } }
  }
  limpiar() { this.restos.forEach((r) => this.s.remove(r.o)); this.restos = []; this.part.limpiar(); this.estelas.forEach((e) => e.limpiar()); this.modelo.raiz.visible = true; }
}
const EZ = new THREE.Vector3(0, 0, 1), EX = new THREE.Vector3(1, 0, 0);

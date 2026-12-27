// Junta todo lo que se ve. No sabe nada de botones ni de reglas del juego.
import { ponerArte } from './modelos/arte.js';
import * as THREE from 'three';
import { estacion } from './historia/paso.js';
import { Cielo, U, HORAS, TIEMPOS, instalarAire } from './mundo/cielo.js';
import { Terreno } from './mundo/terreno.js';
import { Nubes } from './mundo/nubes.js';
import { Aeropuertos } from './mundo/aeropuerto.js';
import { Vida } from './mundo/vida.js';
import { Particulas, Estela, Precipitacion } from './mundo/particulas.js';
import { suelo, ponerPiso } from './mundo/relieve.js';
import { crearP51 } from './modelos/p51.js';
import { Camara } from './camara.js';
import { Nave, naveDe } from './nave.js';
import { Cosas } from './mundo/cosas.js';

const ARCHIVOS = { fuselaje: 'p51-fuselaje', fuselajeRM: 'p51-fuselaje-rm', fuselajeN: 'p51-fuselaje-n', ala: 'p51-ala', alaRM: 'p51-ala-rm', alaN: 'p51-ala-n', ruido: 'ruido', grano: 'grano', montana: 'montana-n', agua: 'agua-n', nubes: 'nubes', follaje: 'follaje', humo: 'humo', piso: 'piso' };
const REPITE = ['ruido', 'grano', 'montana', 'agua', 'piso'], COLOR = ['fuselaje', 'ala', 'follaje'];

export async function cargarTexturas(avance) {
  const l = new THREE.TextureLoader(), T = {}, claves = Object.keys(ARCHIVOS); let n = 0;
  await Promise.all(claves.map(async (k) => { const t = await l.loadAsync(`recursos/${ARCHIVOS[k]}.webp`); if (REPITE.includes(k)) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (COLOR.includes(k)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = k === 'nubes' || k === 'humo' ? 1 : k === 'piso' || k === 'fuselaje' ? 8 : 4; T[k] = t; avance(++n / claves.length); }));
  return T;
}

export class Escena {
  constructor(lienzo, tex, calidad) {
    instalarAire(); this.calidad = calidad; this.tex = tex;
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: calidad.suavizado, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = calidad.sombras; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    U.tRuido.value = tex.ruido; U.tGrano.value = tex.grano;
    const s = this.s = new THREE.Scene(); s.fog = new THREE.Fog(0xffffff, 1, 2);
    this.camara = new Camara(); this.cielo = new Cielo(r, s); this.terreno = new Terreno(s, tex, calidad, r); this.nubes = new Nubes(s, tex.nubes, calidad.nubes); this.estacion = estacion(); s.add(this.estacion); this.aero = new Aeropuertos(s, tex);
    this.part = new Particulas(s, tex.humo, calidad.particulas); this.vida = new Vida(s, this.part); this.lluvia = new Precipitacion(s, calidad.gotas || 1100); this.estelas = [new Estela(s), new Estela(s)];
    this.pampero = this.nave = new Nave(s, crearP51(tex), tex.humo); this.id = 'p51d'; this.modelo = this.nave.m; this.pint = { uNuevo: { value: new THREE.Color(0xb3200e) }, uViejo: { value: new THREE.Color(0xb3200e) }, uFrente: { value: -9 } }; this.tenir(this.modelo); this.restos = []; this.otros = new Set(); this.extra = new Set(); this.cosas = new Cosas(s, this.part, tex);
    this.escala = 1; this.q1 = new THREE.Quaternion();
  }
  ponerHora(h, t = TIEMPOS.despejado) { ponerPiso(t); this.cielo.ponerHora(h, t); this.terreno.xReflejo = null; }
  // La pintura del taller: todo lo rojo del avión toma el color elegido, de la trompa a la cola
  tenir(modelo) {
    const M = modelo.M; M.pintura.color.set(0xffffff);
    for (const m of new Set([M.piel, M.ala, M.pintura])) { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.pint); s.vertexShader = 'varying vec3 vMundoP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMundoP = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vMundoP; uniform vec3 uNuevo, uViejo; uniform float uFrente;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 q = diffuseColor.rgb; float k = ${m === M.pintura ? '1.' : 'smoothstep(.10, .30, q.r - max(q.g, q.b) * 1.6)'}; float b = ${m === M.pintura ? '1.' : 'clamp(q.r / .38, 0., 1.35)'}; float f = uFrente > -8. ? smoothstep(uFrente - .06, uFrente + .06, vMundoP.x + sin(vMundoP.y * 9.) * .05) : 1.; diffuseColor.rgb = mix(q, mix(uViejo, uNuevo, f) * b, k); }`); }; m.customProgramCacheKey = () => (m === M.pintura ? 'pintura' : 'piel'); }
  }
  pintar(c, x = null) { if (x === null) { this.pint.uNuevo.value.set(c); this.pint.uViejo.value.set(c); this.pint.uFrente.value = -9; } else { this.pint.uViejo.value.copy(this.pint.uNuevo.value); this.pint.uNuevo.value.set(c); this.pint.uFrente.value = x; } }
  // El dibujo de la trompa y el parche van en el Mustang; la campera y el casco, en quien maneja
  arte(d, p) { if (this._arte === `${d} ${p}`) return; this._arte = `${d} ${p}`; ponerArte(this.pampero.m, d, p); }
  vestir() { const M = this.modelo.M, t = this.traje; if (t) { M.tela?.color.set(t[0]); M.cuero?.color.set(t[1]); } }
  // Cambia el avión que se maneja. El Pampero queda siempre armado; los demás se arman al pedirlos
  poner(id) {
    if (id === this.id) return; if (this.nave !== this.pampero) this.nave.quitar(); else this.pampero.m.raiz.visible = false; this.id = id;
    if (id === 'p51d') { this.nave = this.pampero; this.nave.m.raiz.visible = true; } else { this.nave = naveDe(this.s, id); this.tenir(this.nave.m); } this.modelo = this.nave.m; this.vestir(); const p = this.modelo.p; this.camara.talla = p.largo ? THREE.MathUtils.clamp(Math.max(p.largo, p.alto * 2.4) / 9.8, 0.72, 2.1) : 1;
  }
  // Otro avión en escena: enemigo, compañero o fantasma. Se le pasa cualquier cosa con x, y, theta, phi
  sumar(id, a, op = {}) { const n = id === 'p51d' ? new Nave(this.s, crearP51(this.tex), this.tex.humo) : naveDe(this.s, id); if (op.fantasma) n.fantasma(op.color); n.a = a; this.otros.add(n); return n; }
  quitar(n) { if (this.otros.delete(n)) n.quitar(); }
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
    const osc = this.cielo.hora.noche || this.cielo.hora === HORAS.ocaso; this.nave.dibujar(a, dt, t, amb, osc); for (const n of this.otros) n.dibujar(n.a, dt, t, amb, osc); this.cosas.actualizar(dt, t, a, C.c, viento); for (const q of this.extra) q.actualizar(dt, C.c, amb, viento);
    this.cielo.seguir(m.raiz.position, a.altura);
    this.estelasAla(a, dt); this.part.actualizar(dt, C.c, amb, viento, suelo); this.moverRestos(dt); this.lluvia.actualizar(dt, this.cielo.tiempo.cae, C.c, C.d, a.vx, a.vy, viento, amb);
    this.terreno.actualizar(C.c, C.c.position.y); this.terreno.colorAgua(amb); this.terreno.pasto.actualizar(C.c.position.x, a.altura, C.d);
    { const E = this.estacion; E.visible = Math.abs(C.c.position.x - E.position.x) < 4000; if (E.visible) { E.userData.copas.rotation.y += dt * (1 + Math.abs(viento)); if (Math.random() < dt * 7) this.part.echar('vapor', ...E.userData.chimenea, viento * .3, 1.4, 0, .7); } } this.nubes.actualizar(C.c, dt, amb, viento * 1.4); this.aero.actualizar(t, viento, a); this.vida.actualizar(dt, t, a, viento, amb);
    this.terreno.reflejar(this.r, this.s, C.c.position.x, [this.nubes.malla, this.part.o, this.lluvia.o, m.raiz, this.aero.g, this.vida.e, this.estelas[0].o, this.estelas[1].o]);
    this.r.info.reset(); this.r.render(this.s, C.c); if (this.visor) this.mirar(a);
  }
  // El visor de la máquina de fotos: lo que se ve derecho para abajo, en un recuadro
  mirar(a) {
    const V = this.visor, c = this.cV ||= new THREE.PerspectiveCamera(34, 1.4, 6, 60000), r = this.r, y = this.h - V.y - V.h; c.aspect = V.w / V.h; c.up.set(0, 0, -1); c.position.set(a.x, a.y - 4, 0); c.lookAt(a.x, a.y - 1000, -60 * a.altura / 1000 - 40); c.updateProjectionMatrix(); c.updateMatrixWorld(); c.near = 6;
    const n = this.nubes.malla.visible; this.nubes.malla.visible = false; r.setScissorTest(true); r.setViewport(V.x, y, V.w, V.h); r.setScissor(V.x, y, V.w, V.h); r.render(this.s, c); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); this.nubes.malla.visible = n;
  }
  // Cámara libre: la usan los cohetes y las escenas. sujeto: {x, y, alto} para la sombra y las partículas
  libre(pos, mira, fov, suj, dt, viento, t, cerca = 0.5) {
    U.uTiempo.value = t % 4000; U.uSoplo.value = viento; const c = this.camara.c; c.position.set(...pos); c.up.set(0, 1, 0); c.lookAt(...mira); c.aspect = this.w / this.h; c.fov = fov; // Lejos del sujeto y alto, el plano cercano se aleja: si no, el agua se cuela por el terreno
    c.near = pos[1] > 400 ? Math.max(cerca, Math.min(30, (Math.hypot(pos[0] - suj.x, pos[1] - suj.y, pos[2]) - (suj.alto || 15)) * 0.4)) : cerca; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.cielo.actualizar(c.position.y); this.cielo.mezclar(c.position.y); const amb = this.cielo.colorAmbiente, a = suj.a || { x: suj.x, y: suj.y, z: 0, vx: 0, vy: 0, altura: 999, estrellado: true, d: {}, enSuelo: false }; this.modelo.raiz.visible = !!suj.a; this.estelas.forEach((e) => { e.o.visible = false; }); const L = this.cielo.luz, k = (suj.alto || 15) * 0.75; if (this.sombraK !== k) { this.sombraK = k; Object.assign(L.shadow.camera, { left: -k, right: k, top: k, bottom: -k }); L.shadow.camera.updateProjectionMatrix(); } this.vS ||= new THREE.Vector3(); this.vS.set(suj.x, suj.y, 0); this.cielo.seguir(this.vS, Math.min(400, Math.max(0, suj.y - suelo(suj.x)))); L.position.copy(this.vS).addScaledVector(U.uSol.value, k * 1.6 + 25);
    const bajo = c.position.y < 32000; this.terreno.lago.visible = bajo; this.nubes.malla.visible = c.position.y < 26000; this.part.actualizar(dt, c, amb, viento, suelo); this.cosas.actualizar(dt, t, a, c, viento); if (bajo) { this.lluvia.actualizar(dt, this.cielo.tiempo.cae, c, 26, 0, 0, viento, amb); this.terreno.actualizar(c, c.position.y); this.terreno.colorAgua(amb); this.terreno.pasto.actualizar(c.position.x, Math.max(0, c.position.y - suelo(c.position.x)), 40); this.nubes.actualizar(c, dt, amb, viento * 1.4); this.aero.actualizar(t, viento, a); this.vida.actualizar(dt, t, a, viento, amb); } for (const q of this.extra) q.actualizar(dt, c, amb, viento);
    this.r.info.reset(); this.r.render(this.s, c);
  }
  finLibre() { if (this.sombraK) { this.sombraK = 0; const L = this.cielo.luz.shadow.camera; Object.assign(L, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5 }); L.updateProjectionMatrix(); } this.terreno.foco = null; this.modelo.raiz.visible = true; U.uGiro.value = 0; this.nubes.malla.visible = true; this.terreno.lago.visible = true; this.estelas.forEach((e) => { e.o.visible = true; }); this.camara.tamano(this.w, this.h); }
  estelasAla(a, dt) {
    const alto = Math.max(0, Math.min(1, (a.y - 8200) / 700)) * (a.y < 15000 && a.d.tipoMotor !== 'ninguno' && a.d.tipoMotor !== 'cohete' ? 1 : 0), g = Math.max(0, Math.min(1, (Math.abs(a.nzAero || 0) - 3.6) / 2.5)) * (a.y < 5000 ? 1 : 0.2) * (this.modelo.p.cohete ? 0 : 1), v = new THREE.Vector3();
    this.estelas.forEach((e, i) => { const l = i ? -1 : 1; if (alto > 0) v.set(-2.5, 0.2, l * 0.5); else { const w = this.modelo.p.punta || [-0.4, 0.05, 5.6]; v.set(w[0], w[1], l * w[2]); } v.applyQuaternion(this.modelo.raiz.quaternion); e.actualizar(dt, a.x + v.x, a.y + v.y, v.z, a.estrellado ? 0 : Math.max(alto * 0.75, g * 0.55), alto > 0 ? 0.55 : 0.05, alto > 0 ? 9 : 0.9); });
  }
  proyectar(x, y, z = 0) { const v = this.vP ||= new THREE.Vector3(); v.set(x, y, z).project(this.camara.c); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z > 1]; }
  ubicar(a) { this.nave.ubicar(a); }
  // Rotura: el modelo se parte en pedazos que vuelan con su propia física
  romper(a, nave = this.nave) {
    const m = nave.m; nave.ubicar(a); m.raiz.updateMatrixWorld(true); const lista = [];
    m.raiz.traverse((o) => { if (o.isMesh && o.visible && o.material !== m.M.vidrio && !o.userData.disco && !(o.material.isMeshBasicMaterial)) lista.push(o); });
    for (const o of lista) { const c = new THREE.Mesh(o.geometry, o.material); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); o.geometry.computeBoundingSphere(); const grande = o.geometry.boundingSphere.radius > 2; const v = 0.35 + Math.random() * 0.5;
      this.s.add(c); this.restos.push({ o: c, vx: a.vx * v + (Math.random() - .5) * 14, vy: Math.abs(a.vy) * 0.3 + Math.random() * (grande ? 4 : 14), vz: (Math.random() - .5) * (grande ? 3 : 16), w: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(grande ? 1.6 : 12), quieto: false, grande }); }
  }
  moverRestos(dt) {
    for (const r of this.restos) { if (r.quieto) continue; r.vy -= 9.8 * dt; const p = r.o.position; p.x += r.vx * dt; p.y += r.vy * dt; p.z += r.vz * dt; const w = r.w.length(); if (w > 0.01) { this.q1.setFromAxisAngle(r.w.clone().divideScalar(w), w * dt); r.o.quaternion.premultiply(this.q1); }
      const h = suelo(p.x) + (r.grande ? 0.5 : 0.15); if (p.y < h) { p.y = h; r.vy = Math.abs(r.vy) * 0.28; r.vx *= 0.72; r.vz *= 0.7; r.w.multiplyScalar(0.6); if (Math.hypot(r.vx, r.vy, r.vz) < 0.8) r.quieto = true; } }
  }
  limpiar() { for (const n of [...this.otros]) this.quitar(n); for (const q of this.extra) q.quitar(); this.extra.clear(); this.cosas.limpiar(); this.restos.forEach((r) => this.s.remove(r.o)); this.restos = []; this.part.limpiar(); this.estelas.forEach((e) => e.limpiar()); this.modelo.raiz.visible = true; }
}

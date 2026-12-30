import { atmosfera, RHO0 } from './atmosfera.js';

let g = 9.80665; const G0 = 9.80665, PI = Math.PI;
const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tabla = (T, x) => {
  if (x <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (x < T[i][0]) return mezcla(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
  return T[T.length - 1][1];
};

export const PASO = 1 / 240;
// Fichas: lo que no se escribe toma el valor del caza a hélice
const COMUN = { tipoMotor: 'helice', motores: 1, flapsMax: 50, machCritico: 0.70, machTuck: 0.74, qMando: 3500, rolido: 1, gLimite: 7.3, rpmMax: 3000, rpmRalenti: 720 };
export const angReposo = (d) => Math.atan(((d.tren.cola.y - d.tren.cola.radio) - (d.tren.principal.y - d.tren.principal.radio)) / (d.tren.principal.x - d.tren.cola.x));

export class Avion {
  /**
   * datos: ficha del avión. entorno: { suelo(x) → altura, superficie(x) → {friccion, rodadura, rugosidad}, viento }
   */
  constructor(datos, entorno) {
    this.d = { ...COMUN, ...datos }; this.d.triciclo = datos.tren.cola.x > datos.tren.principal.x; this.carga = 0; this.cargaX = 0; this.dano = { ala: 0, motor: 0, mandos: 0, fuga: 0 };
    this.e = entorno;
    this.asistido = true;
    // Mandos (los mueve el jugador o el piloto automático)
    this.mando = { acelerador: 0, emergencia: false, cabeceo: 0, freno: 0, flaps: 0, tren: 1, compensador: 0 };
    this.reiniciar({});
  }

  reiniciar({ carga = this.carga, cargaX = this.cargaX, x = 0, y = null, v = 0, gama = 0, combustible = 1, tren = 1, flaps = 0, acelerador = 0, sentido = 1 }) {
    const d = this.d;
    this.t = 0; this.carga = carga; this.cargaX = cargaX; this.dano = { ala: 0, motor: 0, mandos: 0, fuga: 0 }; this.hielo = 0; this.hieloCarb = 0; this.sinSoltar = false; this.motorTrabado = false; this.apagado = false; this.enAgua = false; this.gFiltrada = 1; this.desmayado = 0; this._flameo = 0; this._cocido = 0; this._sep = 0; if (d.trenFijo) tren = 1;
    this.combustible = d.capacidadCombustible * combustible;
    this.theta = gama; this.omega = 0;
    this.phi = 0; this.phiObjetivo = 0; this.p = 0;
    if (sentido < 0) { this.theta = PI - gama; this.phi = this.phiObjetivo = PI; }
    this.tren = tren; this.flaps = flaps; // tren 0..1, flaps en grados
    this.elevador = 0; this.aleron = 0;
    this.potencia = acelerador; this.rpm = d.rpmRalenti; this.vi = 0;
    this.anguloHelice = 0; this.temperatura = 95;
    this.rueda = {
      principal: { w: 0, c: 0, N: 0, desliza: 0, toca: false, ang: 0 },
      cola: { w: 0, c: 0, N: 0, desliza: 0, toca: false, ang: 0 },
    };
    this.roto = { ala: false, tren: false, flaps: false, helice: false, motor: false };
    this.estrellado = false; this.causa = null;
    this.enSuelo = false; this.tiempoEnAire = 0; this.nz = 1; this.alfa = 0; this.sangre = 1; this.vision = 1;
    this.eventos = [];
    this.adrede = false; this._inv = 0; this._sobra = 0; Object.assign(this.mando, { punta: null, acelerador, emergencia: false, cabeceo: 0, freno: 0, tren, compensador: 0,
      flaps: Math.max(0, d.flaps.indexOf(flaps)) });
    this.x = x;
    if (y === null) { // apoyado sobre las tres ruedas
      const P = d.tren.principal, C = d.tren.cola;
      this.theta = angReposo(d);
      if (sentido < 0) this.theta = PI - this.theta;
      const c = Math.cos(this.theta) * Math.sign(sentido), s = Math.sin(this.theta);
      this.y = this.e.suelo(x) - (P.x * s + (P.y - P.radio) * c) - Math.min(0.13, P.carrera * 0.46); if (d.flota && this.e.superficie(x).agua) { this.theta = 0.02; this.y = this.e.suelo(x) + d.flota.calado; this.enSuelo = this.enAgua = true; }
      this.vx = this.vy = 0;
      this.mando.freno = 1;
      this.mando.compensador = 0.03; // posición de despegue
    } else {
      this.y = y;
      this.vx = v * Math.cos(gama) * sentido; this.vy = v * Math.sin(gama);
      this.rueda.principal.w = 0;
    }
    this.gamaRetenida = null;
    this.actualizarAire();
    if (y !== null) this.equilibrar(v, gama);
  }

  // Ángulo de ataque y elevador para volar recto a esa velocidad.
  equilibrar(v, gama) {
    const L = this.masa * g * Math.cos(gama);
    let a = 0.03;
    for (let i = 0; i < 30; i++) {
      const cl = this.coefAla(a, this.mach).cl;
      a += (L / (this.q * this.d.superficie) - cl) * 0.15;
      a = lim(a, -0.1, 0.24);
    }
    const s = this.sentido;
    this.theta = s > 0 ? gama + a : PI - gama - a;
    this.actualizarAire();
    this.gamaRetenida = null; this._soltado = 0;
    this.rpm = mezcla(0.5, 1, this.mando.acelerador) * this.d.rpmMax;
    if (this.d.tipoMotor === 'helice') { this.kW = this.potenciaDisponible() * Math.max(0.012, Math.pow(this.potencia, 1.15)); this.calcularEmpuje(this.kW, this.ua); } else this.kW = this.vi = 0;
    const A = this.aerodinamica(0, {});
    this.elevador = this.mando.compensador = lim(-A.M / A.dM, -0.14, 0.2);
  }

  get masa() { return this.d.masaVacia + this.combustible + this.carga + this.hielo * this.d.superficie * 9; }
  get sentido() { return Math.cos(this.phi) >= 0 ? 1 : -1; }
  get invertido() { return Math.cos(this.theta) * Math.cos(this.phi) < 0; }
  get ias() { return Math.sqrt((2 * this.q) / RHO0) * Math.sign(this.ua || 1); }
  get altura() { return this.y - this.e.suelo(this.x); } // del centro de gravedad al suelo
  get alturaRuedas() {
    const P = this.d.tren.principal, c = Math.cos(this.theta) * this.sentido, s = Math.sin(this.theta);
    return this.y + P.x * s + (P.y - P.radio) * c - this.e.suelo(this.x);
  }
  get gama() { return Math.atan2(this.vy, Math.abs(this.vx)); }
  // Cabeceo respecto del horizonte, como lo ve el piloto
  get cabeceo() { return Math.asin(lim(Math.sin(this.theta), -1, 1)); }

  actualizarAire() {
    this.aire = atmosfera(this.y, this.aire);
    this.w = this.e.viento ? this.e.viento.en(this.x, this.altura, this.w || [0, 0]) : [0, 0];
    const ax = this.vx - this.w[0], ay = this.vy - this.w[1];
    const ct = Math.cos(this.theta), st = Math.sin(this.theta);
    this.ua = ax * ct + ay * st;          // hacia adelante
    this.wa = -ax * st + ay * ct;         // hacia "arriba" en el plano de vuelo
    this.va = Math.hypot(ax, ay);
    this.q = 0.5 * this.aire.rho * this.va * this.va;
    this.mach = this.va / this.aire.a;
    this.alfa = this.va > 1.5 ? Math.atan2(-this.wa * Math.cos(this.phi), this.ua) : 0;
    this.beta = this.va > 1.5 ? Math.atan2(-this.wa * Math.sin(this.phi), Math.abs(this.ua)) : 0;
  }

  clMaxActual(mach = this.mach) {
    const d = this.d, f = this.flaps / d.flapsMax;
    // 20° ya da buena parte de la sustentación con poca resistencia
    const cf = f < 0.4 ? f * 1.45 : mezcla(0.58, 1, (f - 0.4) / 0.6);
    const m = mach < 0.22 ? 1 : mach < 0.55 ? mezcla(1, 0.72, (mach - 0.22) / 0.33) : mezcla(0.72, 0.42, lim((mach - 0.55) / 0.27, 0, 1));
    return mezcla(d.clMaxLimpio, d.clMaxFlaps, cf) * m * (1 - 0.32 * this.hielo) * (1 - 0.25 * this.dano.ala);
  }

  // Ala completa ±180°: zona lineal, pérdida progresiva y placa plana.
  coefAla(alfa, mach, factorSuelo = 1) {
    const d = this.d, AR = (d.envergadura * d.envergadura) / d.superficie;
    const m2 = Math.min(mach, 0.75) ** 2;
    const pend = (2 * PI * AR) / (2 + Math.sqrt(4 + AR * AR * (1 - m2)));
    const f = this.flaps / d.flapsMax, cf = f < 0.4 ? f * 1.45 : mezcla(0.58, 1, (f - 0.4) / 0.6);
    const dcl = d.deltaClFlaps * cf * (this.roto.flaps ? 0.4 : 1);
    const a = alfa + d.incidencia - d.anguloSustentacionNula;
    const lineal = pend * a + dcl;
    const max = this.clMaxActual(mach), min = d.clMinimo * (mach > 0.55 ? 0.75 : 1);
    // Se redondea cerca del máximo y se desprende después del ángulo crítico.
    const redondeo = 0.10;
    let cl = lineal;
    if (lineal > max - redondeo * 2) { const e = lineal - (max - redondeo * 2); cl = max - redondeo * 2 + redondeo * 2 * (1 - Math.exp(-e / (redondeo * 2))); }
    else if (lineal < min + redondeo) { const e = min + redondeo - lineal; cl = min + redondeo - redondeo * (1 - Math.exp(-e / redondeo)); }
    const aCrit = (max - dcl) / pend + 0.045, aCritNeg = (min - dcl) / pend - 0.04;
    const sep = Math.max(1 / (1 + Math.exp(-(a - aCrit - 0.05) / 0.016)), 1 / (1 + Math.exp((a - aCritNeg + 0.05) / 0.016)));
    const placa = 1.02 * Math.sin(2 * alfa);
    const clf = mezcla(cl, placa * (1 + 0.15 * f), sep);
    // Resistencia
    const inducida = (cl * cl) / (PI * d.oswald * AR) * factorSuelo;
    const mcr = d.machCritico - 0.08 * Math.max(0, Math.abs(cl) - 0.2);
    const onda = mach > mcr ? Math.min(d.ondaMax ?? 0.14, 4.2 * (mach - mcr) ** 2) * (mach > 1.15 ? 1.15 / mach : 1) : 0;
    const cdSep = 0.02 + 1.85 * Math.sin(alfa) ** 2;
    const cerca = suave(0.6, 1.0, a / Math.max(0.05, aCrit)) * 0.02;
    const cd = mezcla(inducida + cerca, cdSep, sep) + onda;
    this._sep = sep; this._aCrit = aCrit; this._pend = pend; this._dcl = dcl;
    return { cl: clf, cd };
  }

  // Empuje de la hélice por teoría del disco actuador, con pérdidas de perfil y de punta de pala.
  calcularEmpuje(kW, V) {
    const d = this.d, rho = this.aire.rho, A = PI * d.radioHelice ** 2;
    const punta = (this.rpm * d.reduccion * 2 * PI / 60) * d.radioHelice;
    const mPunta = Math.hypot(punta, V) / this.aire.a;
    const J = lim(V / (d.vHelice || 75), 0, 1);
    let eta = mezcla(d.rendimientoEstatico, d.rendimientoMax, 1 - (1 - J) ** 1.6);
    eta *= 1 - 0.55 * Math.max(0, mPunta - 0.92);
    const P = Math.max(0, kW) / d.motores * 1000 * eta, v = Math.max(0, V);
    let vi = Math.max(this.vi, 1); const n = d.motores;
    if (this.vi < 2) vi = Math.max(1, Math.cbrt(P / (2 * rho * A)) / (1 + V / 40)); // arrancar de cero sin pasarse
    for (let i = 0; i < (this.vi < 2 ? 9 : 4); i++) { // resuelve P = 2ρA·vi·(V+vi)²
      const s = v + vi, F = 2 * rho * A * vi * s * s - P, dF = 2 * rho * A * (s * s + 2 * vi * s);
      vi = Math.max(0.01, vi - F / dF);
    }
    this.vi = P > 0 ? vi : 0;
    return 2 * rho * A * this.vi * (v + this.vi) * n;
  }

  potenciaDisponible() {
    return tabla(this.d.potenciaMilitar, Math.max(0, this.y)) * (this.d.motores - (this.motorMuerto || 0)) * (1 - 0.75 * this.dano.motor) * (1 - 0.7 * this.hieloCarb);
  }

  actualizarMotor(dt) {
    const d = this.d, m = this.mando; if (d.tipoMotor !== 'helice') return this.motorReaccion(dt);
    const vivo = this.combustible > 0 && !this.roto.motor && !this.roto.helice && !this.apagado;
    const orden = vivo ? m.acelerador * (m.emergencia && m.acelerador > 0.98 ? d.factorEmergencia : 1) : 0;
    this.potencia += (orden - this.potencia) * Math.min(1, dt * (orden > this.potencia ? 2.6 : 3.5));
    const objetivoRpm = vivo
      ? Math.min(d.rpmMax, mezcla(d.rpmRalenti, d.rpmMax * 0.75, Math.min(1, this.potencia * 2.6)) + (Math.max(0, this.potencia - 0.38) * 0.4167 + Math.min(0.2, Math.max(0, this.ua) * 0.00233) * (1 - Math.min(1, this.potencia * 1.5))) * d.rpmMax)
      : (this.roto.helice || this.va < 30 ? 0 : d.rpmMax * 0.3);
    this.rpm += (objetivoRpm - this.rpm) * Math.min(1, dt * 2.2);
    // Potencia al eje: a bajo régimen casi todo se va en rozamiento interno.
    this.kW = vivo ? this.potenciaDisponible() * Math.max(0.012, Math.pow(this.potencia, 1.15)) : 0;
    let empuje = this.calcularEmpuje(this.kW, this.ua) + this.kW * d.empujeEscape;
    const molinete = d.motores * d.arrastreMolinete * PI * d.radioHelice ** 2 * 0.5 * this.aire.rho * this.ua * Math.abs(this.ua) * (1 - lim(this.potencia * 4, 0, 1));
    empuje -= molinete;
    if (vivo) {
      const ce = mezcla(d.consumoEspecifico[0], d.consumoEspecifico[1], suave(0.55, 1, this.potencia));
      this.flujo = (ce * this.kW + 0.012 * this.potenciaDisponible()) / 3600; // kg/s
      this.combustible = Math.max(0, this.combustible - this.flujo * dt * (this.factorConsumo ?? 1));
      if (this.combustible === 0) this.eventos.push({ tipo: 'sinCombustible' });
    } else this.flujo = 0;
    const tEq = 78 + 28 * this.potencia + (this.potencia > 1.02 ? 26 : 0) - Math.min(14, this.va * 0.08);
    this.temperatura += (tEq - this.temperatura) * dt / 55;
    this.empuje = empuje;
    this.anguloHelice += (this.rpm * d.reduccion * 2 * PI / 60) * dt;
    return empuje;
  }

  // Reactores (tardan en acelerar) y motor cohete (empuja igual sin aire)
  motorReaccion(dt) {
    const d = this.d, m = this.mando, hay = this.combustible > 0 && !this.roto.motor && !this.apagado; let T = 0;
    if (d.tipoMotor === 'reactor') {
      const orden = hay ? Math.max(0.04, m.acelerador) : 0; this.potencia += lim(orden - this.potencia, -0.45 * dt, (0.10 + 0.32 * this.potencia) * dt); const M = Math.min(1.1, this.mach);
      T = tabla(d.empuje, Math.max(0, this.y)) * (d.motores - (this.motorMuerto || 0)) * Math.pow(Math.max(0, this.potencia), 1.5) * (1 - 0.28 * M + 0.22 * M * M) * (1 - 0.75 * this.dano.motor); this.flujo = hay ? (T + 0.04 * d.empuje[0][1]) * d.consumoReactor : 0; this.rpm = mezcla(0, d.rpmMax, 0.25 + 0.75 * this.potencia) * (hay ? 1 : 0.2);
    } else if (d.tipoMotor === 'cohete') {
      const orden = this.motorTrabado ? 1 : hay && m.acelerador > 0.05 ? Math.max(0.3, m.acelerador) : 0; this.potencia += (orden - this.potencia) * Math.min(1, dt * 5); if (!hay) this.potencia = 0; T = d.empuje[0][1] * (this.camaras ?? 1) * this.potencia * (1 + 0.16 * (1 - this.aire.p / 101325)); this.flujo = T / (d.impulso * G0); this.rpm = this.potencia * d.rpmMax;
    } else { this.potencia = 0; this.flujo = 0; this.rpm = 0; }
    if (this.flujo && hay) { this.combustible = Math.max(0, this.combustible - this.flujo * dt * (this.factorConsumo ?? 1)); if (this.combustible === 0) this.eventos.push({ tipo: 'sinCombustible' }); }
    this.kW = T / 100; this.vi = 0; this.temperatura += (70 + 40 * this.potencia - this.temperatura) * dt / 40; return this.empuje = T;
  }

  // Fuerzas y momento aerodinámicos con el elevador en `elev` (positivo = nariz arriba).
  // Devuelve en ejes del cuerpo: Fx, Fy (hacia la cabina) y M (cabeceo positivo).
  aerodinamica(elev, sal) {
    const d = this.d, rho = this.aire.rho, S = d.superficie;
    const cphi = Math.cos(this.phi), sphi = Math.sin(this.phi);
    const omB = this.omega * cphi; // cabeceo visto por el piloto
    const h = Math.max(0.2, this.altura - 0.4);
    const hb = (16 * h) / d.envergadura, efecto = this.va > 5 ? mezcla(1, (hb * hb) / (1 + hb * hb), Math.abs(cphi)) : 1;
    this.efectoSuelo = 1 - efecto;
    // Estela de la hélice: sopla la raíz del ala y toda la cola.
    const vEstela = Math.max(0, this.ua) + 1.7 * this.vi * (d.soplido ?? 1);
    const qE = 0.5 * rho * vEstela * vEstela, qAla = this.q + 0.10 * Math.max(0, qE - this.q);
    const { cl, cd } = this.coefAla(this.alfa, this.mach, efecto);
    const roto = (this.roto.ala ? 0.35 : 1) * (1 - 0.22 * this.dano.ala);
    const L = qAla * S * cl * roto * (1 + 0.04 * this.efectoSuelo);
    const f = this.flaps / d.flapsMax;
    const cdp = (d.cd0 + (this.cdExtra || 0) + 0.018 * this.hielo + 0.03 * this.dano.ala) * (1 + 25 * Math.sin(this.alfa) ** 2 * 0.1) + d.cdTren * this.tren + d.cdFlaps * Math.pow(f, 1.6) + (this.roto.ala ? 0.12 : 0);
    const cbeta = 0.9 * Math.sin(this.beta) ** 2;
    const D = this.q * S * (cd + cdp + cbeta);
    const ca = Math.cos(this.alfa), sa = Math.sin(this.alfa);
    let Fx = L * sa - D * ca, Fy = L * ca + D * sa;
    // Cola: ve el aire desviado por el ala, más lo que agrega la rotación.
    const V = Math.max(4, Math.abs(this.ua));
    const estela = 0.105 * cl * mezcla(0.45, 1, efecto) * roto;
    const qCola = 0.93 * mezcla(this.q, Math.max(this.q, qE), 0.55);
    const clT = (e) => {
      const at = this.alfa - estela + d.incidenciaCola - e * d.efectividadElevador + Math.atan2(-omB * d.brazoCola, V);
      return 1.05 * Math.tanh((d.pendienteCola * at) / 1.05);
    };
    const atraso = Math.abs(this.alfa) > 0.9 ? 0.4 : 1;
    const Lt = qCola * d.superficieCola * clT(elev) * atraso;
    const Lt0 = qCola * d.superficieCola * clT(0) * atraso;
    const cg = d.cgNominal - (d.brazoCombustible * this.combustible + this.carga * this.cargaX) / this.masa / d.cuerda - (d.cgTren ?? 0.0125);
    this.cg = cg;
    // El hundimiento de nariz por Mach alto (tuck) aparece arriba de 0,74.
    const tuck = -0.10 * suave(d.machTuck, d.machTuck + 0.08, this.mach);
    const cm = d.cm0 + d.cmFlaps * f + d.cmAlfaFuselaje * Math.sin(this.alfa) * Math.cos(this.alfa) + tuck
      + cl * (cg - d.centroAero) - 0.62 * this._sep * Math.sin(this.alfa);
    const amort = -2.2 * (omB * d.cuerda) / (2 * V);
    const Mb = qAla * S * d.cuerda * (cm + amort);
    const M0 = Mb + Lt0 * d.brazoCola;
    const M = Mb + Lt * d.brazoCola;
    Fy += Lt * ca; Fx += Lt * sa * 0.5;
    // Lateral durante el tonel: deriva y fuselaje
    const Yv = this.q * d.superficieDeriva * 2.6 * Math.sin(this.beta);
    const Yf = this.q * S * 0.35 * Math.sin(this.beta);
    sal.Fx = Fx; sal.Fy = Fy; sal.Y = Yv + Yf;
    sal.M = M; sal.M0 = M0;
    sal.N = Yv * d.brazoDeriva - this.q * S * 0.6 * (this.omega * sphi * 5) / V;
    sal.cl = cl; sal.cd = cd + cdp; sal.L = L; sal.D = D;
    if (this.dano.mandos) { const k = 1 - 0.65 * this.dano.mandos; sal.M = sal.M0 + (sal.M - sal.M0) * k; }
    // Efectividad del elevador (momento por radián), para el piloto asistido
    sal.dM = -qCola * d.superficieCola * d.pendienteCola * d.efectividadElevador * d.brazoCola;
    return sal;
  }

  paso(dt = PASO) {
    if (this.estrellado) return;
    const d = this.d, m = this.mando;
    this.t += dt; g = this.y > 15000 ? G0 * (6371000 / (6371000 + this.y)) ** 2 : G0;
    if (this.dano.fuga) this.combustible = Math.max(0, this.combustible - this.dano.fuga * dt * d.capacidadCombustible * 0.006);
    if (this.e.hielo) this.engelar(dt);
    if (this.e.viento) this.e.viento.avanzar(dt);
    this.actualizarAire();

    // Servos: flaps, tren
    const flapsMeta = d.flaps[m.flaps]; if (d.trenFijo) m.tren = 1;
    if (!this.roto.flaps) this.flaps += lim(flapsMeta - this.flaps, -d.flapsMax / d.tiempoFlaps * dt, d.flapsMax / d.tiempoFlaps * dt);
    if (!this.roto.tren) this.tren += lim(m.tren - this.tren, -dt / d.tiempoTren, dt / d.tiempoTren);

    // Tonel
    const cphi0 = Math.cos(this.phi);
    let dphi = this.phiObjetivo - this.phi;
    const pMax = d.rolido * (this.va < 134 ? 0.14 * this.va / d.envergadura : 0.14 * 134 / d.envergadura * (134 / this.va));
    const pMeta = lim(dphi * 3.2, -pMax, pMax) * (this._sep > 0.5 ? 0.35 : 1);
    this.p += (pMeta - this.p) * Math.min(1, dt * 6);
    // En pérdida un ala se cae antes que la otra.
    if (this._sep > 0.45 && !this.enSuelo && this.altura > 4) {
      this._ala = this._ala || (Math.sin(this.t * 977) > 0 ? 1 : -1);
      this.p += this._ala * (this.asistido ? 0.5 : 2.4) * this._sep * dt * Math.max(0, 1 - Math.abs(dphi) / 1.2);
    } else this._ala = 0;
    this.phi += this.p * dt;
    this.aleron += (lim((pMeta) / Math.max(0.3, pMax), -1, 1) - this.aleron) * Math.min(1, dt * 10);

    const empuje = this.actualizarMotor(dt);
    const A = this._A || (this._A = {});
    this.aerodinamica(this.elevador, A);
    this.gobernarElevador(dt, A, empuje);
    this.aerodinamica(this.elevador, A);

    const masa = this.masa, cphi = Math.cos(this.phi), sphi = Math.sin(this.phi);
    const ct = Math.cos(this.theta), st = Math.sin(this.theta);
    const Fup = A.Fy * cphi + A.Y * sphi;
    const Fad = A.Fx + empuje;
    let fx = Fad * ct - Fup * st, fy = Fad * st + Fup * ct - masa * g;
    let M = A.M * cphi + A.N * sphi;
    if (Math.abs(sphi) > 0.3) M -= this.omega * d.inercia * 0.8 * sphi * sphi;
    if (d.rcs && this.q < 600) M += d.inercia * (1 - this.q / 600) * (m.cabeceo * 0.35 * cphi - this.omega) * 2.2;
    this.nzAero = A.Fy / (masa * g);

    // Agua: los flotadores sostienen y frenan
    const agua = d.flota ? this.flotar(ct, st, cphi) : null; if (agua) { fx += agua.fx; fy += agua.fy; M += agua.M; }
    if (this.fuerzaExtra) { fx += this.fuerzaExtra[0]; fy += this.fuerzaExtra[1]; }
    // Suelo
    const sup = this.e.superficie(this.x);
    let contacto = !!agua, nSuelo = agua ? agua.fy : 0; this.enAgua = !!agua;
    if (!this.roto.tren) {
      for (const clave of ['principal', 'cola']) {
        const F = this.fuerzaRueda(clave, dt, sup, ct, st, cphi);
        if (!F) continue;
        contacto = true;
        fx += F.fx; fy += F.fy; M += F.M; nSuelo += F.fy;
      }
    } else { this.rueda.principal.toca = this.rueda.cola.toca = false; }
    const arrastre = this.contactosDuros(dt, ct, st, cphi);
    if (arrastre) { fx += arrastre.fx; fy += arrastre.fy; M += arrastre.M; nSuelo += arrastre.fy; contacto = true; }

    this.nz = this.nzAero + (nSuelo * (ct * cphi)) / (masa * g);
    this.vx += (fx / masa) * dt; this.vy += (fy / masa) * dt;
    this.omega += (M / d.inercia) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.theta += this.omega * dt;
    if (this.theta > PI * 2 || this.theta < -PI * 2) { const k = Math.trunc(this.theta / (2 * PI)); this.theta -= k * 2 * PI; }
    this.ax = fx / masa; this.ay = fy / masa;

    // Aire / tierra
    if (contacto) {
      if (!this.enSuelo && this.tiempoEnAire > 1.2) this.eventos.push({ tipo: 'toque', vs: this._vsPrev ?? this.vy, v: Math.abs(this.vx), cabeceo: this.cabeceo, x: this.x });
      this.enSuelo = true; this.tiempoEnAire = 0;
    } else {
      this.tiempoEnAire += dt;
      if (this.enSuelo && this.tiempoEnAire > 0.35) { this.enSuelo = false; this.eventos.push({ tipo: 'despegue', v: this.ias, x: this.x }); }
      this._vsPrev = this.vy - this.pendienteSuelo() * this.vx;
    }
    this.limites(dt);
    this.fisiologia(dt);
    if (!isFinite(this.x + this.y + this.theta)) throw new Error('física inestable');
  }

  pendienteSuelo() { return (this.e.suelo(this.x + 2) - this.e.suelo(this.x - 2)) / 4; }

  fuerzaRueda(clave, dt, sup, ct, st, cphi) {
    const r = this.d.tren[clave], w = this.rueda[clave];
    w.ang += w.w * dt;
    w.toca = false; w.N = 0; w.desliza = 0;
    const sEx = clave === 'cola' ? suave(0.5, 0.9, this.tren) : suave(0.75, 1, this.tren);
    if (sEx < 0.5 || Math.abs(cphi) < 0.3) { w.c += (0 - w.c) * Math.min(1, dt * 8); w.w *= 1 - 0.5 * dt; return null; }
    if (this.e.superficie(this.x + r.x * ct).agua) return null;
    const s = Math.sign(cphi);
    // Centro de la rueda con el amortiguador extendido
    const rx = r.x * ct - r.y * s * st, ry = r.x * st + r.y * s * ct;
    const px = this.x + rx, suelo = this.e.suelo(px) + (sup.rugosidad ? sup.rugosidad * Math.sin(px * 1.9) * Math.sin(px * 0.73 + 1) : 0);
    const upY = Math.max(0.35, s * ct);
    const pen = (suelo - (this.y + ry - r.radio)) / upY;
    if (pen <= 0) { w.c += (0 - w.c) * Math.min(1, dt * 12); w.w *= 1 - 0.15 * dt; return null; }
    const vpx = this.vx - this.omega * ry, vpy = this.vy + this.omega * rx;
    const pend = this.pendienteSuelo();
    const cPunto = -(vpy - pend * vpx) / upY; // velocidad de compresión
    const comp = Math.min(pen, r.carrera);
    let N = r.k * comp * (0.85 + 0.6 * (comp / r.carrera) ** 2);
    N += cPunto > 0 ? r.cComp * cPunto * (0.4 + 0.6 * comp / r.carrera) : r.cExt * cPunto * Math.min(1, comp / 0.05);
    if (pen > r.carrera) N += (pen - r.carrera) * r.k * 9 + Math.max(0, cPunto) * r.cComp * 0.6; // tope
    N = Math.max(0, N);
    w.c = comp; w.N = N; w.toca = N > 0;
    // Rozamiento del neumático con deslizamiento
    const nx = -pend / Math.hypot(1, pend), ny = 1 / Math.hypot(1, pend), tx = ny, ty = -nx;
    const vt = vpx * tx + vpy * ty;
    const mu = r.friccion * sup.friccion, ref = 0.12 + 0.045 * Math.abs(vt);
    if (this.d.esquies) { const m = sup.tipo === 'nieve' ? 0.055 : sup.tipo === 'asfalto' ? 0.32 : 0.2; w.w = 0; w.desliza = 0; const F = -m * (1 + 1.6 * this.mando.freno) * N * Math.tanh(vt / 0.25); const fx = N * nx + F * tx, fy = N * ny + F * ty, ryc = ry - r.radio; if (clave === 'principal' && N > this.masa * g * (this.asistido ? 8.5 : 6)) this.romperTren(); return { fx, fy, M: rx * fy - ryc * fx }; }
    const slip = w.w * r.radio - vt; // positivo: la rueda gira de más
    const Ff = mu * N * Math.tanh(slip / ref);
    const K = mu * N / ref * (1 - Math.tanh(slip / ref) ** 2) * r.radio * r.radio;
    const frenoMax = clave === 'principal' ? this.d.parFreno * this.frenoEfectivo() : 0;
    const rod = sup.rodadura * N * r.radio;
    let par = -Ff * r.radio;
    const resist = frenoMax + rod;
    let wn = w.w + (dt * par) / r.inerciaRueda / (1 + (dt * K) / r.inerciaRueda);
    const dw = (dt * resist) / r.inerciaRueda / (1 + (dt * K) / r.inerciaRueda);
    wn = Math.abs(wn) <= dw ? 0 : wn - Math.sign(wn) * dw;
    w.w = wn;
    w.desliza = slip;
    const fx = N * nx + Ff * tx, fy = N * ny + Ff * ty;
    const ryc = ry - r.radio + pen * 0.6;
    if (clave === 'principal' && N > this.masa * g * (this.asistido ? 7.5 : 5.4)) this.romperTren();
    return { fx, fy, M: rx * fy - ryc * fx };
  }

  frenoEfectivo() {
    let f = this.mando.freno;
    // Ayuda: afloja el freno si la cola se levanta, para no clavar la nariz.
    if (this.asistido && !this.d.triciclo && Math.abs(this.vx) > 0.15) f *= lim((this.cabeceo - angReposo(this.d) + 0.19) / 0.09, 0.1, 1) * 1.2;
    return f;
  }

  contactosDuros(dt, ct, st, cphi) {
    let fx = 0, fy = 0, M = 0, hay = false;
    const s = cphi, d = this.d;
    const lista = d.puntos;
    const probar = (bx, by, nombre) => {
      const rx = bx * ct - by * s * st, ry = bx * st + by * s * ct;
      const suelo = this.e.suelo(this.x + rx), pen = suelo - (this.y + ry);
      if (pen <= 0) return;
      const vpx = this.vx - this.omega * ry, vpy = this.vy + this.omega * rx;
      const pend = this.pendienteSuelo();
      const choque = -(vpy - pend * vpx);
      if (nombre === 'helice') {
        if (!this.roto.helice) { this.roto.helice = true; this.eventos.push({ tipo: 'helice', x: this.x + rx }); }
        return;
      }
      const agua = this.e.superficie(this.x + rx).agua; if (agua && d.flota && cphi > 0 && choque < 5 && nombre !== 'cabina') return;
      const tope = nombre === 'panza' || nombre === 'radiador' || nombre === 'cola' ? (agua ? 2 : this.asistido ? 5 : 3.6) : 2;
      if (choque > tope || (agua && Math.abs(vpx) > 25)) { this.estrellar(agua ? 'agua' : nombre, choque); return; }
      if (nombre === 'cabina' || (nombre === 'nariz' && Math.abs(vpx) > 30)) { this.estrellar('capotaje', choque); return; }
      hay = true;
      const N = Math.max(0, pen * 420000 + choque * 30000);
      const F = -Math.sign(vpx) * Math.min(1, Math.abs(vpx) * 2) * 0.42 * N;
      fx += F - pend * N; fy += N; M += rx * N - ry * F;
      if (Math.abs(vpx) > 4) this.eventos.push({ tipo: 'raspar', x: this.x + rx, y: suelo, v: Math.abs(vpx) });
    };
    for (const p of lista) { probar(p[0], p[1], p[2]); if (this.estrellado) return null; }
    if (d.tipoMotor === 'helice' && Math.abs(this.rpm) > 60 && !this.roto.helice) probar(this.d.helice.x, this.d.helice.y - this.d.radioHelice, 'helice');
    // Puntas de ala: solo importan rolando cerca del piso
    const ala = Math.abs(Math.sin(this.phi)) * this.d.envergadura / 2;
    if (this.y - this.e.suelo(this.x) < ala * 0.97) { this.estrellar('ala', Math.abs(this.vy)); return null; }
    return hay ? { fx, fy, M } : null;
  }

  romperTren() {
    if (this.roto.tren) return;
    this.roto.tren = true; this.tren = 0;
    this.eventos.push({ tipo: 'trenRoto', x: this.x });
  }

  estrellar(causa, v) {
    if (this.estrellado) return;
    this.estrellado = true; this.causa = causa;
    this.eventos.push({ tipo: 'choque', causa, v, x: this.x, y: this.y, vx: this.vx, vy: this.vy });
  }

  limites(dt) { if (this.inmune) return;
    const d = this.d, ias = this.ias;
    if (!this.roto.ala && !this.enSuelo) {
      if (!this.asistido && (this.nzAero > d.gUltimo * (1 - 0.45 * this.dano.ala) || this.nzAero < d.gUltimoNeg)) this.romperAla('g');
      const exceso = ias / d.vne;
      if (exceso > (this.asistido ? 1.2 : 1.06)) { this._flameo = (this._flameo || 0) + dt * (exceso - 1) * 10; if (this._flameo > 1.6) this.romperAla('velocidad'); }
      else this._flameo = 0;
    }
    if (!this.roto.flaps && this.flaps > 2) {
      const tope = mezcla(d.vFlaps[0], d.vFlaps[1], suave(0.1, 0.9, this.flaps / d.flapsMax));
      if (ias > tope * 1.15) {
        if (this.asistido) { if (this.mando.flaps > 0) { this.mando.flaps--; this.eventos.push({ tipo: 'flapsSolos' }); } }
        else if (ias > tope * 1.28) { this.roto.flaps = true; this.eventos.push({ tipo: 'flapsRotos' }); }
      }
    }
    if (!d.trenFijo && this.tren > 0.3 && ias > d.vTren * 1.55 && !this.roto.tren) {
      if (this.asistido) { if (this.mando.tren) { this.mando.tren = 0; this.eventos.push({ tipo: 'trenSolo' }); } }
      else this.romperTren();
    }
    if (this.temperatura > 121 && !this.roto.motor && !this.asistido) {
      this._cocido = (this._cocido || 0) + dt;
      if (this._cocido > 45) { this.roto.motor = true; this.eventos.push({ tipo: 'motorRoto' }); }
    }
  }

  romperAla(porque) { if (this.inmune) return;
    if (this.roto.ala) return;
    this.roto.ala = true; this.phiObjetivo += PI * 6 * (Math.random() < 0.5 ? 1 : -1);
    this.eventos.push({ tipo: 'alaRota', porque });
  }

  // Sangre en la cabeza del piloto: baja con G sostenidas y se recupera despacio.
  fisiologia(dt) {
    const G = this.nz;
    this.gFiltrada = (this.gFiltrada ?? 1) + (G - (this.gFiltrada ?? 1)) * Math.min(1, dt * 2.5);
    const gf = this.gFiltrada;
    let deriv = 0;
    if (gf > 4.3) deriv = -(gf - 4.3) * 0.105 * (this.asistido ? 0.45 : 1);
    else if (gf < -1.8) deriv = (gf + 1.8) * 0.16 * (this.asistido ? 0.4 : 1);
    else deriv = 0.22;
    this.sangre = lim(this.sangre + deriv * dt, 0, 1);
    this.vision = suave(0.12, 0.75, this.sangre);
    this.rojo = gf < -1.8 ? 1 - this.vision : 0;
    if (this.sangre <= 0.02 && !this.desmayado) { this.desmayado = 3.2; this.eventos.push({ tipo: 'desmayo' }); }
    if (this.desmayado) { this.desmayado = Math.max(0, this.desmayado - dt); }
  }

  gobernarElevador(dt, A, empuje) {
    const d = this.d, m = this.mando;
    const palanca = this.desmayado ? 0 : m.cabeceo;
    const curva = palanca * (0.45 + 0.55 * Math.abs(palanca));
    let meta;
    if (m.punta) meta = this.pilotoPunta(dt, A, empuje, this.desmayado ? { x: 0, y: 0 } : m.punta);
    else if (this.asistido) meta = this.pilotoAsistido(dt, A, empuje, curva);
    else {
      // El esfuerzo en la palanca crece con la velocidad: el recorrido útil se achica.
      const fuerza = Math.min(1, d.qMando / Math.max(1, this.q));
      // El piloto va compensando de a poco lo que sostiene con la mano.
      if (!this.enSuelo) m.compensador = lim(m.compensador + palanca * fuerza * 0.05 * dt, -0.14, 0.2);
      meta = curva * (curva > 0 ? d.elevadorArriba : d.elevadorAbajo) * fuerza + m.compensador;
    }
    meta = lim(meta, -d.elevadorAbajo, d.elevadorArriba);
    const vel = 3.2 * dt;
    this.elevador += lim(meta - this.elevador, -vel, vel);
  }

  // Palanca de 360 grados: se apunta hacia donde se quiere ir y el piloto tira, empuja o rola para llevar la trayectoria ahí.
  // No hay trampa: usa el mismo elevador y los mismos límites de sustentación, carga y velocidad que el resto.
  pilotoPunta(dt, A, empuje, punta) {
    punta = this.salvar(punta); const d = this.d, s = Math.cos(this.phi), mag = Math.min(1, Math.hypot(punta.x, punta.y)), V = Math.max(20, this.va), peso = this.masa * g;
    if (this.enSuelo && !this.roto.tren) {
      const y = mag < 0.15 ? 0 : punta.y;
      return this.pilotoAsistido(dt, A, empuje, y);
    }
    const tray = Math.atan2(this.vy, this.vx), caza = d.gLimite >= 4.5, giros = Math.abs(this.phiObjetivo - this.phi) > 0.35;
    const sg = Math.cos(this.phiObjetivo) >= 0 ? 1 : -1, der = Math.cos(tray) * sg; // der < 0: panza arriba
    this._inv = der < 0 ? this._inv + dt : 0;
    if (mag < 0.15) {
      // Suelta: sigue derecho. Si quedó panza arriba sin querer, se endereza solo
      if (!giros && this._inv > 0.9 && !this.adrede && Math.abs(der) > 0.45 && this._sep < 0.3) this.rolar();
      this._sobra = 0; return this.pilotoAsistido(dt, A, empuje, 0);
    }
    let meta = Math.atan2(punta.y, punta.x), e = Math.atan2(Math.sin(meta - tray), Math.cos(meta - tray));
    if (!caza) { // los pesados no hacen rulos: suben o bajan lo que aguantan
      const lado = Math.sign(this.vx) || 1, tope = this._sep > 0.2 ? 0.3 : 0.75, ang = lim(Math.atan2(punta.y, Math.max(0.12, punta.x * lado)), -tope, tope); meta = lado > 0 ? ang : PI - ang; e = Math.atan2(Math.sin(meta - tray), Math.cos(meta - tray));
    }
    let p = e * sg; const radio = V * V / (g * Math.max(1.5, d.gLimite * 0.6)), alto = this.altura;
    if (p < 0 && Math.abs(e) > 2.45) p += 2 * PI;                                                  // atrás: por arriba
    else if (caza && p < -0.62 && !giros && this._sep < 0.4) { if (der < 0 || alto > radio * (1 - Math.cos(e)) * 1.25 + 40 + V * 1.6) this.rolar(); else if (Math.abs(e) > 1.3) p += 2 * PI; }
    if (caza && der < 0 && !giros && !this.adrede && this._inv > 0.35 && Math.abs(p) < 0.24 && Math.abs(Math.cos(meta)) > 0.5) this.rolar();
    if (Math.abs(s) < 0.35) return this.elevador * (1 - 2 * dt);
    const fuerza = mezcla(0.22, 1, suave(0.15, 0.92, mag)), f = lim(Math.abs(p) / 0.30, 0, 1) * fuerza;
    const base = Math.cos(tray) * Math.sign(s), aSus = 1 / peso * this.q * d.superficie, nSus = 0.985 * this.clMaxActual() * aSus;
    const nTope = Math.min(this.asistido ? d.gLimite * 0.92 : d.gUltimo * 1.02, nSus), nNeg = Math.max(d.gLimiteNeg * 0.62, d.clMinimo * 0.8 * aSus);
    const n = p > 0 ? base + f * Math.max(0.15, nTope - base) : base + f * (nNeg - base);
    const giro = this.giroTrayectoria(A, empuje, s), nObj = lim(n, nNeg, Math.max(nTope, 0.2));
    const alfaMax = this._aCrit - d.incidencia + d.anguloSustentacionNula - 0.012;
    // Sin ayudas, tirar a fondo un rato mete el ala en pérdida de verdad
    const pasado = !this.asistido && mag > 0.93 && p > 0.3 && this._alLimite; this._sobra = lim(this._sobra + dt * (pasado ? 0.055 : -0.25), 0, 0.10);
    const cl = (nObj * peso - empuje * Math.sin(this.alfa)) / Math.max(200, this.q * d.superficie), aLib = (cl - this._dcl) / this._pend - d.incidencia + d.anguloSustentacionNula, aObj = lim(aLib, -0.14, alfaMax) + this._sobra;
    this._alLimite = aLib >= alfaMax - 0.01; this.gamaRetenida = tray; this._soltado = 0;
    const q = giro + lim((aObj - this.alfa) * 4.4, -1.3, 1.3), Mnec = d.inercia * 7.5 * (q - this.omega * s);
    return (Mnec - A.M0) / Math.max(d.inercia * 0.217, A.dM * (1 - 0.65 * this.dano.mandos));
  }
  // Red del vuelo asistido: si viene rápido hacia el suelo, levanta con lo justo. Despacio, o con las ruedas afuera, deja aterrizar
  salvar(punta) {
    const d = this.d, V = this.va; this.salvando = false; if (!this.asistido || this.enSuelo) return punta;
    const tray = Math.atan2(this.vy, this.vx), s = Math.cos(this.phiObjetivo) >= 0 ? 1 : -1, lado = Math.abs(Math.sin(tray)) > 0.55 ? s : Math.sign(this.vx) || 1, p0 = this.y - this.altura; let pend = 0; for (const q of [0.5, 1, 1.6, 2.4, 3.4]) pend = Math.max(pend, Math.atan2(this.e.suelo(this.x + lado * V * q) - p0 - Math.max(0, this.alturaRuedas - 9), V * q));
    const alto = pend > 0; const falta = lado > 0 ? pend - tray : tray - PI + pend, lento = V < d.velocidades.aproximacion * (this.tren > 0.5 ? 1.75 : 1.4), dl = Math.atan2(Math.sin(falta), Math.cos(falta)) + Math.max(0, -this.omega * s) * 0.45; if (dl <= (lento ? 0.35 : 0.01)) return punta;
    const aSus = this.q * d.superficie / (this.masa * g), n = Math.cos(tray) * s < 0 && Math.abs(Math.sin(tray)) < 0.55 ? Math.abs(d.gLimiteNeg) * 0.6 : Math.min(d.gLimite * 0.72, 0.9 * this.clMaxActual() * aSus) - 1, R = V * V / (g * Math.max(0.35, n));
    const tarda = (d.gLimite < 4.6 ? 0.95 : 0.45) + (Math.abs(this.phiObjetivo - this.phi) > 0.35 ? 0.9 : 0), pasa = V > d.vne * 0.93 && this.vy < -V * 0.1; if (!pasa && (!alto || dl < 0.02) && this.alturaRuedas > R * (1 - Math.cos(dl)) + V * tarda * Math.sin(Math.min(dl, 1.57)) + 5) return punta; this.salvando = true; const a = pend + 0.12; return { x: lado * Math.cos(a), y: Math.sin(a) };
  }
  giroTrayectoria(A, empuje, s) { const ct = Math.cos(this.theta), st = Math.sin(this.theta), Fup = A.Fy * s, Fad = A.Fx + empuje, V = Math.max(20, this.va); return ((Fad * st + Fup * ct - this.masa * g) * this.vx - (Fad * ct - Fup * st) * this.vy) / (this.masa * V * V) * s; }
  rolar() { if (Math.abs(this.phiObjetivo - this.phi) > 0.5) return false; this.phiObjetivo += PI * (Math.cos(this.theta) > 0 ? 1 : -1); return true; }

  // Vuelo asistido: la palanca pide carga; suelta, mantiene la trayectoria.
  pilotoAsistido(dt, A, empuje, palanca) {
    const d = this.d, s = Math.cos(this.phi), V = Math.max(20, this.va);
    const peso = this.masa * g;
    if (Math.abs(s) < 0.35) return this.elevador * (1 - 2 * dt); // en pleno tonel, palanca al centro
    const omB = this.omega * s;
    const alfaMax = this._aCrit - d.incidencia + d.anguloSustentacionNula - 0.012;
    let qMeta;
    // Velocidad de giro de la trayectoria vista por el piloto
    const ct = Math.cos(this.theta), st = Math.sin(this.theta);
    const Fup = A.Fy * s, Fad = A.Fx + empuje;
    const giro = ((Fad * st + Fup * ct - peso) * this.vx - (Fad * ct - Fup * st) * this.vy) / (this.masa * V * V) * s;
    const trayectoria = Math.atan2(this.vy, this.vx);
    if (this.enSuelo && !this.roto.tren) {
      this.gamaRetenida = null;
      const reposo = this.enAgua ? 0.03 : angReposo(d), vr = d.velocidades.rotacion;
      let actitud;
      if (this.mando.acelerador > 0.45) {
        const listo = this.ias > d.velocidades.rotacion;
        actitud = this.ias < vr * 0.61 || d.triciclo ? reposo : 0.055;
        if (listo && palanca > 0.1) actitud = 0.075 + palanca * 0.17;
        if (palanca < 0) actitud += palanca * 0.05;
      } else actitud = this.ias > vr * (0.83 - 0.12 * this.flaps / Math.max(1, d.flapsMax)) ? Math.min(this.cabeceo, reposo) - 0.004 + Math.max(0, palanca) * 0.05 : reposo + 0.05;
      qMeta = lim((actitud - this.cabeceo) * 2.2, -0.14, 0.14);
    } else {
      if (Math.abs(palanca) > 0.02 || this.gamaRetenida === null) {
        const nDisp = Math.min(d.gLimite * 0.863, (0.96 * this.clMaxActual() * this.q * d.superficie) / peso);
        const base = Math.cos(trayectoria) * Math.sign(s); // carga para mantener la trayectoria
        const n = palanca > 0 ? base + palanca * Math.max(0.35, nDisp - base) : base + palanca * (base + 2.2);
        qMeta = ((n - base) * g) / V;
        // La trayectoria retenida es la que quedaría al soltar
        this.gamaRetenida = trayectoria;
        this._soltado = 0;
      } else {
        this._soltado += dt;
        if (this._soltado < 0.45) this.gamaRetenida = trayectoria;
        let e = this.gamaRetenida - trayectoria;
        e = Math.atan2(Math.sin(e), Math.cos(e)) * s;
        qMeta = lim(e * 1.3, -0.16, 0.16);
      }
      // Enderezamiento: cerca del piso, con tren abajo, amortigua la bajada.
      const h = this.alturaRuedas, upright = ct * s > 0.5;
      if (upright && this.tren > 0.9 && h < 14 && this.vy < 0 && palanca > -0.25) {
        const vsMeta = -0.55 - 0.16 * Math.max(0, h);
        const falta = vsMeta - this.vy;
        if (falta > 0) { qMeta += lim(falta * 0.085, 0, 0.2); this.gamaRetenida = trayectoria; }
      }
    }
    // Control de velocidad angular: qMeta es respecto de la trayectoria → se corrige con el ángulo de ataque
    let q = qMeta;
    if (!this.enSuelo) {
      // carga → ángulo de ataque buscado
      const nObj = (qMeta * V) / g + Math.cos(trayectoria) * Math.sign(s);
      const clObj = (nObj * peso - empuje * Math.sin(this.alfa)) / Math.max(200, this.q * d.superficie);
      let aObj = (clObj - this._dcl) / this._pend - d.incidencia + d.anguloSustentacionNula;
      aObj = lim(aObj, -0.12, alfaMax);
      if (aObj === alfaMax && this.gamaRetenida !== null && Math.abs(palanca) <= 0.02) this.gamaRetenida = Math.atan2(Math.sin(trayectoria), Math.cos(trayectoria));
      q = giro + lim((aObj - this.alfa) * 3.6, -0.9, 0.9);
      this._alLimite = aObj === alfaMax;
    }
    const k = 6.5;
    const Mnec = d.inercia * k * (q - omB);
    // Inversión del modelo: elevador que produce ese momento
    return (Mnec - A.M0) / Math.max(d.inercia * 0.217, A.dM * (1 - 0.65 * this.dano.mandos));
  }

  flotar(ct, st, cphi) {
    const F = this.d.flota; if (cphi < 0.3) return null; const masa = this.masa; let fx = 0, fy = 0, M = 0, hay = false;
    for (const [bx, by, parte] of F.puntos) {
      const rx = bx * ct - by * st, ry = bx * st + by * ct, X = this.x + rx; if (!this.e.superficie(X).agua) continue; const pen = this.e.suelo(X) + (this.e.ola ? this.e.ola(X) : 0) - (this.y + ry); if (pen <= 0) continue; hay = true;
      const vpx = this.vx - this.omega * ry, vpy = this.vy + this.omega * rx, v = Math.abs(vpx); if (-vpy > (this.asistido ? 5.5 : 4) && -this.vy > (this.asistido ? 3.2 : 2.4)) { this.estrellar('agua', -vpy); return null; }
      const N = Math.max(0, masa * G0 * parte * (pen / F.calado0) * (1 + Math.min(1.5, v * v / 500)) - vpy * masa * parte * 2.6), cr = F.joroba, k = 0.035 + 0.13 * Math.exp(-(((v - cr) / (cr * 0.55)) ** 2)) + (this.mando.freno ? 0.02 : 0), D = -Math.sign(vpx) * Math.min(1, v) * N * k - vpx * masa * 0.012 * parte;
      fx += D; fy += N; M += rx * N - ry * D * 0.35;
    } return hay ? { fx, fy, M: M - this.omega * this.d.inercia * 1.2 } : null;
  }
  // Hielo: se junta en las alas dentro de la nube y en el carburador con aire húmedo. El aire caliente lo derrite
  engelar(dt) {
    const h = this.e.hielo(this.x, this.y), cal = this.mando.calefactor; this.hielo = lim(this.hielo + dt * (h > 0 ? h * 0.011 : -0.02), 0, 1);
    if (this.d.tipoMotor === 'helice') this.hieloCarb = lim(this.hieloCarb + dt * (cal ? -0.12 : h > 0 ? h * 0.024 : -0.01), 0, 1);
  }

  medioTonel() {
    if (Math.abs(this.phiObjetivo - this.phi) > 0.5 || this.enSuelo) return false;
    this.phiObjetivo += PI * (Math.cos(this.theta) > 0 ? 1 : -1);
    this.gamaRetenida = null;
    return true;
  }
}

// Fichas de vuelo de toda la flota. Unidades SI, mismo formato que p51d.js. Los números reales de referencia están en REALES
// y pruebas/flota.test.mjs comprueba que cada avión los cumpla volando.
import { P51D } from './p51d.js';
const G = Math.PI / 180, MPH = 0.44704, KMH = 1 / 3.6;
// Tren armado a partir del peso: [x, y, radio] de la rueda principal y de la de cola (o de nariz)
const tren = (m, p, c, carrera = 0.28) => { const k = m * 61 * 0.28 / carrera, nariz = c[0] > p[0]; return { principal: { x: p[0], y: p[1], radio: p[2], carrera, k, cComp: k * 0.108, cExt: k * 0.24, inerciaRueda: m * 0.0107 * p[2] ** 2, friccion: 0.82 }, cola: { x: c[0], y: c[1], radio: c[2], carrera: carrera * 0.55, k: k * (nariz ? 0.62 : 0.38), cComp: k * 0.034, cExt: k * 0.05, inerciaRueda: m * 0.0025 * c[2] ** 2, friccion: 0.6 } }; };
const comun = { cgNominal: 0.28, centroAero: 0.25, brazoCombustible: 0, incidencia: 1 * G, anguloSustentacionNula: -2 * G, clMinimo: -1, oswald: 0.8, cm0: -0.03, cmFlaps: -0.06, cmAlfaFuselaje: 0.22, pendienteCola: 3.9, efectividadElevador: 0.52, incidenciaCola: 0.4 * G, elevadorArriba: 30 * G, elevadorAbajo: 20 * G, reduccion: 0.5, consumoEspecifico: [0.285, 0.36], empujeEscape: 0.3, rendimientoEstatico: 0.58, rendimientoMax: 0.84, arrastreMolinete: 0.05, tiempoFlaps: 8, tiempoTren: 10, gLimite: 6, gUltimo: 9, gLimiteNeg: -3, gUltimoNeg: -5, cdTren: 0.02, cdFlaps: 0.07, deltaClFlaps: 0.6 };
const hacer = (o) => ({ ...comun, ...o });

const PA11 = hacer({
  id: 'pa11', nombre: 'Piper PA-11', masaVacia: 420, capacidadCombustible: 49, inercia: 790, superficie: 16.58, envergadura: 10.74, cuerda: 1.6, clMaxLimpio: 1.7, clMaxFlaps: 1.7, cd0: 0.0405, oswald: 0.78, cdTren: 0, cdFlaps: 0, deltaClFlaps: 0,
  superficieCola: 2.45, brazoCola: -4.2, superficieDeriva: 1.0, brazoDeriva: -4.3, potenciaMilitar: [[0, 67], [1500, 57], [3000, 48], [4900, 37], [7000, 26]], factorEmergencia: 1, rpmRalenti: 650, rpmMax: 2475, reduccion: 1, empujeEscape: 0, radioHelice: 0.93, rendimientoEstatico: 0.56, rendimientoMax: 0.78,
  tren: tren(545, [0.42, -1.16, 0.22], [-4.55, -0.36, 0.09], 0.2), trenFijo: true, parFreno: 210, puntos: [[1.75, 0, 'nariz'], [0.9, -0.55, 'panza'], [-4.75, -0.1, 'cola'], [-4.6, 1.15, 'deriva'], [0, 0.95, 'cabina']], helice: { x: 1.72, y: 0.05 },
  vne: 122 * MPH, vTren: 99, vFlaps: [99, 99], gLimite: 3.8, gUltimo: 5.7, gLimiteNeg: -1.9, gUltimoNeg: -3, flaps: [0, 0, 0], qMando: 1200, rolido: 1.1, velocidades: { perdida: 17.9, rotacion: 18, aproximacion: 26, umbral: 22, mejorSubida: 25 }, vHelice: 26,
});
const DC3 = hacer({
  id: 'dc3', nombre: 'Douglas DC-3', motores: 2, masaVacia: 7850, capacidadCombustible: 2180, inercia: 125000, superficie: 91.7, envergadura: 29, cuerda: 3.5, clMaxLimpio: 1.72, clMaxFlaps: 2.2, cd0: 0.0285, oswald: 0.82, cdTren: 0.017, cdFlaps: 0.06,
  superficieCola: 16.6, brazoCola: -10.8, superficieDeriva: 7.5, brazoDeriva: -11, potenciaMilitar: [[0, 895], [2300, 895], [3500, 760], [5000, 610], [7000, 440], [9000, 300]], factorEmergencia: 1.0, rpmRalenti: 600, rpmMax: 2700, reduccion: 0.5625, radioHelice: 1.75, rendimientoMax: 0.83, cgTren: 0.0,
  tren: tren(11400, [1.0, -3.05, 0.57], [-10.6, -0.75, 0.28], 0.34), parFreno: 23000, puntos: [[6.3, -0.2, 'nariz'], [3.5, -1.35, 'panza'], [-2, -1.35, 'panza'], [-12.4, 0.5, 'cola'], [-12, 3.4, 'deriva'], [4.6, 1.5, 'cabina']], helice: { x: 3.9, y: -0.1 },
  vne: 114, vTren: 75, vFlaps: [70, 50], gLimite: 3.2, gUltimo: 4.8, gLimiteNeg: -1.5, gUltimoNeg: -2.5, flaps: [0, 20, 45], flapsMax: 45, qMando: 1900, rolido: 0.62, tiempoTren: 9, velocidades: { perdida: 34, rotacion: 38, aproximacion: 44, umbral: 38, mejorSubida: 53 }, vHelice: 60,
});
const CATALINA = hacer({
  id: 'catalina', nombre: 'Consolidated Catalina', motores: 2, masaVacia: 10100, capacidadCombustible: 3000, inercia: 210000, superficie: 130, envergadura: 31.7, cuerda: 4.2, clMaxLimpio: 1.86, clMaxFlaps: 1.86, cd0: 0.0318, oswald: 0.78, cdTren: 0.008, cdFlaps: 0, deltaClFlaps: 0,
  superficieCola: 21, brazoCola: -10.4, superficieDeriva: 11, brazoDeriva: -10.5, potenciaMilitar: [[0, 895], [2130, 860], [3500, 700], [4800, 570], [7000, 400]], factorEmergencia: 1, rpmRalenti: 600, rpmMax: 2700, reduccion: 0.5625, radioHelice: 1.83, rendimientoMax: 0.82, cgTren: 0,
  tren: tren(14500, [-0.75, -2.95, 0.6], [6.1, -2.75, 0.38], 0.3), parFreno: 26000, puntos: [[8.6, 0, 'nariz'], [-11, 0.6, 'cola'], [-9, 4, 'deriva'], [2, 3.6, 'cabina'], [4, -1.95, 'panza'], [-3, -1.95, 'panza']], helice: { x: 2.6, y: 2.2 },
  flota: { calado: 1.25, calado0: 0.75, joroba: 16, puntos: [[4.6, -1.9, 0.4], [0.2, -2.0, 0.4], [-5.2, -1.55, 0.2]] },
  vne: 98, vTren: 60, vFlaps: [99, 99], gLimite: 3, gUltimo: 4.5, gLimiteNeg: -1.5, gUltimoNeg: -2.5, flaps: [0, 0, 0], qMando: 1500, rolido: 0.5, tiempoTren: 9, velocidades: { perdida: 30.5, rotacion: 33, aproximacion: 42, umbral: 36, mejorSubida: 44 }, vHelice: 45,
});
const SPIT = hacer({
  id: 'spitfire', nombre: 'Supermarine Spitfire IX', masaVacia: 2990, capacidadCombustible: 280, inercia: 7600, superficie: 22.48, envergadura: 11.23, cuerda: 2.0, clMaxLimpio: 1.18, clMaxFlaps: 1.6, cd0: 0.0242, oswald: 0.84, cdTren: 0.024, cdFlaps: 0.09,
  superficieCola: 3.1, brazoCola: -4.9, superficieDeriva: 1.7, brazoDeriva: -5, potenciaMilitar: [[0, 1210], [1500, 1270], [3300, 1200], [4600, 1150], [6400, 1130], [7600, 1010], [9500, 780], [12000, 530], [14000, 370]], factorEmergencia: 1.1, reduccion: 0.477, empujeEscape: 0.5, radioHelice: 1.64, rendimientoEstatico: 0.6, rendimientoMax: 0.86,
  tren: tren(3300, [0.62, -1.52, 0.31], [-5.4, -0.5, 0.15], 0.24), parFreno: 2700, puntos: [[2.9, 0, 'nariz'], [1.6, -0.6, 'panza'], [-6.1, 0.1, 'cola'], [-6, 1.6, 'deriva'], [-0.7, 1.05, 'cabina']], helice: { x: 2.7, y: 0.05 },
  vne: 201, vTren: 72, vFlaps: [90, 72], gLimite: 7.5, gUltimo: 11, flaps: [0, 34, 85], flapsMax: 85, tiempoFlaps: 2, qMando: 3600, rolido: 1.05, machCritico: 0.74, machTuck: 0.8, velocidades: { perdida: 41, rotacion: 42, aproximacion: 47, umbral: 42, mejorSubida: 76 },
});
const BF109 = hacer({
  id: 'bf109', nombre: 'Messerschmitt Bf 109 G-6', masaVacia: 2760, capacidadCombustible: 296, inercia: 6500, superficie: 16.05, envergadura: 9.92, cuerda: 1.75, clMaxLimpio: 1.38, clMaxFlaps: 1.74, cd0: 0.0292, oswald: 0.8, cdTren: 0.03, cdFlaps: 0.09,
  superficieCola: 2.6, brazoCola: -4.9, superficieDeriva: 1.4, brazoDeriva: -5, potenciaMilitar: [[0, 1085], [2000, 1040], [5700, 995], [7500, 800], [9500, 600], [12000, 380]], factorEmergencia: 1.05, rpmMax: 2800, reduccion: 0.594, empujeEscape: 0.5, radioHelice: 1.5, rendimientoMax: 0.85,
  tren: tren(3100, [0.55, -1.6, 0.33], [-5.2, -0.5, 0.17], 0.24), parFreno: 2700, puntos: [[2.7, 0, 'nariz'], [1.3, -0.65, 'panza'], [-6.2, 0.1, 'cola'], [-6, 1.5, 'deriva'], [-0.6, 0.95, 'cabina']], helice: { x: 2.6, y: 0 },
  vne: 208, vTren: 97, vFlaps: [90, 69], gLimite: 7, gUltimo: 10.5, flaps: [0, 16, 40], flapsMax: 40, qMando: 3000, rolido: 0.95, machCritico: 0.72, velocidades: { perdida: 46, rotacion: 46, aproximacion: 53, umbral: 48, mejorSubida: 72 },
});
const FW190 = hacer({
  id: 'fw190', nombre: 'Focke-Wulf Fw 190 A-8', masaVacia: 3560, capacidadCombustible: 460, inercia: 9800, superficie: 18.3, envergadura: 10.5, cuerda: 1.85, clMaxLimpio: 1.22, clMaxFlaps: 1.53, cd0: 0.0258, oswald: 0.78, cdTren: 0.028, cdFlaps: 0.1,
  superficieCola: 2.9, brazoCola: -4.9, superficieDeriva: 1.7, brazoDeriva: -5, potenciaMilitar: [[0, 1250], [1000, 1220], [2000, 1130], [5700, 1040], [7500, 800], [9500, 580], [11500, 380]], factorEmergencia: 1.12, rpmMax: 2700, reduccion: 0.54, empujeEscape: 0.4, radioHelice: 1.65, rendimientoMax: 0.85,
  tren: tren(4200, [0.7, -1.85, 0.35], [-5.0, -0.55, 0.18], 0.28), parFreno: 4400, puntos: [[2.6, 0, 'nariz'], [1.3, -0.75, 'panza'], [-6.1, 0.1, 'cola'], [-5.9, 1.7, 'deriva'], [-0.7, 1, 'cabina']], helice: { x: 2.5, y: 0 },
  vne: 210, vTren: 70, vFlaps: [83, 73], gLimite: 7.5, gUltimo: 11, flaps: [0, 13, 60], flapsMax: 60, qMando: 4200, rolido: 1.5, machCritico: 0.75, velocidades: { perdida: 50, rotacion: 50, aproximacion: 57, umbral: 51, mejorSubida: 76 },
});
const METEOR = hacer({
  id: 'meteor', nombre: 'Gloster Meteor F.4', tipoMotor: 'reactor', motores: 2, masaVacia: 5190, capacidadCombustible: 1180, inercia: 26000, superficie: 32.5, envergadura: 11.33, cuerda: 3.0, clMaxLimpio: 1.2, clMaxFlaps: 1.48, cd0: 0.0168, oswald: 0.78, cdTren: 0.022, cdFlaps: 0.07, empuje: [[0, 15600], [3000, 12600], [6000, 9800], [9000, 7200], [12000, 4900], [15000, 3100], [20000, 1400]], consumoReactor: 3.0e-5,
  superficieCola: 6.2, brazoCola: -6.0, superficieDeriva: 4, brazoDeriva: -6, factorEmergencia: 1, rpmRalenti: 3500, rpmMax: 14600, radioHelice: 0.4, soplido: 0, cgTren: 0, cmAlfaFuselaje: 0.18,
  tren: tren(6300, [-0.55, -1.62, 0.36], [3.55, -1.6, 0.26], 0.3), parFreno: 9000, puntos: [[5.6, -0.1, 'nariz'], [1, -0.72, 'panza'], [-2.5, -0.6, 'panza'], [-6.7, 0.3, 'cola'], [-6.4, 2.5, 'deriva'], [1.8, 1.05, 'cabina']], helice: { x: 1.4, y: -0.1 },
  vne: 268, vTren: 90, vFlaps: [110, 82], gLimite: 7, gUltimo: 10.5, flaps: [0, 20, 60], flapsMax: 60, qMando: 6000, rolido: 1.0, machCritico: 0.75, machTuck: 0.82, tiempoTren: 7, velocidades: { perdida: 48, rotacion: 53, aproximacion: 62, umbral: 55, mejorSubida: 130 },
});
const PULQUI = hacer({
  id: 'pulqui', nombre: 'FMA I.Ae. 33 Pulqui II', tipoMotor: 'reactor', masaVacia: 3830, capacidadCombustible: 1500, inercia: 24000, superficie: 25.1, envergadura: 10.6, cuerda: 2.5, clMaxLimpio: 1.22, clMaxFlaps: 1.5, cd0: 0.0136, oswald: 0.74, cdTren: 0.026, cdFlaps: 0.07, empuje: [[0, 19900], [3000, 16000], [6000, 12400], [9000, 9200], [12000, 6300], [15000, 4000], [20000, 1800]], consumoReactor: 3.0e-5,
  superficieCola: 3.9, brazoCola: -5.6, superficieDeriva: 3.4, brazoDeriva: -5, factorEmergencia: 1, rpmRalenti: 3000, rpmMax: 12300, radioHelice: 0.4, soplido: 0, cgTren: 0, cmAlfaFuselaje: 0.16,
  tren: tren(5300, [-0.6, -1.6, 0.33], [3.6, -1.6, 0.24], 0.28), parFreno: 7600, puntos: [[5.2, 0, 'nariz'], [1, -0.85, 'panza'], [-3, -0.7, 'panza'], [-5.6, 0, 'cola'], [-6, 2.3, 'deriva'], [2.2, 1.1, 'cabina']], helice: { x: 1.4, y: 0 },
  vne: 292, vTren: 105, vFlaps: [120, 92], gLimite: 7.5, gUltimo: 11, flaps: [0, 20, 50], qMando: 7500, rolido: 1.1, machCritico: 0.845, machTuck: 0.95, tiempoTren: 6, velocidades: { perdida: 53, rotacion: 58, aproximacion: 68, umbral: 60, mejorSubida: 150 },
});
const LINCOLN = hacer({
  id: 'lincoln', nombre: 'Avro Lincoln', motores: 4, masaVacia: 20300, capacidadCombustible: 7000, inercia: 620000, superficie: 132, envergadura: 36.6, cuerda: 3.9, clMaxLimpio: 1.6, clMaxFlaps: 2.17, cd0: 0.0338, oswald: 0.83, cdTren: 0.02, cdFlaps: 0.075,
  superficieCola: 24, brazoCola: -13, superficieDeriva: 11, brazoDeriva: -13, potenciaMilitar: [[0, 1130], [2500, 1230], [5600, 1190], [7000, 960], [9000, 700], [11000, 480]], factorEmergencia: 1.08, reduccion: 0.42, empujeEscape: 0.45, radioHelice: 1.98, rendimientoMax: 0.85, cgTren: 0,
  tren: tren(29000, [1.15, -3.75, 0.84], [-14.2, -1.05, 0.42], 0.4), parFreno: 84000, puntos: [[8, 0, 'nariz'], [4, -1.5, 'panza'], [-4, -1.4, 'panza'], [-15.5, 0.3, 'cola'], [-14, 2.4, 'deriva'], [5, 1.7, 'cabina']], helice: { x: 4.3, y: -0.2 },
  vne: 134, vTren: 90, vFlaps: [90, 78], gLimite: 2.7, gUltimo: 4, gLimiteNeg: -1, gUltimoNeg: -2, flaps: [0, 20, 60], flapsMax: 60, qMando: 2400, rolido: 0.5, tiempoTren: 12, cargaMax: 6350, velocidades: { perdida: 46, rotacion: 48, aproximacion: 57, umbral: 50, mejorSubida: 72 },
});
const CLEN = hacer({
  id: 'planeador', nombre: 'I.Ae. 34 Clen Antú', tipoMotor: 'ninguno', masaVacia: 370, capacidadCombustible: 1, inercia: 300, superficie: 19, envergadura: 18, cuerda: 1.15, clMaxLimpio: 1.98, clMaxFlaps: 1.98, cd0: 0.0136, oswald: 0.9, cdTren: 0, cdFlaps: 0.035, deltaClFlaps: 0,
  superficieCola: 2.4, brazoCola: -1.9, incidenciaCola: -1 * G, superficieDeriva: 0.8, brazoDeriva: -1.6, cmAlfaFuselaje: 0, rpmMax: 1, rpmRalenti: 0, radioHelice: 0.3, factorEmergencia: 1, soplido: 0, cgTren: 0, cgNominal: 0.24,
  tren: tren(370, [0.05, -0.62, 0.19], [-1.5, -0.5, 0.07], 0.14), trenFijo: true, parFreno: 160, puntos: [[1.6, 0, 'nariz'], [0.8, -0.42, 'panza'], [-2.1, 0, 'cola'], [0.4, 0.62, 'cabina']], helice: { x: 1, y: 0 },
  vne: 230 * KMH, vTren: 99, vFlaps: [99, 99], gLimite: 5, gUltimo: 7.5, flaps: [0, 20, 50], qMando: 1000, rolido: 0.7, tiempoFlaps: 1.5, velocidades: { perdida: 14.6, rotacion: 16, aproximacion: 22, umbral: 19, mejorSubida: 20 },
});
// El Tero es de ficción: medidas entre las del Bell X-1 y el Douglas Skyrocket, combustible y empuje pensados para pasar los 100 km soltado desde un Lincoln
const TERO = hacer({
  id: 'tero', nombre: 'Tero II', tipoMotor: 'cohete', masaVacia: 2450, capacidadCombustible: 4600, inercia: 21000, superficie: 14.2, envergadura: 7.8, cuerda: 1.95, clMaxLimpio: 1.15, clMaxFlaps: 1.5, cd0: 0.0168, oswald: 0.74, cdTren: 0.03, cdFlaps: 0.09, ondaMax: 0.042, empuje: [[0, 118000]], impulso: 262, rcs: true,
  superficieCola: 3.1, brazoCola: -4.7, superficieDeriva: 2.4, brazoDeriva: -4.6, factorEmergencia: 1, rpmRalenti: 0, rpmMax: 1000, radioHelice: 0.4, soplido: 0, cgTren: 0, cmAlfaFuselaje: 0.14, tiempoTren: 4,
  tren: tren(3000, [-0.5, -1.35, 0.3], [3.4, -1.32, 0.2], 0.26), parFreno: 4200, puntos: [[5.2, 0, 'nariz'], [1, -0.72, 'panza'], [-3, -0.7, 'panza'], [-5, 0, 'cola'], [-4.9, 2.1, 'deriva'], [2.6, 0.85, 'cabina']], helice: { x: 1, y: 0 },
  vne: 330, vTren: 120, vFlaps: [140, 115], gLimite: 8, gUltimo: 12, flaps: [0, 20, 50], qMando: 9000, rolido: 0.9, machCritico: 0.86, machTuck: 1.4, velocidades: { perdida: 56, rotacion: 62, aproximacion: 78, umbral: 64, mejorSubida: 150 },
});
// Variantes del Piper: flotadores (más peso y más freno en el aire) y esquíes
const flotador = { ...PA11, id: 'pa11f', nombre: 'Piper PA-11 con flotadores', masaVacia: 500, cd0: 0.0465, flota: { calado: 1.12, calado0: 0.36, joroba: 9.5, puntos: [[1.9, -1.45, 0.4], [0.1, -1.55, 0.42], [-2.0, -1.4, 0.18]] }, tren: tren(600, [0.3, -1.42, 0.08], [-2.0, -1.36, 0.06], 0.1), esquies: true, puntos: [[2.2, -0.3, 'nariz'], [-4.75, -0.1, 'cola'], [-4.6, 1.15, 'deriva'], [0, 0.95, 'cabina']] };
const esquies = { ...PA11, id: 'pa11e', nombre: 'Piper PA-11 con esquíes', masaVacia: 440, cd0: 0.039, esquies: true };

export const FLOTA = { p51d: P51D, pa11: PA11, pa11f: flotador, pa11e: esquies, dc3: DC3, catalina: CATALINA, spitfire: SPIT, bf109: BF109, fw190: FW190, meteor: METEOR, pulqui: PULQUI, lincoln: LINCOLN, planeador: CLEN, tero: TERO, tero1: { ...TERO, id: 'tero1', nombre: 'Tero' } };

// Números publicados, en km/h, metros y m/s. alto: a qué altura da la máxima. carga: kilos para llegar al peso de la ficha
export const REALES = {
  p51d: { perdida: [163, 151], max: [703, 7620], maxMar: 592, sube: 16.3, desp: 400 },
  pa11: { perdida: [64, 64], max: [180, 0], maxMar: 180, sube: 4.6, carga: 85, fuente: 'Manual Piper PA-11: 112 mph, 900 pies/min, pérdida 40 mph' },
  dc3: { perdida: [123, 108], max: [370, 2600], maxMar: 340, sube: 5.7, regimen: 0.83, carga: 2300, fuente: 'Ficha DC-3A: 230 mph a 8.500 pies, 1.130 pies/min con potencia continua y peso máximo, pérdida 67 mph' },
  catalina: { perdida: [112, 112], max: [314, 2130], maxMar: 288, sube: 5, carga: 1500, fuente: 'Ficha PBY-5A: 196 mph a 7.000 pies; subida entre 620 y 1.000 pies/min según peso' },
  spitfire: { perdida: [161, 137], max: [650, 7600], maxMar: 535, sube: 22.5, fuente: 'Notas del piloto Spitfire IX: pérdida 100 y 84 mph; 404 mph a 25.000 pies' },
  bf109: { perdida: [170, 150], max: [630, 6600], maxMar: 525, sube: 18.5, regimen: 0.88, fuente: 'Fichas Bf 109 G-6, DB 605 A a 1,3 ata (1.310 de 1.475 CV)' },
  fw190: { perdida: [194, 172], max: [644, 6000], maxMar: 548, sube: 15.5, regimen: 0.86, fuente: 'Fichas Fw 190 A-8, subida a 2.400 vueltas' },
  meteor: { perdida: [185, 165], max: [890, 9000], maxMar: 940, sube: 37, carga: 500, fuente: 'Meteor F.4: 585 mph al nivel del mar, 7.350 pies/min' },
  pulqui: { perdida: [190, 172], max: [1050, 6000], maxMar: 1040, sube: 30, carga: 700, fuente: 'Pulqui II: 1.080 km/h a 6.000 m, 22,2 kN en banco (se descuenta la toma de aire); subida publicada 25,5 m/s' },
  lincoln: { perdida: [172, 147], max: [475, 5600], maxMar: 400, sube: 6, regimen: 0.8, carga: 6000, fuente: 'Lincoln B.2: 319 mph sin carga a 18.500 pies; 295 cargado' },
  planeador: { perdida: [54, 54], planeo: 30, hunde: 0.75, carga: 61, fuente: 'I.Ae. 34: 18 m, 19 m², 230 km/h; baja 0,75 m/s a 70 km/h con 22,7 kg/m²' },
};

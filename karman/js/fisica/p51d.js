// North American P-51D Mustang. Unidades SI. Cuerpo: x hacia la nariz, y hacia la cabina,
// medidas desde el centro de gravedad con carga normal (28 % de la cuerda media).
const G = Math.PI / 180;

export const P51D = {
  id: 'p51d',
  nombre: 'P-51D Mustang',
  // Masas
  masaVacia: 3600,        // célula, motor, piloto, aceite y refrigerante
  capacidadCombustible: 502, // kg: tanques de las alas, 184 galones
  inercia: 11500,
  // Geometría
  superficie: 21.83, envergadura: 11.28, cuerda: 2.02,
  cgNominal: 0.28, centroAero: 0.25,
  // Corrimiento del centro de gravedad: los tanques del ala están un poco atrás del CG.
  brazoCombustible: -0.12,
  // Ala
  incidencia: 1.0 * G, anguloSustentacionNula: -1.2 * G,
  clMaxLimpio: 1.49, clMaxFlaps: 1.72, clMinimo: -1.0,
  deltaClFlaps: 0.62,
  cd0: 0.0163, oswald: 0.77,
  cdTren: 0.026, cdFlaps: 0.085,
  cm0: -0.035, cmFlaps: -0.075, cmAlfaFuselaje: 0.24,
  // Cola
  superficieCola: 3.81, brazoCola: -4.65, pendienteCola: 3.9, efectividadElevador: 0.52,
  incidenciaCola: 0.6 * G, elevadorArriba: 30 * G, elevadorAbajo: 20 * G,
  // Lateral (solo se usa mientras rola)
  superficieDeriva: 2.3, brazoDeriva: -5.0,
  // Motor Packard V-1650-7 (potencia militar, 61 pulgadas, 3000 rpm): [altura m, kW]
  potenciaMilitar: [[0, 1111], [2590, 1186], [4270, 1010], [6520, 1022], [7620, 925], [9144, 757], [12192, 498], [13700, 392], [16000, 260]],
  factorEmergencia: 1.155, // 67 pulgadas
  rpmRalenti: 720, rpmMax: 3000, reduccion: 0.479,
  consumoEspecifico: [0.285, 0.40], // kg/kWh: crucero, máxima
  empujeEscape: 0.62, // N por kW en el eje
  // Hélice Hamilton Standard de cuatro palas
  radioHelice: 1.70, rendimientoEstatico: 0.60, rendimientoMax: 0.885,
  arrastreMolinete: 0.05,
  // Tren: posición de la rueda con el amortiguador totalmente extendido
  tren: {
    principal: { x: 0.55, y: -1.62, radio: 0.343, carrera: 0.28, k: 250000, cComp: 27000, cExt: 60000, inerciaRueda: 5.2, friccion: 0.82 },
    cola: { x: -4.78, y: -0.52, radio: 0.16, carrera: 0.15, k: 95000, cComp: 6500, cExt: 10000, inerciaRueda: 0.25, friccion: 0.6 },
  },
  parFreno: 4400,
  // Puntos duros del fuselaje para choques: [x, y, nombre]
  puntos: [
    [3.05, 0.15, 'nariz'], [2.35, -0.42, 'panza'], [-1.6, -0.98, 'radiador'], [-6.5, 0.05, 'cola'],
    [-6.0, 1.86, 'deriva'], [-0.5, 1.36, 'cabina'], [0.3, -0.5, 'panza'],
  ],
  helice: { x: 2.78, y: 0.15 },
  // Límites (IAS en m/s)
  vne: 225.8, vTren: 76, vFlaps: [178.8, 73.8], // 10°: 400 mph, 50°: 165 mph
  gLimite: 7.3, gUltimo: 11.4, gLimiteNeg: -4, gUltimoNeg: -6,
  velocidades: { rotacion: 46, aproximacion: 54, umbral: 50, mejorSubida: 76 },
  flaps: [0, 20, 50], // grados
  tiempoFlaps: 9, tiempoTren: 11,
};

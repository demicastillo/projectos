// Atmósfera estándar internacional (ISA) hasta 86 km, por capas.
const G0 = 9.80665, R = 287.053, GAMMA = 1.4;
// [altura geopotencial m, temperatura K, gradiente K/m, presión Pa]
const CAPAS = [
  [0, 288.15, -0.0065, 101325],
  [11000, 216.65, 0, 22632.06],
  [20000, 216.65, 0.001, 5474.889],
  [32000, 228.65, 0.0028, 868.0187],
  [47000, 270.65, 0, 110.9063],
  [51000, 270.65, -0.0028, 66.93887],
  [71000, 214.65, -0.002, 3.956420],
];

export function atmosfera(alturaGeometrica, salida = {}) {
  const z = Math.max(-500, alturaGeometrica);
  const h = (6356766 * z) / (6356766 + z);
  let i = 0;
  while (i < CAPAS.length - 1 && h >= CAPAS[i + 1][0]) i++;
  const [hb, Tb, L, pb] = CAPAS[i];
  const T = Math.max(186.9, Tb + L * (h - hb));
  const p = L === 0
    ? pb * Math.exp((-G0 * (h - hb)) / (R * Tb))
    : pb * Math.pow(Tb / T, G0 / (R * L));
  salida.T = T;
  salida.p = p;
  salida.rho = p / (R * T);
  salida.a = Math.sqrt(GAMMA * R * T); // velocidad del sonido
  return salida;
}

export const RHO0 = 1.225;

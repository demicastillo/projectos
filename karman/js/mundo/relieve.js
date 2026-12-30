// Forma del mundo. Es la única fuente de alturas: la usan los gráficos y también la física.
export const AGUA = -9;
// h: altura del campo. tipo: de qué es el piso
export const PISTAS = [
  { id: 'karman', nombre: 'Base Kármán', x0: 0, x1: 1800, h: 0, ancho: 40, tipo: 'asfalto', nums: ['09', '27'], base: true },
  { id: 'condor', nombre: 'Estancia El Cóndor', x0: 24000, x1: 25300, h: 0, ancho: 34, tipo: 'pasto', nums: ['', ''] },
  { id: 'nires', nombre: 'Los Ñires', x0: -14400, x1: -13500, h: 58, ancho: 30, tipo: 'pasto', nums: ['', ''] },
  { id: 'paso', nombre: 'Paso del Viento', x0: -25500, x1: -24850, h: 1050, ancho: 26, tipo: 'tierra', nums: ['', ''], sola: true },
  { id: 'glaciar', nombre: 'Glaciar', x0: -46600, x1: -45100, h: 1660, ancho: 40, tipo: 'nieve', nums: ['', ''], sola: true, libre: true },
  { id: 'salar', nombre: 'Salar', x0: 42000, x1: 44400, h: 2, ancho: 46, tipo: 'sal', nums: ['', ''], sola: true },
];
export const PUEBLO = { x0: 2850, x1: 4250 }, LAGO_X = [6300, 15200], SALAR = [40800, 66000], PUERTO = 15420;
const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
const paso = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Ruido de gradiente 2D
const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{ let s = 7341; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0;[a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; for (let i = 0; i < 256; i++) { const t = r() * 6.2831853; GX[i] = Math.cos(t); GY[i] = Math.sin(t); } }
export function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = yi & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = P[P[X] + Y], b = P[P[X + 1] + Y], c = P[P[X] + ((Y + 1) & 255)], d = P[P[X + 1] + ((Y + 1) & 255)];
  const A = GX[a] * fx + GY[a] * fy, B = GX[b] * (fx - 1) + GY[b] * fy, C = GX[c] * fx + GY[c] * (fy - 1), D = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  return (A + u * (B - A) + v * (C - A + u * (A - B - C + D))) * 1.5;
}
export function fbm(x, y, n) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < n; i++) { s += a * ruido(x * f + i * 17.3, y * f - i * 9.1); a *= 0.5; f *= 2.03; } return s; }
// Crestas con erosión aparente: los detalles se achican en los valles
function crestas(x, y, n) { let s = 0, a = 0.55, f = 1, p = 1; for (let i = 0; i < n; i++) { let r = 1 - Math.abs(ruido(x * f + i * 31.7, y * f + i * 11.9)) * 1.55; r = Math.max(0, r); r *= r; s += a * r * p; p = lim(r * 1.6, 0.12, 1); a *= 0.5; f *= 2.07; } return s; }

// Perfil de base de la franja por donde se vuela: [x, altura]. Los tramos parejos son los campos
const PERFIL = [[-90000, 700], [-62000, 900], [-54000, 2300], [-49500, 2650], [-47400, 1660], [-44400, 1660], [-41500, 2550], [-36000, 2050], [-31000, 1150], [-27600, 1420], [-26000, 1050], [-24400, 1050], [-22300, 640], [-18000, 210], [-15200, 58], [-12700, 58], [-9000, 24], [-4000, 0], [36500, 0], [40500, 2], [66500, 2], [69800, 14], [73000, -34]];
// Al este de todo, después del salar, está el mar
export const marEn = (x) => paso(70200, 73200, x);
export function base(x) { if (x <= PERFIL[0][0]) return PERFIL[0][1]; for (let i = 1; i < PERFIL.length; i++) if (x < PERFIL[i][0]) { const [a, h] = PERFIL[i - 1], [b, k] = PERFIL[i]; return h + (k - h) * paso(a, b, x); } return PERFIL.at(-1)[1]; }
// 1 donde el piso está nivelado (aeródromos, el pueblo, el salar), 0 lejos
const LLANOS = PISTAS.map((p) => { const b = p.id === 'paso' || p.id === 'glaciar' ? [160, 520] : [600, 2400]; return [p.x0 - b[1], p.x0 - b[0], p.x1 + (p.id === 'paso' ? 850 : b[0]), p.x1 + (p.id === 'paso' ? 1500 : b[1])]; }); LLANOS.push([2300, 2750, 4400, 5600], [36500, 40500, 66500, 71000]);
export function cercaPista(x) { let m = 0; for (const l of LLANOS) m = Math.max(m, paso(l[0], l[1], x) * (1 - paso(l[2], l[3], x))); return m; }
export const lagoEn = (x) => paso(5700, LAGO_X[0], x) * (1 - paso(LAGO_X[1], 15400, x));
export const salarEn = (x, z = 0) => paso(39000, 41000, x) * (1 - paso(66000, 69000, x)) * (1 - paso(9000, 14000, -z));
// De qué se pinta el suelo cerca: césped cortado (1), sal (-1), nieve eterna (-2)
export const pintaSuelo = (x, z) => { const s = salarEn(x, z); if (s > 0.3) return -1; return x > -44000 && x < 39000 ? (cercaPista(x) * (1 - paso(90, 210, Math.abs(z + 60))) * (x < -24000 && x > -27000 ? 0 : 1)) : 0; };

export function altura(x, z, detalle = 7) {
  const pista = cercaPista(x), bajo = base(x), alto = paso(120, 900, bajo), sal = salarEn(x, z), bajoAgua = lagoEn(x);
  // Lomas de la franja de vuelo
  const loma = (fbm(x / 2600, z / 2600 + 3.1, Math.min(5, detalle)) * 120 + 26) * (1 - pista) * (1 - sal) + pista * 0.0;
  const plano = 1 - paso(60, 420, Math.abs(z)) * 0.9;
  let h = loma * (0.62 + 0.38 * (1 - pista)) + (pista > 0 && sal < 0.5 ? fbm(x / 420, z / 420, 3) * 9 * (1 - plano) * pista : 0) + bajo * (z < 0 ? 1 - paso(1500, 5200, -z) * 0.55 * alto : 1 - paso(500, 2600, z) * 0.4 * alto);
  if (alto > 0.02 && pista < 0.999) h += alto * (1 - pista) * (crestas(x / 2300 + 7, z / 2300, Math.min(5, detalle)) - 0.45) * 520 * Math.min(1, bajo / 1500);
  if (alto > 0.02 && pista > 0) h += alto * pista * paso(160, 900, Math.abs(z)) * (z < 0 ? crestas(x / 1500, z / 1500, Math.min(5, detalle)) * 420 : -60); // paredes detrás del campo de altura
  // Lago: orilla cercana y lejana. En el medio pasa por debajo de la ruta
  const orilla = (-430 - 330 * (fbm(x / 3800 + 40, 1.7, 3) + 0.15) - (1 - pista) * 260 * (ruido(x / 9000, 77) + 0.3)) * (1 - bajoAgua) + bajoAgua * (1500 - 1200 * (1 - paso(0.6, 1, bajoAgua)));
  const lejana = -5200 - 2300 * fbm(x / 9000, 8.8, 3), hayLago = paso(-19500, -15500, x) * (1 - sal);
  const enLago = paso(0, 420, orilla - z) * (1 - paso(-300, 700, lejana - z)) * hayLago;
  h = h + (AGUA - 26 - h) * enLago;
  // Penínsulas e islas
  if (enLago > 0.1 && z < -260) { const i = fbm(x / 1500 + 9, z / 1300, Math.min(5, detalle)); const k = Math.max(0, i - 0.2) * paso(260, 700, -z); if (k > 0) h += enLago * (paso(0, 0.16, k) * 40 + k * 95 + paso(0.02, 0.3, k) * (crestas(x / 620 + 3, z / 540, Math.min(4, detalle)) * 62 - 12)); }
  // Cordillera
  const m = paso(-400, 9000, lejana - z) * (1 - sal);
  if (m > 0) {
    const wx = x + fbm(x / 7000, z / 7000, 2) * 2600, wz = z + fbm(x / 7000 + 5, z / 7000 + 9, 2) * 2600;
    const c = crestas(wx / 9200, wz / 9200, detalle), an = 0.72 + 0.6 * (ruido(x / 26000, z / 30000 + 4) + 0.35);
    h += Math.pow(m, 0.72) * c * 2750 * an * (0.35 + 0.65 * paso(0, 9000, lejana - z)) + m * 60;
  } else if (z > 300 && bajoAgua < 0.5) h += paso(300, 2600, z) * (60 + 160 * fbm(x / 3000, z / 3000 + 20, 4)) * (1 - pista * 0.5) * (1 - sal) * (1 - alto);
  // Del lado de la cámara la tierra termina en una costa irregular, y no en un corte recto
  if (z > 150) { const b = 345 + 110 * fbm(x / 520, 5.3, 3) + 30 * ruido(x / 90, 2.2); h += (AGUA - 12 - h) * paso(b - 130 - 90 * alto, b, z); }
  const mar = marEn(x);
  if (mar > 0) { const i = z < -5000 ? fbm(x / 5200 + 3, z / 5200, Math.min(5, detalle)) - 0.24 : 0; h += ((i > 0 ? i * 1500 * paso(-5000, -8000, z) : 0) + AGUA - 34 - h) * mar; }
  return h;
}
const campoEn = (x) => { for (const p of PISTAS) if (x > p.x0 - 150 && x < p.x1 + 150) return p; return null; };
export const suelo = (x) => { const p = cercaPista(x); return p >= 0.9999 ? base(x) : altura(x, 0, 5); };

// Con agua las gomas agarran un poco más de la mitad que en seco; con nieve apretada, un tercio.
const agarre = (o, mojado, nieve, r = 0) => [o, { ...o, friccion: o.friccion * mojado }, { ...o, friccion: o.friccion * nieve, rodadura: o.rodadura + r, tipo: 'nieve' }];
const ASFALTO = agarre({ friccion: 1, rodadura: 0.018, rugosidad: 0, agua: false, tipo: 'asfalto' }, 0.6, 0.35, 0.02), PASTO_CORTO = agarre({ friccion: 0.72, rodadura: 0.045, rugosidad: 0.012, agua: false, tipo: 'pasto' }, 0.62, 0.42, 0.02);
const CAMPO = agarre({ friccion: 0.6, rodadura: 0.085, rugosidad: 0.05, agua: false, tipo: 'campo' }, 0.65, 0.5, 0.02), LAGO = { friccion: 0.3, rodadura: 0.5, rugosidad: 0, agua: true, tipo: 'agua' };
let estado = 0; export const ponerPiso = (t) => { estado = t?.nevado ? 2 : t?.mojado ? 1 : 0; }; // 0 seco, 1 mojado, 2 nevado
const TIERRA = agarre({ friccion: 0.7, rodadura: 0.05, rugosidad: 0.02, agua: false, tipo: 'tierra' }, 0.6, 0.45, 0.02), SAL = agarre({ friccion: 0.85, rodadura: 0.024, rugosidad: 0.004, agua: false, tipo: 'sal' }, 0.5, 0.5, 0.02), NIEVE = { friccion: 0.3, rodadura: 0.09, rugosidad: 0.015, agua: false, tipo: 'nieve' };
export function superficie(x) {
  for (const p of PISTAS) if (x > p.x0 - 60 && x < p.x1 + 60) return p.tipo === 'nieve' ? NIEVE : (p.tipo === 'asfalto' ? ASFALTO : p.tipo === 'tierra' ? TIERRA : p.tipo === 'sal' ? SAL : PASTO_CORTO)[estado];
  if (x > SALAR[0] && x < SALAR[1]) return SAL[estado]; const bajo = base(x); if (cercaPista(x) > 0.99) return bajo > 1400 ? NIEVE : PASTO_CORTO[estado];
  return altura(x, 0, 5) < AGUA ? LAGO : bajo > 1500 ? NIEVE : CAMPO[estado];
}
// Para la física: el agua también es "piso" (se choca contra ella)
export const pisoFisico = (x) => Math.max(suelo(x), AGUA);

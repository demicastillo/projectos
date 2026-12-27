// Forma del mundo. Es la única fuente de alturas: la usan los gráficos y también la física.
export const AGUA = -9;
export const PISTAS = [
  { id: 'karman', nombre: 'Base Kármán', x0: 0, x1: 1800, ancho: 40, tipo: 'asfalto', nums: ['09', '27'], base: true },
  { id: 'condor', nombre: 'Estancia El Cóndor', x0: 24000, x1: 25300, ancho: 34, tipo: 'pasto', nums: ['', ''] },
];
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

// 1 cerca de un aeródromo, 0 lejos
export function cercaPista(x) { let m = 0; for (const p of PISTAS) m = Math.max(m, paso(-2400, -600, x - p.x0) * (1 - paso(600, 2400, x - p.x1))); return m; }

export function altura(x, z, detalle = 7) {
  const pista = cercaPista(x);
  // Lomas de la franja de vuelo
  const loma = (fbm(x / 2600, z / 2600 + 3.1, Math.min(5, detalle)) * 120 + 26) * (1 - pista) + pista * 0.0;
  const plano = 1 - paso(60, 420, Math.abs(z)) * 0.9;
  let h = loma * (0.62 + 0.38 * (1 - pista)) + (pista > 0 ? fbm(x / 420, z / 420, 3) * 9 * (1 - plano) * pista : 0);
  // Lago: orilla cercana y lejana
  const orilla = -430 - 330 * (fbm(x / 3800 + 40, 1.7, 3) + 0.15) - (1 - pista) * 260 * (ruido(x / 9000, 77) + 0.3);
  const lejana = -5200 - 2300 * fbm(x / 9000, 8.8, 3);
  const enLago = paso(0, 420, orilla - z) * (1 - paso(-300, 700, lejana - z));
  h = h + (AGUA - 26 - h) * enLago;
  // Penínsulas e islas
  if (enLago > 0.1) { const i = fbm(x / 1500 + 9, z / 1300, Math.min(5, detalle)); const k = Math.max(0, i - 0.2); if (k > 0) h += enLago * (paso(0, 0.16, k) * 40 + k * 95 + paso(0.02, 0.3, k) * (crestas(x / 620 + 3, z / 540, Math.min(4, detalle)) * 62 - 12)); }
  // Cordillera
  const m = paso(-400, 9000, lejana - z);
  if (m > 0) {
    const wx = x + fbm(x / 7000, z / 7000, 2) * 2600, wz = z + fbm(x / 7000 + 5, z / 7000 + 9, 2) * 2600;
    const c = crestas(wx / 9200, wz / 9200, detalle), an = 0.72 + 0.6 * (ruido(x / 26000, z / 30000 + 4) + 0.35);
    h += Math.pow(m, 0.72) * c * 2750 * an * (0.35 + 0.65 * paso(0, 9000, lejana - z)) + m * 60;
  } else if (z > 300) h += paso(300, 2600, z) * (60 + 160 * fbm(x / 3000, z / 3000 + 20, 4)) * (1 - pista * 0.5);
  return h;
}
export const suelo = (x) => { const p = cercaPista(x); return p >= 0.9999 ? 0 : altura(x, 0, 5); };

// Con agua las gomas agarran un poco más de la mitad que en seco; con nieve apretada, un tercio.
const agarre = (o, mojado, nieve, r = 0) => [o, { ...o, friccion: o.friccion * mojado }, { ...o, friccion: o.friccion * nieve, rodadura: o.rodadura + r, tipo: 'nieve' }];
const ASFALTO = agarre({ friccion: 1, rodadura: 0.018, rugosidad: 0, agua: false, tipo: 'asfalto' }, 0.6, 0.35, 0.02), PASTO_CORTO = agarre({ friccion: 0.72, rodadura: 0.045, rugosidad: 0.012, agua: false, tipo: 'pasto' }, 0.62, 0.42, 0.02);
const CAMPO = agarre({ friccion: 0.6, rodadura: 0.085, rugosidad: 0.05, agua: false, tipo: 'campo' }, 0.65, 0.5, 0.02), LAGO = { friccion: 0.3, rodadura: 0.5, rugosidad: 0, agua: true, tipo: 'agua' };
let estado = 0; export const ponerPiso = (t) => { estado = t?.nevado ? 2 : t?.mojado ? 1 : 0; }; // 0 seco, 1 mojado, 2 nevado
export function superficie(x) {
  for (const p of PISTAS) if (x > p.x0 - 60 && x < p.x1 + 60) return (p.tipo === 'asfalto' ? ASFALTO : PASTO_CORTO)[estado];
  if (cercaPista(x) > 0.99) return PASTO_CORTO[estado];
  return altura(x, 0, 5) < AGUA ? LAGO : CAMPO[estado];
}
// Para la física: el agua también es "piso" (se choca contra ella)
export const pisoFisico = (x) => Math.max(suelo(x), AGUA);

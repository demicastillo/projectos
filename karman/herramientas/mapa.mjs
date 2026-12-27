// Saca las alturas del juego para dibujar el mapa de pared: node mapa.mjs > alturas.bin
import { altura } from '../js/mundo/relieve.js';
const W = 1200, H = 747, X0 = -7000, X1 = 30500, Z0 = -20000, Z1 = 3340, o = new Int16Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) o[j * W + i] = Math.round(altura(X0 + (X1 - X0) * (i + .5) / W, Z0 + (Z1 - Z0) * (j + .5) / H, 6));
process.stdout.write(Buffer.from(o.buffer));

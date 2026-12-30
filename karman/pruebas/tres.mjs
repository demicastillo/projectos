// Deja que Node encuentre Three.js donde lo encuentra el navegador
import { register } from 'node:module';
const base = new URL('../vendor/', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(n, c, s) { return n === 'three' ? { url: '${base}three.module.min.js', shortCircuit: true } : s(n, c); }`));

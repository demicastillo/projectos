// Contenido del juego: zonas, mutaciones, misiones, ropero y textos.
export const INK = '#1d1233', MILK = '#fdf3df';
export const W = 400;          // ancho del mundo (la pantalla se escala a esto)
export const WALL = 22;        // grosor de cada pared
export const ZLEN = 8000;      // alto de cada zona; 10 unidades = 1 m
export const MOON = ZLEN * 5;

export const ZONES = [
  { name: 'La Fosa', sub: 'Acá abajo no llega ni el wifi', bg: ['#631743', '#7d2350', '#99335b'], wall: '#2f0c2b', hi: '#561a42',
    plat: '#c65268', platHi: '#ee8a80', acc: '#ff9a3c', far: '#741e4c', g: 980, drag: .25, water: true, hat: 0 },
  { name: 'El Arrecife', sub: 'Cuidado: la morena muerde', bg: ['#0b6672', '#0d7c84', '#169596'], wall: '#0a3644', hi: '#115763',
    plat: '#ff7fa5', platHi: '#ffb0c8', acc: '#ffc83d', far: '#0b6f79', g: 980, drag: .25, water: true, hat: 0 },
  { name: 'El Puerto', sub: 'Hoy en el menú: vos', bg: ['#ffb648', '#ffc761', '#ffd984'], wall: '#7a3324', hi: '#a04f35',
    plat: '#2c7da8', platHi: '#55a8cf', acc: '#e8412f', far: '#f8a53a', g: 1120, drag: 0, hat: 1 },
  { name: 'Las Nubes', sub: 'Las nubes aguantan un ratito', bg: ['#93d7e8', '#76c8e2', '#59b2d8'], wall: '#eef6f3', hi: '#cfe6ea',
    plat: '#ffffff', platHi: '#ffffff', acc: '#ff7fa5', far: '#a9e1ee', g: 1080, drag: 0, hat: 2 },
  { name: 'La Órbita', sub: 'Pesás menos. Ramón no', bg: ['#4a2f8f', '#38217a', '#281661'], wall: '#171034', hi: '#3a2a70',
    plat: '#c98fe3', platHi: '#e8c4f5', acc: '#ffd94d', far: '#54399c', g: 700, drag: 0, hat: 3 },
  { name: 'La Cara Oculta', sub: 'De acá no volvió ningún molusco', bg: ['#cdbfe4', '#bfb0dc', '#b09fd2'], wall: '#3b2b5c', hi: '#5a4684',
    plat: '#ffe08a', platHi: '#fff0bd', acc: '#e8412f', far: '#d9cdec', g: 760, drag: 0, hat: 3 },
];
let cap = 4; // la Cara Oculta solo existe después de tocar la Luna
export const setCap = n => { cap = n; };
export const zoneIx = y => Math.max(0, Math.min(cap, Math.floor(y / ZLEN)));
export const zoneAt = y => ZONES[zoneIx(y)];

// Mutaciones. Todas salen de cosas que los pulpos de verdad tienen o hacen.
const S = 'stroke="#1d1233" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const ic = b => `<svg viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`;
export const MUTS = [
  { id: 'sifon', max: 3, name: 'Sifón a presión', txt: 'Tus saltos son un 12% más potentes', c: '#ff5142',
    ic: ic(`<path d="M10 40c0-14 6-18 14-18s14 4 14 18z" fill="#ff8b73" ${S}/><path d="M18 22c-2-7 0-14 6-18 6 4 8 11 6 18z" fill="#fdf3df" ${S}/>`) },
  { id: 'tinta', max: 3, name: 'Glándula extra', txt: '+1 carga de tinta para saltar en el aire', c: '#3a2478',
    ic: ic(`<path d="M24 5c8 11 13 17 13 25a13 13 0 0 1-26 0c0-8 5-14 13-25z" fill="#6a4fc0" ${S}/><path d="M18 31c0 4 2 7 6 7" fill="none" stroke="#fdf3df" stroke-width="3" stroke-linecap="round"/>`) },
  { id: 'corazon', max: 2, name: 'Cuarto corazón', txt: '+1 corazón, y te curás uno ahora', c: '#c22350',
    ic: ic(`<path d="M24 42C8 30 5 22 8 14c3-7 12-7 16 1 4-8 13-8 16-1 3 8 0 16-16 28z" fill="#ff5f7e" ${S}/>`) },
  { id: 'regen', max: 1, name: 'Brazos que vuelven', txt: 'Te curás un corazón cada 40 perlas', c: '#ff7fa5',
    ic: ic(`<path d="M12 42c14 0 24-6 24-17 0-8-10-11-14-5-3 5 2 10 6 7" fill="none" stroke="#1d1233" stroke-width="13" stroke-linecap="round"/><path d="M12 42c14 0 24-6 24-17 0-8-10-11-14-5-3 5 2 10 6 7" fill="none" stroke="#ff8b73" stroke-width="7" stroke-linecap="round"/><path d="M36 4v10M31 9h10" stroke="#1d1233" stroke-width="4" stroke-linecap="round"/>`) },
  { id: 'ventosa', max: 1, name: 'Ventosas nuevas', txt: 'No resbalás en las paredes y despegás con un 15% más de fuerza', c: '#0e8c86',
    ic: ic(`<circle cx="24" cy="24" r="18" fill="#5fd0c0" ${S}/><circle cx="24" cy="24" r="8" fill="#fdf3df" ${S}/>`) },
  { id: 'iman', max: 3, name: 'Brazos largos', txt: 'Agarrás perlas desde más lejos', c: '#ffc22e',
    ic: ic(`<circle cx="24" cy="24" r="9" fill="#fdf3df" ${S}/><path d="M24 3v7M24 38v7M3 24h7M38 24h7M9 9l5 5M34 34l5 5M39 9l-5 5M14 34l-5 5" ${S}/>`) },
  { id: 'nube', max: 1, name: 'Nube de pánico', txt: 'Si te pegan, la tinta limpia todo lo que hay en pantalla', c: '#574a78',
    ic: ic(`<path d="M12 36a9 9 0 0 1 0-18 12 12 0 0 1 23-2 10 10 0 0 1 1 20z" fill="#574a78" ${S}/><path d="M17 26h.1M31 26h.1" stroke="#fdf3df" stroke-width="5" stroke-linecap="round"/>`) },
  { id: 'pico', max: 2, name: 'Pico de loro', txt: 'Los saltos a máxima potencia rompen lo que pincha (0,35 s)', c: '#e8412f',
    ic: ic(`<path d="M8 20C10 8 34 4 40 20c-8-2-12 2-14 20-6-4-18-8-18-20z" fill="#ffc22e" ${S}/><circle cx="19" cy="18" r="2.5" fill="#1d1233"/>`) },
  { id: 'camu', max: 2, name: 'Camuflaje', txt: 'Sos intocable los primeros 0,3 s de cada salto', c: '#17999a',
    ic: ic(`<circle cx="24" cy="24" r="17" fill="#5fd0c0" ${S} stroke-dasharray="7 6"/><circle cx="18" cy="22" r="3" fill="#1d1233"/><circle cx="30" cy="22" r="3" fill="#1d1233"/>`) },
  { id: 'veneno', max: 2, name: 'Anillos azules', txt: 'Tu estela de tinta es venenosa: elimina lo que toca', c: '#2c7da8',
    ic: ic(`<circle cx="17" cy="18" r="10" fill="#ffe08a" ${S}/><circle cx="17" cy="18" r="4" fill="#2c7da8"/><circle cx="33" cy="32" r="9" fill="#ffe08a" ${S}/><circle cx="33" cy="32" r="3.5" fill="#2c7da8"/>`) },
  { id: 'reflejo', max: 2, name: 'Ojo atento', txt: 'El tiempo se frena más, y durante más rato, al apuntar', c: '#ffb648',
    ic: ic(`<path d="M4 24c10-16 30-16 40 0-10 16-30 16-40 0z" fill="#fdf3df" ${S}/><rect x="14" y="20" width="20" height="8" rx="4" fill="#1d1233"/>`) },
  { id: 'rebote', max: 2, name: 'Cuerpo de goma', txt: 'Rebotás un 20% más alto en los bichos', c: '#ff8fb1',
    ic: ic(`<path d="M8 40h32" ${S}/><circle cx="24" cy="16" r="11" fill="#ff8b73" ${S}/><path d="M17 34h14" ${S}/>`) },
  { id: 'cultivo', max: 2, name: 'Perlas cultivadas', txt: 'Una de cada cuatro perlas vale por tres', c: '#8c6bd1',
    ic: ic(`<path d="M5 26c4 14 34 14 38 0z" fill="#ff8fb1" ${S}/><path d="M5 22C9 6 39 6 43 22z" fill="#ffb0c8" ${S}/><circle cx="24" cy="24" r="6" fill="#fdf3df" ${S}/>`) },
  { id: 'cerebro', max: 1, name: 'Nueve cerebros', txt: 'De ahora en más elegís entre cuatro latas', c: '#d95c9b',
    ic: ic(`<path d="M24 9c-6-6-16 0-14 8-6 4-5 14 2 16 2 7 10 7 12 3 2 4 10 4 12-3 7-2 8-12 2-16 2-8-8-14-14-8z" fill="#ffb0c8" ${S}/><path d="M24 9v27M16 20c3 0 4 2 4 5M32 20c-3 0-4 2-4 5" fill="none" ${S}/>`) },
  { id: 'brazo', max: 2, name: 'Brazo de sobra', txt: 'La próxima mordida de Ramón no te saca corazones', c: '#7f8f2e',
    ic: ic(`<path d="M6 14l6 10 6-10 6 10 6-10 6 10 6-10v26H6z" fill="#fdf3df" ${S}/>`) },
  { id: 'racha', max: 2, name: 'Racha eléctrica', txt: 'Cada 4 rebotes seguidos, una descarga elimina lo que pincha cerca', c: '#f0a500',
    ic: ic(`<path d="M28 3L9 27h12l-3 18 21-26H26z" fill="#ffd94d" ${S}/>`) },
];

export const HATS = [
  { id: 'nada', name: 'Al natural', p: 0 },
  { id: 'limon', name: 'Rodaja de limón', p: 60 },
  { id: 'lana', name: 'Gorro de lana', p: 120 },
  { id: 'chef', name: 'Gorro de chef', p: 200 },
  { id: 'boina', name: 'Boina', p: 260 },
  { id: 'bano', name: 'Gorra de baño', p: 340 },
  { id: 'vikingo', name: 'Casco vikingo', p: 450 },
  { id: 'aleta', name: 'Aleta de tiburón', p: 600 },
  { id: 'corona', name: 'Corona', p: 1200 },
];
export const SKINS = [
  { id: 'coral', name: 'Coral', p: 0, c: '#ff5142', d: '#c92a35', l: '#ff9a82' },
  { id: 'uva', name: 'Uva', p: 150, c: '#9a5be0', d: '#6c34b0', l: '#c79bf5' },
  { id: 'menta', name: 'Menta', p: 150, c: '#3ccf9f', d: '#1c9674', l: '#a0f0d2' },
  { id: 'anillos', name: 'Anillos azules', p: 400, c: '#ffd34d', d: '#d99a1c', l: '#2b7fff', rings: true },
  { id: 'mimic', name: 'Mimético', p: 700, c: '#ff5142', d: '#c92a35', l: '#ff9a82', mimic: true },
  { id: 'oro', name: 'Edición lujo', p: 1500, c: '#f5b81c', d: '#b87a08', l: '#fff0a8', shine: true },
];

// k: qué estadística mira. cum: suma entre partidas (si no, tiene que ser en una sola).
export const MISSIONS = [
  { id: 1, t: 'Llegá a los 100 m', k: 'h', n: 100, r: 20 },
  { id: 2, t: 'Juntá 30 perlas en una partida', k: 'perl', n: 30, r: 20 },
  { id: 3, t: 'Hacé una racha de 3 rebotes', k: 'combo', n: 3, r: 25 },
  { id: 4, t: 'Rebotá en 25 bichos', k: 'pop', n: 25, r: 30, cum: 1 },
  { id: 5, t: 'Llegá al Arrecife', k: 'zone', n: 1, r: 40 },
  { id: 6, t: 'Abrí 3 latas en una partida', k: 'mut', n: 3, r: 30 },
  { id: 7, t: 'Tomate un café', k: 'cafe', n: 1, r: 25, cum: 1 },
  { id: 8, t: 'Subí 200 m sin que te toquen', k: 'clean', n: 200, r: 50 },
  { id: 9, t: 'Hacé una racha de 5', k: 'combo', n: 5, r: 45 },
  { id: 10, t: 'Sobreviví a una mordida de Ramón', k: 'bite', n: 1, r: 35 },
  { id: 11, t: 'Llegá al Puerto', k: 'zone', n: 2, r: 80 },
  { id: 12, t: 'Juntá 100 perlas en una partida', k: 'perl', n: 100, r: 60 },
  { id: 13, t: 'Rebotá en 150 bichos', k: 'pop', n: 150, r: 80, cum: 1 },
  { id: 14, t: 'Jugá el reto del día', k: 'daily', n: 1, r: 40, cum: 1 },
  { id: 15, t: 'Hacé una racha de 8', k: 'combo', n: 8, r: 90 },
  { id: 16, t: 'Llegá a Las Nubes', k: 'zone', n: 3, r: 120 },
  { id: 17, t: 'Subí 500 m sin que te toquen', k: 'clean', n: 500, r: 120 },
  { id: 18, t: 'Abrí 8 latas en una partida', k: 'mut', n: 8, r: 100 },
  { id: 19, t: 'Llegá a La Órbita', k: 'zone', n: 4, r: 180 },
  { id: 20, t: 'Tomate 10 cafés', k: 'cafe', n: 10, r: 100, cum: 1 },
  { id: 21, t: 'Hacé una racha de 12', k: 'combo', n: 12, r: 180 },
  { id: 22, t: 'Llegá a la Luna', k: 'moon', n: 1, r: 400 },
  { id: 23, t: 'Juntá 300 perlas en una partida', k: 'perl', n: 300, r: 200 },
  { id: 24, t: 'Subí 6.000 m', k: 'h', n: 6000, r: 500 },
];

export const COMBO = { 3: 'Al ajillo', 5: 'A la plancha', 7: 'A la gallega', 10: '¡En su tinta!', 14: '¡Tres estrellas!', 20: '¡Patrimonio del mar!' };
export const DEATH = {
  ramon: ['Ramón cenó temprano.', 'Ramón dice que te faltaba sal.', 'Ramón pidió la cuenta.', 'A Ramón le encantó. A vos, no tanto.'],
  erizo: ['Abrazaste un erizo.', 'Los erizos no dan abrazos.'],
  globo: ['El pez globo se tomó todo a pecho.'],
  pincho: ['Esa pared tenía pinchos.', 'Probaste la pared equivocada.'],
  morena: ['La morena te estaba esperando.'],
  anzuelo: ['Picaste.', 'Era un anzuelo. Siempre es un anzuelo.'],
  dron: ['Un dron de reparto. No era para vos.'],
  rayo: ['Pulpo a la chispa.', 'Quedaste bien cocido.'],
  satelite: ['Te atropelló un satélite.'],
  meteoro: ['Un meteorito. Qué puntería.'],
};

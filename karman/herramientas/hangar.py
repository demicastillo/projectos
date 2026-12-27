#!/usr/bin/env python3
"""Modela el hangar del menú y le precalcula la luz (cielo, sol, lámparas) con Blender.
Uso: python3 hangar.py ver SALIDA.png x y z  mx my mz  |  python3 hangar.py hornear [muestras] [lado]
Coordenadas como en el juego: x derecha, y arriba, z hacia la cámara. Necesita `pip install bpy` y avion.npz (malla del avión parado)."""
import bpy, bmesh, sys, math, json, os, struct
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(AQUI, '..', 'recursos')
AVION = os.environ.get('AVION', os.path.join(AQUI, 'avion.npz'))
bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene
pi, sen, cos = math.pi, math.sin, math.cos
rnd = np.random.default_rng(1961)
GEN, PISO, CHAPA, MADERA, METAL, FOCO, VIDRIO, TELA, POTE = range(9)  # tipo de material que entiende el juego
PIEZAS = []  # (verts, caras, color, tipo, aspereza, densidad de luz)
HOJAS = {}   # superficies con dibujo: nombre → 4 esquinas

def M(rx=0, ry=0, rz=0, t=(0, 0, 0)):
    cx, sx, cy, sy, cz, sz = cos(rx), sen(rx), cos(ry), sen(ry), cos(rz), sen(rz)
    A = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); B = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); C = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return B @ A @ C, np.array(t, float)
PILA = []
class en:  # sistema de coordenadas local
    def __init__(s, x=0, y=0, z=0, ry=0, rx=0, rz=0): s.m = M(rx, ry, rz, (x, y, z))
    def __enter__(s): PILA.append(s.m)
    def __exit__(s, *a): PILA.pop()
def loc(v):
    v = np.asarray(v, float)
    for A, t in reversed(PILA): v = v @ A.T + t
    return v
def pieza(v, f, col, tipo=GEN, asp=.7, dens=1.): PIEZAS.append((loc(v), f, col, tipo, asp, dens))
def caja(x, y, z, w, h, d, col, tipo=GEN, asp=.7, b=.006, dens=1.):
    b = min(b, w * .3, h * .3, d * .3); H = np.array([w, h, d]) / 2; v = []; ind = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for e in range(3):
                    p = H * (sx, sy, sz); q = p.copy()
                    for k in range(3):
                        if k != e: q[k] -= b * (sx, sy, sz)[k]
                    ind[sx, sy, sz, e] = len(v); v.append(q + (x, y, z))
    f = []; I = ind
    def cara(l):  # orienta hacia afuera
        c = np.mean([v[i] for i in l], 0) - (x, y, z); n = np.cross(v[l[1]] - v[l[0]], v[l[2]] - v[l[1]]); f.append(l if n @ c > 0 else l[::-1])
    for s in (-1, 1):
        cara([I[s, -1, -1, 0], I[s, 1, -1, 0], I[s, 1, 1, 0], I[s, -1, 1, 0]]); cara([I[-1, s, -1, 1], I[1, s, -1, 1], I[1, s, 1, 1], I[-1, s, 1, 1]]); cara([I[-1, -1, s, 2], I[1, -1, s, 2], I[1, 1, s, 2], I[-1, 1, s, 2]])
        for t in (-1, 1):
            cara([I[s, t, -1, 0], I[s, t, 1, 0], I[s, t, 1, 1], I[s, t, -1, 1]]); cara([I[s, -1, t, 0], I[s, 1, t, 0], I[s, 1, t, 2], I[s, -1, t, 2]]); cara([I[-1, s, t, 1], I[1, s, t, 1], I[1, s, t, 2], I[-1, s, t, 2]])
            for u in (-1, 1): cara([I[s, t, u, 0], I[s, t, u, 1], I[s, t, u, 2]])
    pieza(np.array(v), f, col, tipo, asp, dens)
def torno(perfil, col, tipo=GEN, asp=.6, n=20, pos=(0, 0, 0), eje='y', dens=1., arco=2 * pi):  # [(radio, altura)...]
    v = []; f = []; m = len(perfil); cer = arco > 6.28; k = n if cer else n + 1
    for i in range(k):
        a = arco * i / n
        for r, h in perfil: v.append({'y': (r * cos(a), h, r * sen(a)), 'x': (h, r * cos(a), r * sen(a)), 'z': (r * cos(a), r * sen(a), h)}[eje])
    for i in range(n):
        for j in range(m - 1):
            a, b, c, d = i * m + j, i * m + j + 1, ((i + 1) % k) * m + j + 1, ((i + 1) % k) * m + j; q = [a, b, c, d]
            if perfil[j][0] < 1e-5: q = [a, b, c]
            elif perfil[j + 1][0] < 1e-5: q = [a, b, d]
            f.append(q if eje == 'y' else q[::-1])
    pieza(np.array(v) + pos, f, col, tipo, asp, dens)
def cil(p0, p1, r, col, tipo=METAL, asp=.45, n=10, r2=None, dens=1.):
    p0, p1 = np.array(p0, float), np.array(p1, float); d = p1 - p0; L = np.linalg.norm(d); d /= L; u = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); r2 = r if r2 is None else r2; v = []
    for q, rr in ((p0, r), (p1, r2)):
        for i in range(n): a = 2 * pi * i / n; v.append(q + (u * cos(a) + w * sen(a)) * rr)
    f = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n))[::-1], [n + i for i in range(n)]]; pieza(np.array(v), f, col, tipo, asp, dens)
def cano(pts, r, col, tipo=METAL, asp=.45, n=8, cerrado=False, dens=1.):
    P = np.array(pts, float); m = len(P); v = []; u = None
    for i in range(m):
        t = P[(i + 1) % m if cerrado else min(m - 1, i + 1)] - P[(i - 1) % m if cerrado else max(0, i - 1)]; t /= np.linalg.norm(t)
        if u is None: u = np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (1, 0, 0))
        u = u - t * (u @ t); u /= np.linalg.norm(u); w = np.cross(t, u)
        for k in range(n): a = 2 * pi * k / n; v.append(P[i] + (u * cos(a) + w * sen(a)) * r)
    f = [[i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + (k + 1) % n, ((i + 1) % m) * n + k] for i in range(m if cerrado else m - 1) for k in range(n)]
    if not cerrado: f += [list(range(n))[::-1], [(m - 1) * n + k for k in range(n)]]
    pieza(np.array(v), f, col, tipo, asp, dens)
def hoja(nombre, w, h, col=(.8, .78, .7), dens=1.5):  # cuadro vertical en el plano local xy, mirando a +z
    v = np.array([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]); HOJAS[nombre] = loc(v).tolist(); pieza(v, [[0, 1, 2, 3]], col, -1, .9, dens)

# ------------------------------------------------------------ colores
CREMA = (.62, .56, .42); ROJO = (.42, .045, .025); VERDE = (.17, .22, .13); ZINC = (.42, .45, .40); GRIS = (.30, .31, .30); ACERO = (.45, .46, .47); NEGRO = (.02, .02, .02); LATON = (.55, .38, .13)
MAD1 = (.30, .17, .085); MAD2 = (.42, .27, .14); MAD3 = (.16, .085, .045); AMAR = (.62, .40, .04); LONA = (.33, .31, .20)

A2, PARED, ALTO, Z0, Z1 = 13., 2.6, 8.6, -9., 14.
def arco(t, e=0): a = pi * t; return ((A2 - e) * cos(a), PARED + (ALTO - PARED - e) * sen(a))
SKY = [(.30, .37), (.63, .70)]  # chapas traslúcidas del techo

def edificio():
    # piso y playón de afuera
    n, m = 26, 31; v = [(-A2 + 2 * A2 * i / n, 0, Z0 - 8 + (Z1 - Z0 + 8) * j / m) for j in range(m + 1) for i in range(n + 1)]
    pieza(v, [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(m) for i in range(n)], (.33, .32, .30), PISO, .55, 1.9)
    # techo: chapa vista desde adentro; las tiras traslúcidas quedan abiertas a la luz
    T = np.unique(np.concatenate([np.linspace(0, 1, 41), [a for s in SKY for a in s]])); Z = np.linspace(Z0, Z1, 12); v = [(*arco(t), z) for z in Z for t in T]; k = len(T); f = []
    for j in range(len(Z) - 1):
        for i in range(k - 1):
            c = (T[i] + T[i + 1]) / 2; tr = any(a < c < b for a, b in SKY) and j % 2 == 1
            if not tr: f.append([j * k + i, (j + 1) * k + i, (j + 1) * k + i + 1, j * k + i + 1])
    pieza(v, f, ZINC, CHAPA, .6, .55)
    v = []; f = []
    for j in range(len(Z) - 1):
        if j % 2 != 1: continue
        for a, b in SKY:
            tt = [t for t in T if a - 1e-6 <= t <= b + 1e-6]; o = len(v); v += [(*arco(t, -.03), z) for z in (Z[j], Z[j + 1]) for t in tt]; q = len(tt); f += [[o + i, o + q + i, o + q + i + 1, o + i + 1] for i in range(q - 1)]
    pieza(v, f, (.8, .82, .8), VIDRIO, .5, .1)
    # cabriadas
    for z in (-8.7, -4.4, 0., 4.4, 8.8, 13.):
        ts = np.linspace(0, 1, 27); ext = [(*arco(t, .06), z) for t in ts]; inte = [(*arco(t, .52), z) for t in ts]
        for s in (-1, 1): cil((s * (A2 - .10), 0, z), (s * (A2 - .10), PARED, z), .07, GRIS, METAL, .6, 6); cil((s * (A2 - .52), 0, z), (s * (A2 - .52), PARED, z), .05, GRIS, METAL, .6, 6)
        cano(ext, .055, GRIS, METAL, .6, 5, dens=.5); cano(inte, .05, GRIS, METAL, .6, 5, dens=.5)
        for i in range(26): cil(ext[i] if i % 2 else inte[i], inte[i + 1] if i % 2 else ext[i + 1], .022, GRIS, METAL, .6, 4, dens=.4)
    for t in (.12, .25, .5, .75, .88): x, y = arco(t, .1); cil((x, y, Z0), (x, y, Z1), .045, GRIS, METAL, .6, 5, dens=.4)
    # paredes de costado con ventanas repartidas
    for s in (-1, 1):
        x = s * A2; vz = [(-7.6, -5.2), (-3.4, -1.), (1., 3.4), (5.4, 7.8), (9.8, 12.2)]
        def pano(z0, z1, y0, y1):
            q = [(x, y0, z0), (x, y0, z1), (x, y1, z1), (x, y1, z0)]; pieza(q, [[0, 1, 2, 3] if s > 0 else [3, 2, 1, 0]], ZINC, CHAPA, .6, .7)
        pano(Z0, Z1, 0, 1.05); z = Z0
        for a, b in vz: pano(z, a, 1.05, PARED); z = b
        pano(z, Z1, 1.05, PARED)
        for a, b in vz:
            caja(x, 1.05, (a + b) / 2, .14, .07, b - a, CREMA, GEN, .8); caja(x, PARED - .02, (a + b) / 2, .12, .07, b - a, CREMA, GEN, .8)
            for i in range(6): caja(x, 1.83, a + (b - a) * i / 5, .06, 1.5, .045, CREMA, GEN, .8)
            for y in (1.55, 2.05): caja(x, y, (a + b) / 2, .05, .035, b - a, CREMA, GEN, .8)
    # frente con el portón abierto; fondo cerrado
    W, H = 9.6, 6.0
    def tapa(z, abierto, sg):
        pts = [arco(t) for t in np.linspace(0, 1, 41)]
        for i in range(40):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]; xm = (x0 + x1) / 2; b = H if abierto and abs(xm) < W else 0
            if min(y0, y1) > b: q = [(x0, b, z), (x1, b, z), (x1, y1, z), (x0, y0, z)]; pieza(q, [[0, 1, 2, 3] if sg < 0 else [3, 2, 1, 0]], ZINC, CHAPA, .6, .6)
        for s in (-1, 1): pieza([(s * A2, 0, z), (s * (W if abierto else 0), 0, z), (s * (W if abierto else 0), PARED, z), (s * A2, PARED, z)], [[0, 1, 2, 3] if s * sg > 0 else [3, 2, 1, 0]], ZINC, CHAPA, .6, .6)
    tapa(Z0, True, -1); tapa(Z1, False, 1)
    caja(0, H + .16, Z0 + .10, 25, .26, .22, GRIS, METAL, .6); caja(0, .012, Z0 + .22, 25, .03, .10, ACERO, METAL, .5)
    for s in (-1, 1):
        for i, xx in enumerate((8.3, 11.0)):  # hojas corredizas de chapa pintada
            z = Z0 + .24 + i * .13; caja(s * xx, 3.02, z, 2.9, 5.9, .07, (.34, .05, .03), CHAPA, .65, dens=.9)
            for y in (.35, 2.4, 5.6): caja(s * xx, y, z + .06, 2.86, .13, .05, (.26, .04, .025), GEN, .7)
            caja(s * (xx - 1.40), 3, z + .06, .13, 5.8, .05, (.26, .04, .025), GEN, .7); caja(s * (xx + 1.40), 3, z + .06, .13, 5.8, .05, (.26, .04, .025), GEN, .7)

def lampara(x, y, z, techo, foco=True):
    cil((x, y + .22, z), (x, techo, z), .008, NEGRO, GEN, .8, 5); torno([(.035, .24), (.05, .2), (.06, .14), (.21, .02), (.235, -.02), (.228, -.02), (.05, .13), (0, .14)], (.07, .13, .09), GEN, .4, 24, (x, y, z), dens=1.2)
    torno([(0, -.045), (.03, -.035), (.042, 0), (.032, .04), (.018, .08), (0, .08)][::-1], (1, .8, .5), FOCO, .5, 12, (x, y + .02, z)); LUCES.append((x, y - .06, z))
LUCES = []

def tambor(x, z, col, y=0, a=0):
    with en(x, y, z, a): torno([(0, 0), (.285, 0), (.292, .02), (.283, .04), (.283, .28), (.296, .30), (.283, .32), (.283, .58), (.296, .60), (.283, .62), (.283, .85), (.292, .87), (.285, .885), (.27, .87), (0, .865)], col, METAL, .5, 26); torno([(.03, .87), (.03, .885), (0, .885)], ACERO, METAL, .4, 10, (.17, 0, 0))
def rueda_(x, y, z, r, an, ry, rz=0):
    with en(x, y, z, ry, 0, rz): torno([(r * .55, -an * .38), (r * .82, -an / 2), (r * .97, -an * .33), (r, 0), (r * .97, an * .33), (r * .82, an / 2), (r * .55, an * .38)], (.025, .025, .027), GEN, .85, 28, eje='x'); torno([(0, -an * .42), (r * .2, -an * .42), (r * .5, -an * .2), (r * .56, -an * .38), (r * .56, an * .38), (r * .5, an * .2), (r * .2, an * .42), (0, an * .42)], ACERO, METAL, .4, 24, eje='x')
def cajon(x, y, z, w, h, d, ry=0, col=MAD2):
    with en(x, y, z, ry):
        n = max(2, round(h / .13))
        for s in (-1, 1):
            for i in range(n): caja(0, (i + .5) * h / n, s * d / 2, w, h / n - .012, .018, col, MADERA, .85, .003); caja(s * w / 2, (i + .5) * h / n, 0, .018, h / n - .012, d, col, MADERA, .85, .003)
        for i in range(4): caja(-w / 2 + (i + .5) * w / 4, h, 0, w / 4 - .012, .018, d + .02, col, MADERA, .85, .003)
        for a in (-1, 1):
            for b in (-1, 1): caja(a * (w / 2 - .03), h / 2, b * (d / 2 + .018), .06, h, .02, col, MADERA, .85, .003)

def escritorio():
    # Mesa del primer plano: libreta, radio, mate. Alto .78; el centro queda en (0, 9.75)
    with en(0, 0, 9.75):
        for i in range(5): caja(0, .765, -.36 + i * .18, 2.7, .035, .176, tuple(np.array(MAD2) * (.86 + .28 * rnd.random())), MADERA, .55, .004, 3.2)
        caja(0, .70, -.40, 2.5, .10, .03, MAD1, MADERA, .7); caja(0, .70, .40, 2.5, .10, .03, MAD1, MADERA, .7)
        for a in (-1, 1):
            for b in (-1, 1): caja(a * 1.2, .37, b * .36, .08, .74, .08, MAD1, MADERA, .7)
    # radio de válvulas: 56 × 34 × 25
    with en(.80, .783, 9.62, -.26):
        w, h, d = .56, .335, .24; n = 9; perf = [(-w / 2, 0), (-w / 2, h - .07)] + [(-w / 2 + .07 - .07 * cos(a), h - .07 + .07 * sen(a)) for a in np.linspace(0, pi / 2, n)[1:]] + [(w / 2 - .07 + .07 * sen(a), h - .07 + .07 * cos(a)) for a in np.linspace(0, pi / 2, n)] + [(w / 2, 0)]
        k = len(perf); v = [(x, y, z) for z in (-d / 2, d / 2) for x, y in perf]; f = [[i, i + k, i + k + 1, i + 1][::-1] for i in range(k - 1)] + [[k - 1, 2 * k - 1, k, 0][::-1], list(range(k)), [k + i for i in range(k)][::-1]]; pieza(v, f, (.24, .115, .05), MADERA, .28, 2.2)
        for x in (-.2, .2): caja(x, -.004, 0, .05, .012, .2, NEGRO, GEN, .9)
        caja(0, .172, d / 2 + .004, w - .05, h - .055, .010, (.50, .40, .22), GEN, .45, .004, 2.5)  # marco
        caja(0, .252, d / 2 + .008, w - .075, .115, .008, (.36, .28, .17), TELA, .95, .003, 2.5)    # tela del parlante
        for i in range(7): caja(-.204 + i * .068, .252, d / 2 + .014, .005, .115, .006, LATON, METAL, .35, .002)
        with en(0, .148, d / 2 + .0105): hoja('dial', .405, .080, (.6, .5, .3), 4)
        with en(0, .062, d / 2 + .0105): hoja('teclas', .315, .062, (.6, .55, .4), 4)
        for x in (-.224, .224): torno([(.030, 0), (.030, .004), (0, .004)], LATON, METAL, .35, 24, (x, .148, d / 2 + .009), 'z')
    # libreta abierta apoyada en la mesa
    with en(-.22, .7855, 9.80, .04):
        caja(-.150, .004, 0, .302, .008, .43, (.10, .055, .035), TELA, .8, .003, 2); caja(.150, .004, 0, .302, .008, .43, (.10, .055, .035), TELA, .8, .003, 2)
        for s in (-1, 1):
            caja(s * .146, .013, 0, .284, .012, .41, (.72, .67, .55), GEN, .95, .003, 2)
            with en(s * .144, .0202, 0, 0, -pi / 2): hoja('pagI' if s < 0 else 'pagD', .284, .408, (.75, .70, .58), 5)
    # mate, termo, lápices, tuercas en una lata, reglas
    with en(-.80, .783, 9.70): torno([(0, 0), (.026, 0), (.042, .02), (.05, .05), (.046, .085), (.036, .10), (.033, .10), (.036, .088), (0, .084)], (.20, .10, .045), MADERA, .35, 20, dens=2); torno([(.037, .098), (.039, .104), (.034, .106)], ACERO, METAL, .3, 20); cil((.005, .07, 0), (.075, .175, .01), .0035, ACERO, METAL, .25, 7)
    with en(-1.0, .783, 9.52): torno([(0, 0), (.052, 0), (.055, .01), (.055, .225), (.04, .25), (.04, .262), (.044, .262), (.044, .32), (.036, .327), (0, .327)], (.055, .13, .16), METAL, .4, 24, dens=1.6)
    with en(.25, .783  , 9.44): torno([(.036, .10), (.036, 0), (0, 0)][::-1], (.4, .09, .05), METAL, .5, 18, dens=1.6); torno([(0, .01), (.034, .01), (.034, .10)], (.3, .3, .3), METAL, .5, 18)
    for i, c in enumerate([(.55, .05, .03), (.62, .42, .05), (.10, .12, .10), (.05, .13, .3)]): a = i * 1.9; cil((.25 + .012 * cos(a), .80  , 9.44 + .012 * sen(a)), (.25 + .035 * cos(a), .955 + .01 * i  , 9.44 + .035 * sen(a)), .0038, c, GEN, .5, 6)
    cil((-.02, .7885, 9.94), (.14, .7885, 9.985), .0040, (.62, .42, .05), GEN, .5, 6)
    # lámpara de brazo
    with en(-1.22, .783, 9.50, .25):
        torno([(0, 0), (.085, 0), (.085, .015), (.02, .03), (0, .03)], VERDE, METAL, .4, 22); cano([(0, .02, 0), (0, .27, 0), (.02, .38, .01), (.08, .45, .03), (.15, .46, .05)], .008, ACERO, METAL, .4, 8)
        with en(.185, .44, .06, 0, -.15, .30): torno([(.02, .05), (.035, .03), (.095, -.055), (.09, -.055), (.03, .025), (0, .03)], VERDE, METAL, .4, 24, dens=1.5); torno([(0, .02), (.02, .0), (.025, -.025), (0, -.045)], (1, .8, .5), FOCO, .5, 12); LUCES2.append(tuple(loc([(0, -.05, 0)])[0]))
LUCES2 = []

def mapa():
    with en(-3.55, 0, 5.0, .42):
        for s in (-1, 1): caja(s * .97, 1.05, -.02, .06, 2.1, .05, MAD1, MADERA, .75); caja(s * .97, .04, .05, .07, .06, .75, MAD1, MADERA, .75); cil((s * .97, .1, -.35), (s * .97, 1.2, -.05), .018, MAD1, MADERA, .8, 6)
        caja(0, 1.46, 0, 1.92, 1.22, .03, (.36, .22, .12), TELA, .95, .004, 1.3)
        for y in (.84, 2.08): caja(0, y, .012, 2.0, .05, .05, MAD1, MADERA, .7)
        with en(0, 1.46, .019): hoja('mapa', 1.80, 1.12, (.66, .60, .46), 3)
def pizarra():
    with en(2.05, 0, 3.3, -.16, -.10):
        for s in (-1, 1): caja(s * .62, .95, 0, .05, 1.9, .035, MAD2, MADERA, .75)
        for y in (.72, 1.78): caja(0, y, 0, 1.29, .05, .04, MAD2, MADERA, .75)
        caja(0, 1.25, -.004, 1.2, 1.02, .02, (.05, .07, .055), GEN, .9); caja(0, .752, .035, 1.2, .015, .06, MAD2, MADERA, .8)
        with en(0, 1.25, .0075): hoja('pizarra', 1.18, 1.0, (.06, .08, .065), 3)
        for i, c in enumerate(((.8, .8, .78), (.8, .6, .2))): caja(-.4 + i * .1, .765, .035, .06, .011, .011, c, GEN, .95, .003)
        caja(.42, .775, .035, .12, .03, .045, MAD3, TELA, .95)
    with en(2.05, 0, 3.3, -.16): cil((0, 1.7, -.2), (0, .02, -.75), .022, MAD2, MADERA, .8, 6)

def banco():
    # banco de trabajo con tablero de herramientas; frente hacia la cámara
    with en(4.45, 0, 4.75, -.52):
        for i in range(4): caja(0, .90, -.30 + i * .2, 2.5, .055, .194, tuple(np.array(MAD1) * (.8 + .35 * rnd.random())), MADERA, .7, .006, 1.8)
        for a in (-1, 1):
            for b in (-1, 1): caja(a * 1.15, .44, b * .32, .10, .87, .10, MAD1, MADERA, .8)
        caja(0, .22, 0, 2.3, .035, .62, MAD1, MADERA, .85)
        for i in range(3):
            caja(.72, .76 - i * .0, 0, .001, .001, .001, MAD1, MADERA) if i else None
        caja(.75, .66, .02, .70, .42, .62, (.17, .22, .15), METAL, .6)
        for i in range(3): caja(.75, .53 + i * .13, .335, .64, .115, .02, (.19, .25, .17), METAL, .55); caja(.75, .54 + i * .13, .352, .12, .018, .02, ACERO, METAL, .4)
        caja(0, 1.60, -.41, 2.5, 1.22, .025, (.46, .43, .33), GEN, .85, .004, 1.6)  # tablero
        for x in (-1.15, 1.15): caja(x, 1.1, -.43, .06, 2.2, .04, MAD1, MADERA, .8)
        caja(0, 2.225, -.40, 2.56, .04, .06, MAD1, MADERA, .8)
        z = -.385
        for i in range(7):  # llaves de boca, de mayor a menor, con su sombra pintada
            L = .30 - i * .024; x = -1.08 + i * .095; y = 1.95
            caja(x + .012, y - L / 2, z - .0085, .034, L, .002, (.10, .10, .09), GEN, .9, .0005); caja(x, y - L / 2, z, .016 - i * .001, L - .05, .007, ACERO, METAL, .35, .002)
            for s in (0, 1): torno([(.011, -.004), (.021 - i * .0012, -.004), (.021 - i * .0012, .004), (.011, .004)], ACERO, METAL, .35, 12, (x, y - s * L, z), 'z')
        for x, y, r in ((-.32, 1.93, 0), (-.12, 1.93, .06)): # martillos
            with en(x, y, z, 0, 0, r): caja(0, -.16, 0, .024, .32, .018, MAD2, MADERA, .6); caja(0, .015, .004, .115, .032, .032, (.12, .12, .125), METAL, .4, .006)
        with en(.35, 1.88, z): caja(-.02, 0, 0, .46, .10, .004, ACERO, METAL, .35, .001); caja(.26, .0, .005, .10, .13, .022, MAD3, MADERA, .5)  # serrucho
        for i in range(5): cil((.70 + i * .075, 1.99, z), (.70 + i * .075, 1.88, z), .013, [(.5, .06, .03), AMAR, (.5, .06, .03), (.05, .05, .05), AMAR][i], GEN, .4, 10, .010); cil((.70 + i * .075, 1.88, z), (.70 + i * .075, 1.74 - i * .01, z), .0035, ACERO, METAL, .3, 6)
        cano([(-1.0 + .13 * cos(a), 1.40 + .13 * sen(a), z + .006 * sen(3 * a)) for a in np.linspace(0, 12.5, 60)], .009, NEGRO, GEN, .8, 6, dens=.6)  # rollo de cable
        torno([(.05, -.01), (.13, -.01), (.13, .01), (.05, .01)], (.30, .30, .31), METAL, .45, 24, (-.62, 1.42, z), 'z'); torno([(.03, -.006), (.09, -.006), (.09, .006), (.03, .006)], LATON, METAL, .35, 20, (-.40, 1.46, z), 'z')
        caja(.62, 1.30, -.31, 1.1, .025, .17, MAD1, MADERA, .8)  # estante con frascos
        for i in range(6): torno([(0, 0), (.036, 0), (.038, .01), (.038, .085), (.03, .1), (.03, .112), (0, .112)], [(.35, .30, .2), (.2, .2, .2), (.5, .4, .2), (.25, .28, .3), (.4, .12, .06), (.3, .3, .28)][i], GEN, .25, 14, (.18 + i * .12, 1.313, -.31))
        # morsa
        with en(-.95, .928, .20): caja(0, .02, 0, .14, .04, .2, (.10, .16, .2), METAL, .5); caja(0, .10, -.04, .13, .13, .07, (.10, .16, .2), METAL, .5, .012); caja(0, .10, .07, .13, .13, .05, (.10, .16, .2), METAL, .5, .012); cil((0, .08, .08), (0, .08, .22), .014, ACERO, METAL, .3, 8); cil((-.09, .08, .20), (.09, .08, .20), .007, ACERO, METAL, .3, 6)
        for i in range(6):  # tachos de pintura
            x = -.62 + i * .175; torno([(0, 0), (.066, 0), (.069, .004), (.066, .008), (.066, .118), (.070, .122), (.066, .127), (.060, .127), (.060, .112)], ACERO, METAL, .4, 26, (x, .928, .13), dens=1.8); torno([(.060, .112), (0, .113)], (.6, .6, .6), POTE, .15, 26, (x, .928, .13), dens=1.8); HOJAS['pote%d' % i] = [loc([(x, .928 + .06, .13)])[0].tolist()]
        caja(.52, .945, .12, .20, .03, .03, MAD2, MADERA, .7); caja(.63, .943, .12, .055, .012, .06, NEGRO, TELA, .95)
        # surtidor de mano sobre un tambor: la nafta
        lampara(-.15, 2.42, .12, 7.0)
    with en(5.95, 0, 6.05, -.3): torno([(0, .0), (.26, 0), (.265, .02), (.265, .55), (.27, .57), (.26, .585), (0, .575)], (.40, .06, .03), METAL, .5, 26, dens=1.3); cil((0, .57, 0), (0, 1.02, 0), .028, ACERO, METAL, .4, 10); caja(0, 1.05, 0, .13, .16, .10, (.5, .36, .05), METAL, .45, .012, 1.4); HOJAS['bomba'] = [loc([(0, 1.05, 0)])[0].tolist()]; cano([(.06, 1.02, 0), (.17, 1.0, .02), (.22, .8, .05), (.25, .5, .10), (.30, .2, .16), (.33, .02, .2), (.2, .02, .42), (-.1, .02, .45)], .013, NEGRO, GEN, .7, 7)

def cosas():
    # alrededor del avión y contra las paredes
    for x, z, c, a in ((-9.6, -6.6, ROJO, 0), (-10.3, -6.4, VERDE, 1), (-9.95, -5.9, (.05, .12, .2), 2), (-11.4, -2.6, VERDE, 0)): tambor(x, z, c, 0, a)
    tambor(-9.95, -6.35, AMAR, .885, .4)
    cajon(8.7, 0, -6.4, 1.5, .9, 1.1, .15); cajon(8.5, .92, -6.45, .9, .6, .7, -.2, MAD1); cajon(10.4, 0, -6.1, 1.0, .7, .9, -.1); cajon(-7.9, 0, 3.2, 1.1, .7, .8, .5); cajon(-8.0, .72, 3.25, .7, .45, .5, .2, MAD1)
    rueda_(-6.9, .40, 4.9, .40, .24, .7, .0); rueda_(-7.35, .15, 5.6, .38, .22, 0, pi / 2)
    # escalera tijera al lado de la cabina
    with en(-1.9, 0, -3.4, .5):
        for s in (-.28, .28):
            cil((s, 0, .45), (s * .8, 2.0, 0), .024, AMAR, METAL, .6, 7); cil((s, 0, -.45), (s * .8, 2.0, -.03), .02, AMAR, METAL, .6, 7)
        for i in range(6): y = .3 + i * .3; caja(0, y, .45 * (1 - y / 2), .54 - .05 * i / 3, .03, .09, AMAR, METAL, .6)
        caja(0, 2.0, 0, .5, .03, .28, AMAR, METAL, .6)
    # caballetes de motor con una lona encima
    with en(7.2, 0, -1.8, .4):
        n, m = 26, 18; v = []
        for j in range(m + 1):
            for i in range(n + 1):
                u, w = i / n * 2 - 1, j / m * 2 - 1; r = max(abs(u) ** 1.0, abs(w) ** 1.0); h = .30 + 1.05 * (1 - max(0, (r - .45) / .55) ** 1.6) + .12 * cos(u * 5) * (r < .7) + .05 * sen(u * 17 + w * 9) * r + .03 * sen(w * 23) * r; v.append((u * (1.25 + .1 * sen(w * 9)), max(.02, h), w * (.75 + .07 * sen(u * 11))))
        pieza(v, [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(m) for i in range(n)], LONA, TELA, .95, 1.2)
        for a in (-.8, .8):
            for b in (-.4, .4): cil((a, 0, b), (a * .8, .6, b * .8), .035, (.35, .08, .04), METAL, .6, 7)
    # bandeja de aceite, calzas, criquet
    caja(2.0, .035, -.2, .8, .05, .6, (.16, .16, .17), METAL, .5)
    # bicicleta contra una columna
    with en(-10.6, 0, 1.2, .10, 0, .0):
        for x in (-.53, .53): torno([(.325, -.018), (.345, -.012), (.345, .012), (.325, .018)], NEGRO, GEN, .8, 34, (x, .35, 0), 'z', .6); torno([(.312, -.012), (.326, -.012), (.326, .012), (.312, .012)], ACERO, METAL, .35, 34, (x, .35, 0), 'z', .6); [cil((x, .35, 0), (x + .315 * cos(a), .35 + .315 * sen(a), 0), .0025, ACERO, METAL, .4, 3, dens=.2) for a in np.linspace(0, 2 * pi, 15)[:-1]]
        for a, b in (((-.53, .35), (-.10, .32)), ((-.10, .32), (-.22, .86)), ((-.53, .35), (-.20, .78)), ((-.20, .80), (.36, .82)), ((-.10, .32), (.38, .70)), ((.34, .92), (.53, .35))): cil((*a, 0), (*b, 0), .015, (.05, .16, .10), METAL, .4, 8)
        cano([(.30, .98, -.26), (.36, .98, -.18), (.35, .96, 0), (.36, .98, .18), (.30, .98, .26)], .011, ACERO, METAL, .3, 7); caja(-.24, .90, 0, .24, .05, .13, (.10, .05, .03), GEN, .7, .02); torno([(0, -.01), (.09, -.01), (.09, .01), (0, .01)], ACERO, METAL, .4, 20, (-.10, .32, .05), 'z')
    # pala de hélice y cartel contra la pared derecha; matafuego, escoba
    with en(11.6, 0, 2.6, -.8, -.12): caja(0, 1.5, 0, .30, 2.9, .05, (.05, .05, .055), GEN, .5, .02); caja(0, 2.9, 0, .28, .16, .052, AMAR, GEN, .5, .02)
    with en(-2.75, 0, 6.6): torno([(0, .02), (.075, .02), (.08, .05), (.08, .46), (.05, .54), (.025, .56), (.025, .6), (0, .6)], (.48, .03, .02), METAL, .35, 20, dens=1.4); cano([(.02, .58, 0), (.1, .57, 0), (.13, .45, .01), (.12, .2, .01)], .010, NEGRO, GEN, .7, 7)
    with en(-5.4, 0, -4.2, .3): caja(0, .42, 0, 1.3, .84, .55, VERDE, METAL, .55, .01); [caja(0, .16 + i * .24, .28, 1.2, .2, .02, (.20, .26, .16), METAL, .5) for i in range(3)]; caja(.2, .9, 0, .45, .13, .25, (.42, .05, .03), METAL, .5)
    lampara(-2.9, 3.5, 6.5, 8.2); lampara(2.5, 3.9, 5.3, 8.2); lampara(3.4, 4.6, -1.6, 8.2); lampara(-3.4, 4.6, -2.6, 8.2); lampara(.1, 2.9, 10.7, 8.2)

LUGAR = dict(x=-.35, z=-1.7, ry=-.46)  # dónde y hacia dónde está el avión (nariz a la derecha y hacia la cámara)
def armar():
    edificio(); escritorio(); mapa(); pizarra(); banco(); cosas()
    with en(LUGAR['x'], 0, LUGAR['z'], LUGAR['ry']):
        for z in (-1.8, 1.8):  # calzas en las ruedas
            for x in (-.20, .86): caja(x, .06, z, .12, .12, .34, AMAR, MADERA, .8)

def malla_blender(nombre, V, F):
    V = np.asarray(V, float); me = bpy.data.meshes.new(nombre); me.from_pydata([(x, -z, y) for x, y, z in V], [], F); me.update(); return me
mats = {}
def material(col, em=0):
    k = (tuple(np.round(col, 3)), em)
    if k in mats: return mats[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial')
    if em: s = n.new('ShaderNodeEmission'); s.inputs[0].default_value = (*col, 1); s.inputs[1].default_value = em
    else: s = n.new('ShaderNodeBsdfDiffuse'); s.inputs[0].default_value = (*col, 1)
    m.node_tree.links.new(s.outputs[0], o.inputs[0]); mats[k] = m; return m

def escena():
    armar(); obs = []; V = []; F = []; mat = []; por = []; base = 0; cols = []
    for i, (v, f, col, tipo, asp, dens) in enumerate(PIEZAS):
        V.append(np.asarray(v, float)); F += [[a + base for a in q] for q in f]; por += [i] * len(f); base += len(v)
    me = malla_blender('hangar', np.concatenate(V), F); ob = bpy.data.objects.new('hangar', me); esc.collection.objects.link(ob)
    idx = {}
    for i, p in enumerate(PIEZAS):
        c = (.75, .75, .75) if p[3] == VIDRIO else p[2]; m = material(c); 
        if m.name not in idx: idx[m.name] = len(me.materials); me.materials.append(m)
        mat.append(idx[m.name])
    por = np.array(por); me.polygons.foreach_set('material_index', np.array(mat)[por].astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(por), bool)); me.set_sharp_from_angle(angle=math.radians(38))
    a = np.load(AVION); P = np.array(a['P']).reshape(-1, 3); th = float(a['th']); P = np.stack([P[:, 0] * cos(th) - P[:, 1] * sen(th), P[:, 0] * sen(th) + P[:, 1] * cos(th) + float(a['y']), P[:, 2]], 1)
    PILA.append(M(0, LUGAR['ry'], 0, (LUGAR['x'], 0, LUGAR['z']))); P = loc(P); PILA.pop()
    av = bpy.data.objects.new('avion', malla_blender('avion', P, np.array(a['I']).reshape(-1, 3).tolist())); av.data.materials.append(material((.5, .5, .5))); esc.collection.objects.link(av)
    # campo de afuera
    g = bpy.data.objects.new('campo', malla_blender('campo', [(-300, -.02, -300), (300, -.02, -300), (300, -.02, Z0), (-300, -.02, Z0)], [[3, 2, 1, 0]])); g.data.materials.append(material((.16, .18, .08))); esc.collection.objects.link(g)
    return ob, por, av

def luces(cual):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    w = esc.world or bpy.data.worlds.new('w'); esc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1. if 'cielo' in cual else 0.
    out = w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    if 'sol' in cual:
        l = bpy.data.lights.new('sol', 'SUN'); l.energy = 3.; l.angle = .012; o = bpy.data.objects.new('sol', l); esc.collection.objects.link(o)
        import mathutils; d = mathutils.Vector((1., .34, -.62)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()  # entra por las ventanas de la izquierda
    if 'lamparas' in cual:
        for p, e, r in [(p, 95., .05) for p in LUCES] + [(p, 5., .025) for p in LUCES2]:
            l = bpy.data.lights.new('l', 'SPOT'); l.energy = e; l.spot_size = 2.5; l.spot_blend = .6; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (p[0], -p[2], p[1]); esc.collection.objects.link(o)

esc.render.engine = 'CYCLES'; esc.cycles.device = 'CPU'; esc.cycles.max_bounces = 6; esc.cycles.diffuse_bounces = 6; esc.view_settings.view_transform = 'Standard'
def desplegar(ob, por):
    """UV de luz: cada cara con su lugar, más grande donde se mira de cerca."""
    me = ob.data; bpy.context.view_layer.objects.active = ob; ob.select_set(True); me.uv_layers.new(name='luz'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0, area_weight=0., correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    n = len(me.loops); uv = np.zeros(n * 2); me.uv_layers['luz'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); tot = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_total', tot); pl = np.repeat(np.arange(len(tot)), tot); dens = np.array([p[5] for p in PIEZAS])[por][pl]
    uv *= np.sqrt(dens)[:, None] * 0 + dens[:, None]; me.uv_layers['luz'].data.foreach_set('uv', uv.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0022, margin_method='FRACTION', rotate=True, scale=True, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers['luz'].data.foreach_get('uv', (u := np.zeros(n * 2))); return u.reshape(-1, 2), pl

def exportar(ob, por, uv, pl):
    me = ob.data; n = len(me.loops); vi = np.zeros(n, int); me.loops.foreach_get('vertex_index', vi); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[:, [0, 2, 1]] * (1, 1, -1)
    no = np.zeros(n * 3); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)[:, [0, 2, 1]] * (1, 1, -1); pz = por[pl]; tipo = np.array([p[3] for p in PIEZAS])[pz]
    lo, hi = co.min(0), co.max(0); T = np.zeros(len(me.loop_triangles) * 3 if len(me.loop_triangles) else 0, int); me.calc_loop_triangles(); T = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', T); T = T[np.repeat(tipo[T[::3]] != -1, 3)]
    # del espacio espejado (x, z, -y) al del juego no cambia el sentido de las caras: es una rotación
    q = lambda a, m: np.round(np.clip(a, 0, 1) * m)
    C = np.array([p[2] for p in PIEZAS])[pz]; A = np.array([p[4] for p in PIEZAS])[pz]
    fila = np.concatenate([q((co[vi] - lo) / (hi - lo), 65535), tipo[:, None], np.round(no * 127), np.round(A * 127)[:, None], q(np.sqrt(C), 255), q(uv, 65535)], 1).astype(int)
    u, inv = np.unique(fila[T], axis=0, return_inverse=True); inv = inv.ravel(); print('vertices', len(u), 'triangulos', len(inv) // 3)
    hojas = {}
    for k, v in HOJAS.items():
        if len(v) == 1: hojas[k] = {'p': np.round(v[0], 4).tolist()}; continue
        i = [j for j, p in enumerate(PIEZAS) if p[3] == -1 and np.allclose(np.asarray(p[0]), v, atol=1e-6)][0]; l = np.where(pz == i)[0]; m = {int(vi[j]): uv[j] for j in l}; base = min(m); hojas[k] = {'v': np.round(v, 4).tolist(), 'luz': [np.round(m[base + j], 5).tolist() for j in range(4)]}
    cab = json.dumps(dict(n=len(u), t=len(inv), lo=lo.tolist(), hi=hi.tolist(), ancho=4 if len(u) > 65535 else 2, hojas=hojas, avion=LUGAR, lamparas=np.round(LUCES + LUCES2, 3).tolist(), porton=[9.6, 6.0, Z0])).encode(); cab += b' ' * (-len(cab) % 4)
    with open(os.path.join(R, 'hangar.bin'), 'wb') as f:
        f.write(struct.pack('<I', len(cab))); f.write(cab); f.write(u[:, :4].astype('<u2').tobytes()); f.write(u[:, 4:8].astype('i1').tobytes()); f.write(np.concatenate([u[:, 8:11], u[:, :1] * 0 + 255], 1).astype('u1').tobytes()); f.write(u[:, 11:13].astype('<u2').tobytes()); f.write(inv.astype('<u4' if len(u) > 65535 else '<u2').tobytes())
    import base64, json  # en texto: así viaja igual que el resto de los archivos del juego
    crudo = os.path.join(R, 'hangar.bin'); b = open(crudo, 'rb').read(); os.remove(crudo)
    with open(os.path.join(R, 'hangar.json'), 'w') as f: json.dump({'mallas': base64.b64encode(b).decode()}, f)
    print('hangar.json', len(b) // 1024, 'KB')

def hornear(muestras, lado):
    from PIL import Image; from scipy import ndimage as nd; import time
    ob, por, av = escena(); uv, pl = desplegar(ob, por); exportar(ob, por, uv, pl)
    im = bpy.data.images.new('luz', lado, lado, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'
    for m in ob.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
    for o in bpy.data.objects: o.select_set(o == ob)
    esc.cycles.samples = muestras; esc.cycles.use_adaptive_sampling = False; b = esc.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.margin = 6; b.margin_type = 'EXTEND'; topes = {}
    for k in ('cielo', 'sol', 'lamparas'):
        t = time.time(); luces((k,)); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, save_mode='INTERNAL'); d = np.empty(lado * lado * 4, np.float32); im.pixels.foreach_get(d); a = d.reshape(lado, lado, 4)[..., 0]; llena = (a > 0).astype(np.float32)
        s = nd.gaussian_filter(a, .8) / np.maximum(nd.gaussian_filter(llena, .8), 1e-3); s = np.where(llena > 0, s, 0); tope = float(np.percentile(s[llena > 0], 99.7)) if k != 'sol' else float(s.max()); topes[k] = tope
        Image.fromarray((np.sqrt(np.clip(s / tope, 0, 1)) * 255 + .5).astype(np.uint8)[::-1]).save(os.path.join(R, 'hangar-%s.webp' % k), quality=84, method=6); print(k, 'tope', round(tope, 3), 'seg', round(time.time() - t), os.path.getsize(os.path.join(R, 'hangar-%s.webp' % k)) // 1024, 'KB', flush=True)
    print('TOPES', topes)

if __name__ == '__main__' and sys.argv[1] == 'hornear': hornear(int(sys.argv[2]) if len(sys.argv) > 2 else 96, int(sys.argv[3]) if len(sys.argv) > 3 else 1536)
if __name__ == '__main__' and sys.argv[1] == 'ver':
    ob, por, av = escena(); luces(('cielo', 'sol', 'lamparas')); c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); esc.collection.objects.link(co); esc.camera = co; p = [float(x) for x in sys.argv[3:9]]; import mathutils
    a, b = mathutils.Vector((p[0], -p[2], p[1])), mathutils.Vector((p[3], -p[5], p[4])); co.location = a; co.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(float(sys.argv[9]) if len(sys.argv) > 9 else 34); c.clip_start = .05
    esc.render.resolution_x, esc.render.resolution_y = 844, 390; esc.cycles.samples = 24; esc.cycles.use_denoising = True; esc.view_settings.exposure = .8; esc.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True); print('caras', sum(len(p[1]) for p in PIEZAS), 'vertices', len(ob.data.vertices))

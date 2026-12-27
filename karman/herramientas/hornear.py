#!/usr/bin/env python3
"""Genera todas las texturas del juego desde cero. Uso: python3 hornear.py [avion|ruido|nubes|arboles]"""
import sys, math, os
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'recursos')
rng = np.random.default_rng(51)

def guardar(nombre, arr, q=88, sin_perdida=False):
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8))
    im.save(os.path.join(SALIDA, nombre + '.webp'), quality=q, lossless=sin_perdida, method=6, exact=True)
    print(nombre, im.size, os.path.getsize(os.path.join(SALIDA, nombre + '.webp')) // 1024, 'KB')

def ruido_tile(n, celdas, semilla):
    """Ruido de gradiente 2D que se repite sin costuras."""
    r = np.random.default_rng(semilla); a = r.random((celdas, celdas)) * 2 * np.pi
    gx, gy = np.cos(a), np.sin(a)
    t = np.arange(n) * celdas / n; i = t.astype(int); f = t - i; u = f**3 * (f * (f * 6 - 15) + 10)
    X, Y = np.meshgrid(np.arange(n), np.arange(n))
    ix, iy, fx, fy, ux, uy = i[X], i[Y], f[X], f[Y], u[X], u[Y]
    g = lambda dx, dy: gx[(iy + dy) % celdas, (ix + dx) % celdas] * (fx - dx) + gy[(iy + dy) % celdas, (ix + dx) % celdas] * (fy - dy)
    return ((g(0, 0) * (1 - ux) + g(1, 0) * ux) * (1 - uy) + (g(0, 1) * (1 - ux) + g(1, 1) * ux) * uy) * 1.5

def fbm(n, c, oct, sem, gan=0.5, cresta=False):
    s = np.zeros((n, n)); a = 1; t = 0
    for o in range(oct):
        if c * 2**o > n // 2: break
        v = ruido_tile(n, c * 2**o, sem + o)
        s += a * ((1 - np.abs(v) * 1.6) if cresta else v); t += a; a *= gan
    return s / t

def norm01(a): return (a - a.min()) / (a.max() - a.min())
def normales(h, fuerza, envolver=True):
    m = 'wrap' if envolver else 'nearest'
    dx = nd.convolve1d(h, [0.5, 0, -0.5], axis=1, mode=m) * -fuerza; dy = nd.convolve1d(h, [0.5, 0, -0.5], axis=0, mode=m) * fuerza
    L = np.sqrt(dx**2 + dy**2 + 1); return np.stack([-dx / L * .5 + .5, -dy / L * .5 + .5, 1 / L * .5 + .5], -1)

# ------------------------------------------------------------------ avión
class Lamina:
    """Dibuja en metros sobre tres capas: color+metal, aspereza y relieve (con sobremuestreo)."""
    def __init__(s, w, h, metros_w, metros_h, ss=2):
        s.W, s.H, s.ss = w * ss, h * ss, ss; s.kx, s.ky = s.W / metros_w, s.H / metros_h
        s.col = Image.new('RGB', (s.W, s.H), (206, 208, 211)); s.met = Image.new('L', (s.W, s.H), 255)
        s.rug = Image.new('L', (s.W, s.H), 72); s.rel = Image.new('L', (s.W, s.H), 128)
    def px(s, pts): return [(x * s.kx, y * s.ky) for x, y in pts]
    def poli(s, pts, color, rug=70, metal=0):
        p = s.px(pts)
        ImageDraw.Draw(s.col).polygon(p, fill=color); ImageDraw.Draw(s.met).polygon(p, fill=metal); ImageDraw.Draw(s.rug).polygon(p, fill=rug)
    def linea(s, pts, ancho=0.006, prof=70, color=(96, 98, 102)):
        p = s.px(pts); a = max(1, int(ancho * s.kx))
        ImageDraw.Draw(s.rel).line(p, fill=prof, width=a + 1); ImageDraw.Draw(s.col).line(p, fill=color, width=a)
        ImageDraw.Draw(s.rug).line(p, fill=120, width=a)
    def remaches(s, a, b, paso=0.034, r=0.0052):
        d = math.hypot(b[0] - a[0], b[1] - a[1]); n = int(d / paso); D = ImageDraw.Draw(s.rel); C = ImageDraw.Draw(s.col)
        for i in range(n + 1):
            t = i / max(1, n); x, y = (a[0] + (b[0] - a[0]) * t) * s.kx, (a[1] + (b[1] - a[1]) * t) * s.ky; rr = r * s.kx
            D.ellipse([x - rr, y - rr, x + rr, y + rr], fill=100); C.ellipse([x - rr * .8, y - rr * .8, x + rr * .8, y + rr * .8], fill=(176, 178, 181))
    def chapa(s, x0, y0, x1, y1):
        """Cada chapa de aluminio pulido refleja apenas distinto."""
        k = rng.normal(0, 1); v = int(208 + k * 6); r = int(np.clip(70 + rng.normal(0, 12), 48, 100))
        q = [x0 * s.kx, y0 * s.ky, x1 * s.kx, y1 * s.ky]
        ImageDraw.Draw(s.col).rectangle(q, fill=(v, v + 1, v + 3)); ImageDraw.Draw(s.rug).rectangle(q, fill=r)

def fuente(px, estilo='Bold'):
    for f in (f'/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-{estilo}.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, px)
    return ImageFont.load_default(px)

ROJO, CREMA, OLIVA, NEGRO = (168, 26, 12), (236, 228, 206), (44, 47, 36), (18, 18, 20)
Y0F, Y1F = -1.25, 1.90

def lado_fuselaje(der):
    """Un costado: 10 m x 3,15 m. Coordenadas: s desde la nariz, y desde la línea de tracción."""
    L = Lamina(2048, 512, 10, Y1F - Y0F)
    P = (lambda s, y: (10 - s, Y1F - y)) if der else (lambda s, y: (s, Y1F - y))
    def rect(s0, y0, s1, y1):
        a, b = P(s0, y0), P(s1, y1); return min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])
    verticales = [0.62, 1.05, 1.62, 2.20, 2.76, 3.42, 4.15, 4.86, 5.62, 6.35, 7.05, 7.72, 8.42, 9.05, 9.4]
    horizontales = [-1.25, -0.62, -0.34, -0.02, 0.30, 0.52, 1.9]
    for a, b in zip(verticales, verticales[1:]):
        for c, d in zip(horizontales, horizontales[1:]): L.chapa(*rect(a, c, b, d))
    # Timón y cono de cola pintados
    L.poli([P(9.30, -0.2), P(9.30, 1.9), P(10, 1.9), P(10, -0.2)], ROJO, 66)
    # Banda de nariz roja con filete crema
    L.poli([P(0, -1.25), P(0, 1.9), P(1.05, 1.9), P(1.05, -1.25)], ROJO, 62)
    L.poli([P(1.05, -1.25), P(1.05, 1.9), P(1.13, 1.9), P(1.13, -1.25)], CREMA, 66)
    # Panel antirreflejo
    L.poli([P(0.62, 0.262), P(1.6, 0.395), P(2.8, 0.50), P(3.36, 0.545), P(3.36, 1.0), P(0.62, 1.0)], OLIVA, 205)
    for s in verticales[1:]: L.linea([P(s, -1.2), P(s, 0.75)])
    for y, a, b in [(-0.34, 1.05, 9.3), (-0.02, 2.76, 9.3), (0.30, 2.76, 8.4), (0.52, 3.42, 7.72), (-0.62, 1.05, 5.6)]: L.linea([P(a, y), P(b, y)])
    for s in verticales[4:-1]:
        for d in (-0.018, 0.018): L.remaches(P(s + d, -0.7), P(s + d, 0.6))
        L.remaches(P(s + 0.35, -0.7), P(s + 0.35, 0.6), 0.045)
    for y in (-0.34, -0.02, 0.30):
        for d in (-0.016, 0.016): L.remaches(P(2.78, y + d), P(9.2, y + d))
    # Capó: tapas y cierres
    for y in (0.40, 0.06, -0.20): L.linea([P(1.05, y), P(2.76, y)], 0.007)
    for s in np.arange(1.15, 2.75, 0.2):
        for y in (0.385, 0.045, -0.215):
            x, yy = P(s, y); ImageDraw.Draw(L.rel).ellipse([x*L.kx-5, yy*L.ky-5, x*L.kx+5, yy*L.ky+5], outline=70, width=2)
    # Carenado de los escapes
    L.poli([P(1.08, 0.165), P(1.08, 0.29), P(2.62, 0.29), P(2.70, 0.165)], (92, 84, 78), 130, 200)
    L.linea([P(1.08, 0.165), P(1.08, 0.29), P(2.62, 0.29), P(2.70, 0.165), P(1.08, 0.165)], 0.008)
    # Registros, tapa de radio, salida de aire
    for (a, b, c, d) in [(5.9, -0.2, 6.5, 0.2), (4.4, -0.55, 4.7, -0.4), (7.3, 0.05, 7.5, 0.2), (3.7, 0.05, 3.95, 0.24)]:
        L.linea([P(a, b), P(c, b), P(c, d), P(a, d), P(a, b)], 0.007)
        L.remaches(P(a + .02, b + .02), P(c - .02, b + .02), 0.05); L.remaches(P(a + .02, d - .02), P(c - .02, d - .02), 0.05)
    # Deriva
    for y in (0.75, 1.05, 1.38): L.linea([P(7.9, y), P(9.3, y)]); L.remaches(P(8.0, y + .015), P(9.28, y + .015), 0.04)
    L.linea([P(8.75, 0.5), P(9.0, 1.72)]); L.remaches(P(8.77, 0.5), P(9.02, 1.7), 0.04)
    for y in np.arange(0.1, 1.7, 0.16): L.linea([P(9.34, y), P(9.82, y)], 0.004, 112, (150, 22, 10))
    # Matrícula y nombre
    def texto(t, s, y, alto, color, ital=0, est='Bold'):
        f = fuente(int(alto * L.ky * 1.36), est); bb = f.getbbox(t); w, h = bb[2] - bb[0], bb[3] - bb[1]
        m = Image.new('L', (w + 40, h + 20), 0); ImageDraw.Draw(m).text((20 - bb[0], 10 - bb[1]), t, fill=255, font=f)
        m = m.resize((int(m.width * L.kx / L.ky), m.height), Image.LANCZOS)
        if ital: m = m.transform((m.width + int(m.height * ital), m.height), Image.AFFINE, (1, ital, -ital * m.height, 0, 1, 0), Image.BICUBIC)
        cx, cy = P(s, y); x, yy = int(cx * L.kx - m.width / 2), int(cy * L.ky - m.height / 2)
        L.col.paste(color, (x, yy), m); L.met.paste(0, (x, yy), m); L.rug.paste(80, (x, yy), m)
    texto('KR51', 6.62, 0.06, 0.38, NEGRO)
    texto('Pampero', 1.98, -0.10 if der else -0.10, 0.20, ROJO, 0.32, 'BoldOblique')
    # Escarapela propia: aro rojo, crema y punto
    x, y = P(5.32, 0.0)
    for r, c in ((0.27, ROJO), (0.205, CREMA), (0.09, ROJO)):
        b = [(x - r) * L.kx, (y - r) * L.ky, (x + r) * L.kx, (y + r) * L.ky]
        ImageDraw.Draw(L.col).ellipse(b, fill=c); ImageDraw.Draw(L.met).ellipse(b, fill=0); ImageDraw.Draw(L.rug).ellipse(b, fill=78)
    # Hollín de los escapes y suciedad, siguiendo el aire
    S, Y = np.meshgrid(np.linspace(0, 10, L.W) if not der else np.linspace(10, 0, L.W), np.linspace(Y1F, Y0F, L.H))
    n = nd.zoom(rng.random((40, 60)), (L.H / 40, L.W / 60), order=1)[:L.H, :L.W]
    veta = nd.zoom(rng.random((180, 10)), (L.H / 180, L.W / 10), order=1)[:L.H, :L.W]
    c = 0.205 - (S - 2.0).clip(0) * 0.035
    h = np.exp(-((Y - c) / (0.045 + (S - 1.1).clip(0) * 0.032))**2) * np.where(S > 1.15, np.exp(-(S - 1.15).clip(0) / 1.9), 0) * (0.55 + 0.7 * veta)
    grasa = np.exp(-((Y + 0.66) / 0.10)**2) * (S > 1.2) * (S < 4.2) * veta * 0.5
    return L, np.clip(h * 0.75 + grasa, 0, 0.85), n

def terminar(L, suc, n, ondas):
    ss = L.ss; red = lambda im: np.asarray(im.resize((L.W // ss, L.H // ss), Image.LANCZOS), float) / 255
    col, met, rug, rel = red(L.col), red(L.met), red(L.rug), red(L.rel)
    r = lambda a: nd.zoom(a, 1 / ss, order=1)[:L.H // ss, :L.W // ss]
    s, nn = r(suc)[..., None], r(n)
    col = col * (0.965 + 0.05 * nn[..., None]); col = col * (1 - s) + np.array([0.10, 0.085, 0.07]) * s
    met = met * (1 - s[..., 0] * 0.9); rug = np.clip(rug + (nn - 0.5) * 0.10 + s[..., 0] * 0.5, 0.12, 1)
    alto = rel * 2.4 + ondas
    return col, np.stack([np.ones_like(rug), rug, met], -1), alto

def avion():
    piezas = []
    for der in (True, False):
        L, suc, n = lado_fuselaje(der)
        on = nd.gaussian_filter(rng.random((512, 2048)), 14, mode='wrap'); on = (on - on.mean()) / on.std() * 0.07
        piezas.append(terminar(L, suc, n, on))
    col, rm, h = (np.concatenate([p[k] for p in piezas], 0) for k in range(3))
    guardar('p51-fuselaje', col, 90); guardar('p51-fuselaje-rm', rm, 85); guardar('p51-fuselaje-n', normales(h, 1.0, False), 90)
    # Ala: u = envergadura (0..5,7 m), v = cuerda 2,0..5,4; mitad de arriba extradós, mitad de abajo intradós
    piezas = []
    for arriba in (True, False):
        L = Lamina(2048, 512, 5.7, 3.4); P = lambda z, s: (z, s - 2.0)
        le = lambda z: 2.50 + 0.36 * z / 5.64; te = lambda z: 5.09 - 1.03 * z / 5.64
        zs = [0.0, 0.47, 1.1, 1.75, 2.45, 3.0, 3.7, 4.4, 5.18, 5.7]; fr = [0, 0.14, 0.38, 0.60, 0.755, 1.0]
        for a, b in zip(zs, zs[1:]):
            for f, g in zip(fr, fr[1:]):
                k = int(np.clip(208 + rng.normal(0, 6), 190, 225)); r = int(np.clip(76 + rng.normal(0, 12), 50, 110))
                q = L.px([P(a, le(a) + f * (te(a) - le(a)) - (0.4 if f == 0 else 0)), P(b, le(b) + f * (te(b) - le(b)) - (0.4 if f == 0 else 0)), P(b, le(b) + g * (te(b) - le(b)) + 0.02), P(a, le(a) + g * (te(a) - le(a)) + 0.02)])
                ImageDraw.Draw(L.col).polygon(q, fill=(k, k + 1, k + 3)); ImageDraw.Draw(L.rug).polygon(q, fill=r)
        for z in zs[1:-1]:
            L.linea([P(z, 2.0), P(z, te(z))], 0.005)
            for d in (-0.018, 0.018): L.remaches(P(z + d, le(z)), P(z + d, te(z)), 0.036, 0.0042)
        for f in fr[1:-1]:
            a, b = P(0.4, le(0.4) + f * (te(0.4) - le(0.4))), P(5.5, le(5.5) + f * (te(5.5) - le(5.5)))
            L.linea([a, b], 0.004)
            for d in (-0.02, 0.02): L.remaches((a[0], a[1] + d), (b[0], b[1] + d), 0.036, 0.0042)
        if arriba: # tapas de municiones y tanque
            L.linea([P(1.8, 3.0), P(2.6, 3.05), P(2.6, 3.5), P(1.8, 3.45), P(1.8, 3.0)], 0.006)
            x, y = P(1.35, 3.3); ImageDraw.Draw(L.rel).ellipse([(x-.07)*L.kx, (y-.07)*L.ky, (x+.07)*L.kx, (y+.07)*L.ky], outline=70, width=4)
            # franja de "no pisar" y pisadera negra junto al fuselaje
            L.poli([P(0.45, 3.0), P(0.80, 3.0), P(0.80, 4.95), P(0.45, 5.0)], NEGRO, 235)
        else:
            L.linea([P(0.95, 2.75), P(1.85, 2.72), P(1.9, 3.05), P(1.2, 3.3), P(0.95, 3.1), P(0.95, 2.75)], 0.01)
        L.poli([P(5.18, 2.0), P(5.7, 2.0), P(5.7, 5.4), P(5.18, 5.4)], ROJO, 66) ; L.poli([P(5.11, 2.0), P(5.18, 2.0), P(5.18, 5.4), P(5.11, 5.4)], CREMA, 66)
        veta = nd.zoom(rng.random((8, 300)), (L.H / 8, L.W / 300), order=1)[:L.H, :L.W]
        Z, S = np.meshgrid(np.linspace(0, 5.7, L.W), np.linspace(2, 5.4, L.H))
        suc = np.zeros_like(Z)
        for zg in (1.98, 2.18, 2.38): suc += np.exp(-((Z - zg) / 0.05)**2) * np.exp(-(S - 2.6).clip(0) / 0.5) * (0.3 if arriba else 0.6)
        suc += veta**4 * 0.16 * (S > 3)
        n = nd.zoom(rng.random((40, 60)), (L.H / 40, L.W / 60), order=1)[:L.H, :L.W]
        on = nd.gaussian_filter(rng.random((512, 2048)), 14, mode='wrap'); on = (on - on.mean()) / on.std() * 0.07
        piezas.append(terminar(L, np.clip(suc, 0, .7), n, on))
    col, rm, h = (np.concatenate([p[k] for p in piezas], 0) for k in range(3))
    guardar('p51-ala', col, 90); guardar('p51-ala-rm', rm, 85); guardar('p51-ala-n', normales(h, 1.0, False), 90)

# ------------------------------------------------------------------ ruidos y relieves que se repiten
def ruidos():
    n = 512
    r = norm01(fbm(n, 4, 7, 10)); g = norm01(fbm(n, 24, 4, 40, 0.6)); b = norm01(fbm(n, 5, 6, 80, 0.55, True))
    a = nd.gaussian_filter(rng.random((n, n)), 0.7, mode='wrap'); a = norm01(a)
    guardar('ruido', np.stack([r, g, b], -1), 92)
    guardar('grano', np.stack([a, norm01(nd.gaussian_filter(rng.random((n, n)), 1.6, mode='wrap')), norm01(fbm(n, 48, 3, 7, .7))], -1), 90)
    # Relieve de montaña con cárcavas: crestas + erosión simple por derrame
    h = fbm(n, 3, 7, 200, 0.52, True)
    for _ in range(3):
        gx, gy = nd.sobel(h, 1, mode='wrap'), nd.sobel(h, 0, mode='wrap'); p = np.hypot(gx, gy); h = h - 0.10 * nd.gaussian_filter(p, 1.5, mode='wrap')
    guardar('montana-n', normales(norm01(h) * 60, 1.0), 92)
    # Agua: suma de olas en muchas direcciones, espectro con más energía a favor del viento
    X, Y = np.meshgrid(np.arange(n), np.arange(n)); h = np.zeros((n, n))
    for i in range(240):
        k = 3 + 60 * rng.random()**1.6; ang = rng.normal(0, 0.75); kx, ky = round(k * math.cos(ang)), round(k * math.sin(ang))
        if kx == ky == 0: continue
        h += np.sin(2 * np.pi * (kx * X + ky * Y) / n + rng.random() * 6.28) / (math.hypot(kx, ky)**1.25)
    guardar('agua-n', normales(h * 5.0, 1.0), 92)

# ------------------------------------------------------------------ nubes
def ruido3(sh, celdas, sem):
    r = np.random.default_rng(sem); c = [celdas * s // max(sh) + 2 for s in sh]
    g = r.random([k + 3 for k in c]); return nd.zoom(g, [(s) / (k + 3) * 1.0 for s, k in zip(sh, c)], order=3)[:sh[0], :sh[1], :sh[2]]
def nube(sem, ancho, alto_rel, W=768, H=384):
    """Cúmulo por integración de volumen. Devuelve luz desde la izquierda, desde la derecha, desde arriba y opacidad:
    con esas tres el juego lo puede iluminar a cualquier hora."""
    nx, ny, nz = 384, 192, 112
    r = np.random.default_rng(sem)
    x = np.linspace(-1, 1, nx, dtype=np.float32)[:, None, None]; y = np.linspace(0, 1, ny, dtype=np.float32)[None, :, None]; z = np.linspace(-0.6, 0.6, nz, dtype=np.float32)[None, None, :]
    s = (nx, ny, nz); w = [(ruido3(s, c, sem * 31 + c) - .5).astype(np.float32) for c in (6, 7)]; xw = x + w[0] * .16; yw = y + w[1] * .09
    d = np.full(s, -1.0, np.float32); torres = [(r.uniform(-.62, .62) * ancho, r.uniform(.5, 1)) for _ in range(4)]; bolas = []
    for i in range(16): # base ancha y pareja
        px = np.clip(r.normal(0, ancho * .42), -.74, .74); bolas.append((px, .15 + .05 * r.random(), r.normal(0, .16), r.uniform(.13, .22)))
    for tx, f in torres: # torres que hierven hacia arriba
        n = 9; cx = tx
        for i in range(n): u = i / n; cx += r.normal(0, .035); bolas.append((np.clip(cx, -.76, .76), .16 + alto_rel * f * u, r.normal(0, .10), (.19 - .09 * u) * r.uniform(.8, 1.2)))
    for px, py, pz, ra in list(bolas): # y brotes chicos en la superficie
        for _ in range(3): v = r.normal(size=3); v[1] = abs(v[1]); v /= np.linalg.norm(v); q = ra * r.uniform(.28, .5); bolas.append((px + v[0] * ra * .5, py + v[1] * ra * .95, pz + v[2] * ra * .5, q))
    for px, py, pz, ra in bolas:
        if abs(px) + ra > .93: continue
        i0, i1 = [int(np.clip((v + 1) / 2 * nx, 0, nx)) for v in (px - ra * 1.6 - .1, px + ra * 1.6 + .1)]
        d[i0:i1] = np.maximum(d[i0:i1], 1 - np.sqrt((xw[i0:i1] - px)**2 + ((yw[i0:i1] - py))**2 + (z - pz)**2) / ra)
    k = np.zeros(s, np.float32); a = 1
    for o, c in enumerate((12, 25, 52, 105)): v = ruido3(s, c, sem * 10 + o).astype(np.float32); k += a * (1 - np.abs(v - .5) * 2.6); a *= .62
    k = (k - k.mean()) / k.std(); d = d * 1.25 + k * .23 + .02
    piso = .095 + .03 * w[0][:, :1, :]; d = np.clip(d * 3.2, 0, 1) * np.clip((y - piso) / .07, 0, 1); d *= np.clip((1 - np.abs(x)) / .08, 0, 1) * np.clip((1 - y) / .06, 0, 1)
    d = d.astype(np.float32); c = d[::2, ::2, ::2]; esc = [nx / 4, ny / 2, nz / 2.4] # a mitad de tamaño para las sombras
    def sombra(sol):
        v = np.array(sol) / np.linalg.norm(sol); px = v * np.array(esc) / max(esc); px = px / np.linalg.norm(px); tau = np.zeros(c.shape, np.float32); L = 0
        for i in range(13): p = 1.4 * 1.22**i; L += p; tau += nd.shift(c, -px * (L - p / 2), order=1, mode='constant', prefilter=False) * p
        t = nd.zoom(tau, 2, order=1)[:nx, :ny, :nz]; return np.exp(-t * .42) * .66 + np.exp(-t * .09) * .34
    izq, der = sombra([-.70, .42, .58]), sombra([.70, .42, .58]); arr = np.cumsum(d[:, ::-1, :], 1)[:, ::-1, :]; cielo = np.exp(-arr * .035) * .70 + .30 * (.30 + .70 * y)
    T = np.ones((nx, ny)); S = [np.zeros((nx, ny)) for _ in range(3)]
    for i in range(nz - 1, -1, -1):
        al = 1 - np.exp(-d[:, :, i] * .42); q = T * al
        for j, m in enumerate((izq, der, cielo)): S[j] += q * m[:, :, i]
        T *= 1 - al
    op = 1 - T; e = np.maximum(op, 1e-3); f = lambda m: nd.zoom(m.T[::-1], (H / ny, W / nx), order=1)
    return np.stack([f(S[0] / e), f(S[1] / e), f(S[2] / e), f(op)], -1)
def _nube(a): return nube(*a)
def nubes():
    from multiprocessing import Pool
    A = np.zeros((1536, 1536, 4))
    conf = [(3, 1.0, .42), (8, .8, .60), (15, 1.15, .24), (21, .6, .66), (34, 1.2, .16), (47, .95, .50), (52, .45, .34), (66, 1.1, .32)]
    with Pool(4) as P: L = P.map(_nube, conf)
    for i, n in enumerate(L): y, x = (i // 2) * 384, (i % 2) * 768; A[y:y + 384, x:x + 768] = n
    m = A[..., 3] < .02
    for c in (0, 1, 2): v = A[..., c]; v[m] = v[~m].mean()
    guardar('nubes', A, 84)

# ------------------------------------------------------------------ piso
def piso():
    """16 m de estepa vista de arriba: matas de coirón con su relieve, canto rodado y tierra. RG = inclinación, B = tono, A = cuánta planta hay."""
    n = 1024; r = np.random.default_rng(77); h = np.zeros((n, n)); tono = np.full((n, n), .42); planta = np.zeros((n, n)); Y, X = np.mgrid[0:n, 0:n]
    def pegar(cx, cy, ra, f):
        q = int(ra * 1.3) + 2; ys = np.arange(int(cy) - q, int(cy) + q) ; xs = np.arange(int(cx) - q, int(cx) + q); dy, dx = np.meshgrid(ys - cy, xs - cx, indexing='ij'); f(np.ix_(ys % n, xs % n), dx, dy, np.hypot(dx, dy) / ra)
    base = fbm(n, 6, 7, 611, .6); fino = norm01(nd.gaussian_filter(r.random((n, n)), .8, mode='wrap')); h += base * 5 + fino * .8; tono += base * .30 + (fino - .5) * .34
    for _ in range(5200): # piedras
        ra = 1.2 + 5.5 * r.random()**5; t = r.uniform(.40, .95)
        def f(ix, dx, dy, d, ra=ra, t=t): m = d < 1; h[ix] = np.where(m, h[ix] + ra * .8 * np.sqrt(np.clip(1 - d * d, 0, 1)), h[ix]); tono[ix] = np.where(m, t * (.75 + .25 * (1 - d)), tono[ix] * np.where(d < 1.25, .8, 1))
        pegar(r.random() * n, r.random() * n, ra, f)
    dens = norm01(fbm(n, 4, 4, 91)); k = 0
    while k < 560: # matas
        cx, cy = r.random(2) * n
        if dens[int(cy), int(cx)] < r.random() * .85: continue
        k += 1; ra = 9 + 30 * r.random()**1.7; fa = r.random() * 6.28; nr = r.integers(17, 41); t = r.uniform(.55, 1)
        def f(ix, dx, dy, d, ra=ra, fa=fa, nr=nr, t=t):
            a = np.arctan2(dy, dx); br = .5 + .5 * np.sin(a * nr * 2 + fa + 5 * np.sin(a * 3 + fa) + 3 * np.sin(a * 11 + d * 9) + d * 4); borde = .84 + .07 * np.sin(a * 5 + fa) + .05 * np.sin(a * 13 + fa * 3) + .16 * br; m = np.clip((borde - d) * 4, 0, 1); al = np.sqrt(np.clip(1 - (d / 1.05)**2, 0, 1)) * ra * .75
            h[ix] = h[ix] * (1 - m) + (al + br * 3.2 * d) * m + h[ix] * m * .3; tono[ix] = tono[ix] * (1 - m) * np.where(d < 1.25, .55 + .45 * np.clip((d - .8) / .45, 0, 1), 1) + m * t * (.42 + .30 * (1 - d) + .42 * br * (.3 + d)); planta[ix] = np.maximum(planta[ix], m)
        pegar(cx, cy, ra, f)
    nm = normales(h, .34); guardar('piso', np.stack([nm[..., 0], nm[..., 1], np.clip(tono, 0, 1), .25 + .75 * planta], -1), 90)

# ------------------------------------------------------------------ árboles
def _celda(n, dibujar, sem):
    r = np.random.default_rng(sem); S = 3; im = Image.new('RGBA', (n * S, n * S), (0, 0, 0, 0)); dibujar(ImageDraw.Draw(im), n * S, r)
    return np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255
def _relleno(A, k=5):
    a = A[..., 3:]; suave = A[..., :3] * a; peso = a.copy()
    for g in (2, 5, 14): suave = suave + nd.gaussian_filter(A[..., :3] * a, (g, g, 0)) * .02; peso = peso + nd.gaussian_filter(a, (g, g, 0)) * .02
    A[..., :3] = suave / np.maximum(peso, 1e-5); return A
def _c(col, v): return tuple(int(np.clip(k * v, 0, 1) * 255) for k in col) + (255,)
def hoja_ovalada(D, x, y, l, an, ang, col):
    p = [];
    for t in np.linspace(0, 1, 9): p.append((t, math.sin(math.pi * t**.8) * an))
    p += [(t, -w) for t, w in reversed(p)]; c, s = math.cos(ang), math.sin(ang)
    D.polygon([(x + (t * c - w * s) * l, y + (t * s + w * c) * l) for t, w in p], fill=col)
def rama_hojas(base, largo_hoja, gordo, por_rama, ramas):
    def f(D, n, r):
        for k in range(ramas):
            ang = -math.pi / 2 + (k - (ramas - 1) / 2) * (2.3 / ramas) + r.normal(0, .12); x, y = n * .5, n * .93; L = n * r.uniform(.62, .86); q = []
            for i in range(24): x += math.cos(ang) * L / 24; y += math.sin(ang) * L / 24; ang += r.normal(0, .055); q.append((x, y, ang))
            D.line([(n * .5, n * .93)] + [(a, b) for a, b, _ in q], fill=(74, 60, 46, 255), width=max(2, int(n * .006)))
            for i in range(por_rama):
                j = int(r.uniform(3, 24)); a, b, an = q[j]; lado = 1 if i % 2 else -1; an2 = an + lado * r.uniform(.5, 1.3); d = r.uniform(0, n * .06); a += math.cos(an2) * d; b += math.sin(an2) * d
                hoja_ovalada(D, a, b, n * largo_hoja * r.uniform(.7, 1.2), gordo, an2, _c(base, r.uniform(.62, 1.25)))
    return f
def fronda_cipres(D, n, r):
    for k in range(9):
        ang = -math.pi / 2 + (k - 4) * .21 + r.normal(0, .06); x, y = n * .5, n * .95; L = n * r.uniform(.55, .88); m = 34
        for i in range(m):
            x += math.cos(ang) * L / m; y += math.sin(ang) * L / m; ang += r.normal(0, .03); t = i / m
            for l in (1, -1):
                a2 = ang + l * .62; w = n * .085 * (1 - t * .7) * r.uniform(.6, 1.1); xx, yy = x, y
                for z in range(5): nx, ny = xx + math.cos(a2) * w / 5, yy + math.sin(a2) * w / 5; D.line([(xx, yy), (nx, ny)], fill=_c((.27, .37, .20), r.uniform(.6, 1.3)), width=max(2, int(n * .011 * (1 - z * .12)))); xx, yy = nx, ny
def coiron(D, n, r, col=(.72, .60, .34), alto=.94, cant=260):
    for i in range(cant):
        x0 = n * (.5 + r.normal(0, .075)); an = r.normal(0, .46); L = n * alto * r.uniform(.45, 1) * math.cos(an * .8); pts = []
        for t in np.linspace(0, 1, 8): pts.append((x0 + math.sin(an) * L * t * (.5 + .7 * t), n * .985 - L * t * (1 - .22 * abs(an) * t)))
        v = r.uniform(.5, 1.25); D.line(pts[:5], fill=_c(col, v * .85), width=max(2, int(n * .008))); D.line(pts[4:], fill=_c(col, v * 1.1), width=max(1, int(n * .0045)))
def mata(base, flor=None):
    def f(D, n, r):
        for i in range(60): a = r.uniform(-1.25, 1.25); L = n * r.uniform(.3, .62); D.line([(n * .5, n * .98), (n * .5 + math.sin(a) * L * .5, n * .98 - math.cos(a) * L * .6), (n * .5 + math.sin(a) * L * .78, n * .98 - math.cos(a) * L)], fill=(70, 58, 46, 255), width=max(2, int(n * .005)))
        for i in range(2600):
            a = r.uniform(-1.5, 1.5); q = math.sqrt(r.random()); x = n * .5 + math.sin(a) * q * n * .43; y = n * .97 - math.cos(a) * q * n * .66; luz = .55 + .6 * (1 - y / n)
            hoja_ovalada(D, x, y, n * r.uniform(.016, .034), .34, r.random() * 6.28, _c(flor if flor and r.random() < .05 else base, luz * r.uniform(.7, 1.2)))
    return f
def pasto_corto(D, n, r): coiron(D, n, r, (.44, .47, .20), .62, 200)
def follaje():
    n = 256; c = [_celda(n, rama_hojas((.36, .43, .17), .075, .36, 210, 6), 1), _celda(n, fronda_cipres, 2), _celda(n, rama_hojas((.50, .52, .20), .10, .44, 90, 5), 3), _celda(n, rama_hojas((.62, .28, .10), .070, .38, 190, 6), 4),
        _celda(n, coiron, 5), _celda(n, mata((.30, .33, .17), (.86, .66, .14)), 6), _celda(n, mata((.46, .46, .26)), 7), _celda(n, pasto_corto, 8)]
    A = np.concatenate([np.concatenate(c[:4], 1), np.concatenate(c[4:], 1)], 0); guardar('follaje', _relleno(A), 90)

def humo():
    A = np.zeros((256, 256, 4))
    for i in range(4):
        n = 128; Y, X = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(X, Y)
        f = norm01(fbm(n, 4, 5, 300 + i * 10)); d = np.clip((1 - r * 1.08) * 1.5 + (f - .5) * 1.5, 0, 1) * np.clip((1 - r) * 5, 0, 1); d = d**1.2
        g = nd.gaussian_filter(d, 3); luz = norm01(-(nd.sobel(g, 1) * -0.62 * -1) + nd.sobel(g, 0) * 0.6 + g * 0.5)
        A[(i // 2) * n:(i // 2 + 1) * n, (i % 2) * n:(i % 2 + 1) * n] = np.stack([0.35 + 0.65 * luz] * 3 + [d], -1)
    guardar('humo', A, 88)

if __name__ == '__main__':
    os.makedirs(SALIDA, exist_ok=True); que = sys.argv[1:] or ['avion', 'ruido', 'nubes', 'follaje', 'humo', 'piso']
    for q in que: {'avion': avion, 'ruido': ruidos, 'nubes': nubes, 'follaje': follaje, 'humo': humo, 'piso': piso}[q]()

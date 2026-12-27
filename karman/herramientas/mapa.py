#!/usr/bin/env python3
"""Mapa de pared del hangar, dibujado a la antigua a partir de las alturas reales del juego. Uso: node mapa.mjs | python3 mapa.py"""
import sys, os, numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__)); W, H = 1200, 747; K = 1.5; w, h = int(W * K), int(H * K); rng = np.random.default_rng(3)
a = np.frombuffer(sys.stdin.buffer.read(), np.int16).reshape(H, W).astype(float); a = nd.zoom(a, (h / H, w / W), order=1); s = nd.gaussian_filter(a, 1.2)
gy, gx = np.gradient(s, 20.8); luz = np.clip(.5 + (gx * .75 + gy * .75) * .9, 0, 1)
def tinta(c): return np.array(c, float) / 255
papel = np.ones((h, w, 3)) * tinta((226, 212, 176)); alto = np.clip(s / 3000, 0, 1)[..., None]
tierra = np.where(alto < .12, tinta((205, 203, 150)) + (tinta((222, 200, 146)) - tinta((205, 203, 150))) * alto / .12, tinta((222, 200, 146)) + (tinta((176, 130, 92)) - tinta((222, 200, 146))) * np.clip((alto - .12) / .5, 0, 1)); tierra = tierra + (tinta((240, 236, 224)) - tierra) * np.clip((alto - .60) / .2, 0, 1)
agua = a < -9; dist = nd.distance_transform_edt(agua); az = np.ones((h, w, 3)) * tinta((150, 186, 190)); az = az + (tinta((186, 208, 200)) - az) * np.exp(-dist / 16)[..., None]
for d in (4, 9, 16, 25): az *= 1 - .16 * (np.abs(dist - d) < .8)[..., None]
c = np.where(agua[..., None], az, tierra * (.62 + .62 * luz[..., None]))
for paso, f in ((100, .10), (500, .30)):
    q = np.floor(s / paso); b = (q != np.roll(q, 1, 0)) | (q != np.roll(q, 1, 1)); c *= 1 - f * nd.gaussian_filter((b & ~agua).astype(float), .55)[..., None] * (np.clip((s - 60) / 200, .25, 1))[..., None]
c *= 1 - .75 * nd.gaussian_filter((nd.binary_dilation(agua) & ~agua).astype(float), .6)[..., None]
g = nd.gaussian_filter(rng.random((h, w)), .7); g = (g - g.mean()) / g.std(); m = nd.zoom(rng.random((9, 14)), (h / 9, w / 14), order=3)[:h, :w]; c = c * (1 + g[..., None] * .022) * (.90 + .16 * m[..., None])
Y, X = np.mgrid[0:h, 0:w]
for v in (w / 4, w / 2, 3 * w / 4): d = np.abs(X - v); c *= 1 - .16 * np.exp(-(d / 1.6)**2)[..., None]; c *= 1 - .05 * np.exp(-(d / 16)**2)[..., None]
d = np.abs(Y - h / 2); c *= 1 - .16 * np.exp(-(d / 1.6)**2)[..., None]; bo = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y)); c *= 1 - .28 * np.exp(-bo / 26)[..., None]
im = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)); D = ImageDraw.Draw(im, 'RGBA'); T = (52, 40, 30)
for i in range(1, 8): D.line([(i * w / 7.5, 0), (i * w / 7.5, h)], fill=(*T, 40))
for i in range(1, 5): D.line([(0, i * w / 7.5), (w, i * w / 7.5)], fill=(*T, 40))
D.rectangle([14, 14, w - 15, h - 15], outline=(*T, 200), width=2); D.rectangle([22, 22, w - 23, h - 23], outline=(*T, 200), width=1)
import subprocess, tempfile
def fuente(n, t):
    f = os.path.join(tempfile.gettempdir(), n + '.ttf')
    if not os.path.exists(f):
        from fontTools.ttLib import TTFont; q = TTFont(os.path.join(AQUI, '..', 'recursos', 'fuentes', n + '.woff2')); q.flavor = None; q.save(f)
    return ImageFont.truetype(f, t)
def texto(x, y, t, n, tam, esp=0, color=T, giro=0):
    f = fuente(n, tam); an = sum(f.getlength(k) + esp for k in t) - esp; z = Image.new('RGBA', (int(an) + 20, tam * 2), (*color, 0)); d = ImageDraw.Draw(z); p = 10
    for k in t: d.text((p, tam * .3), k, font=f, fill=(*color, 235)); p += f.getlength(k) + esp
    z = z.rotate(giro, expand=True, resample=Image.BICUBIC); im.paste(z, (int(x - z.width / 2), int(y - z.height / 2)), z)
px = lambda x: (x + 7000) / 37500 * w; pz = lambda z: (z + 20000) / 23340 * h
for x0, x1 in ((0, 1800), (24000, 25300)): D.line([(px(x0), pz(0)), (px(x1), pz(0))], fill=(*T, 255), width=9); D.line([(px(x0) + 2, pz(0)), (px(x1) - 2, pz(0))], fill=(240, 232, 210, 255), width=4)
texto(px(900), pz(0) + 42, 'Base Kármán', 'plantilla', 34); texto(px(24650), pz(0) + 42, 'El Cóndor', 'plantilla', 30); texto(px(12800), pz(-3100), 'LAGO', 'maquina', 34, 60, (38, 74, 84), 2); texto(px(12000), pz(-15200), 'CORDILLERA', 'maquina', 38, 90)
# escala y rosa
x, y = w - 330, 74; n = w / 7.5 / 5
for i in range(5): D.rectangle([x + i * n, y, x + (i + 1) * n, y + 9], fill=(*(T if i % 2 == 0 else (226, 212, 176)), 255), outline=(*T, 255))
texto(x + 2.5 * n, y - 22, '5 km', 'maquina', 24)
im.save(os.path.join(AQUI, '..', 'recursos', 'mapa.webp'), quality=82, method=6); im.save(sys.argv[1]) if len(sys.argv) > 1 else None; print(im.size, os.path.getsize(os.path.join(AQUI, '..', 'recursos', 'mapa.webp')) // 1024, 'KB')

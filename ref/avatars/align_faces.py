# Recorta e alinha os rostos dos avatares do Snapchat para src/assets/faces/.
# Uso: python3 align_faces.py <pasta-dos-prints>  (1.webp = Daniel, 2.webp = os dois)
# Os pontos são (olho esq., olho dir., boca) em cada print; a saída coloca
# olhos e boca sempre na mesma posição (que characters.js espera), com borda esfumada.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else './'  # pasta com os prints (fora do git)
N = 512
CANON = np.array([[176, 220], [336, 220], [256, 345]], float)  # olho esq, olho dir, boca

def solve(src):
    # afim que leva os pontos canônicos aos pontos da imagem (para Image.transform)
    A = np.hstack([CANON, np.ones((3, 1))])
    cx = np.linalg.solve(A, src[:, 0]); cy = np.linalg.solve(A, src[:, 1])
    return (cx[0], cx[1], cx[2], cy[0], cy[1], cy[2])

def make(name, file, off, pts, rx, ry, cy, cx=256):
    im = Image.open(SRC + file).convert('RGB')
    src = np.array(pts, float) + np.array(off, float)
    face = im.transform((N, N), Image.AFFINE, solve(src), resample=Image.BICUBIC)
    # Restos de céu azul do print viram cor de pele (a borda vai esfumar mesmo).
    a = np.array(face).astype(int)
    sky = a[:, :, 2] > a[:, :, 0] + 10
    skin = a[300, 200]
    a[sky] = skin
    face = Image.fromarray(a.astype('uint8'))
    mask = Image.new('L', (N, N), 0)
    ImageDraw.Draw(mask).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(14))
    face.putalpha(mask)
    face.save(f'{name}.png')
    face.save(f'{name}.webp', quality=88, method=6)
    # cor da pele: média de um trecho da bochecha
    cheek = np.array(face.convert('RGB').crop((150, 290, 190, 320))).reshape(-1, 3).mean(0)
    print(name, '#%02x%02x%02x' % tuple(int(c) for c in cheek))

make('daniel', '1.webp', (280, 150), [[137, 145], [228, 150], [183, 215]], 150, 205, 265, 246)
make('marta', '2.webp', (150, 180), [[110, 140], [235, 122], [195, 200]], 160, 200, 262, 252)

# Recorta os bonecos do Bitmoji dos prints (remove o fundo) para src/assets/bitmoji/.
# Requer: pip install "rembg[cpu]" (baixa o modelo isnet-general-use na 1ª vez).
# Uso: python3 cutout.py <pasta-dos-prints>
#   2.webp = print do perfil com os dois (vira couple.webp)
#   1.webp = Daniel sozinho acenando (vira daniel-wave.webp)
import sys
from PIL import Image, ImageDraw
from rembg import remove, new_session

SRC = sys.argv[1].rstrip('/') + '/'
OUT = 'src/assets/bitmoji/'
session = new_session('isnet-general-use')


def cut(file, box, erase=None):
    im = Image.open(SRC + file).convert('RGB').crop(box)
    out = remove(im, session=session, post_process_mask=True)
    if erase:  # sobra do fundo que o recorte automático deixou
        a = out.getchannel('A')
        ImageDraw.Draw(a).polygon(erase, fill=0)
        out.putalpha(a)
    a = out.getchannel('A').point(lambda v: 0 if v < 8 else v)
    out.putalpha(a)
    return out.crop(out.getbbox())


def save(im, name, h=900):
    im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    im.save(OUT + name, quality=90, method=6)
    print(name, im.size)


# Faixa amarela da rua entre as pernas da Marta (coordenadas do recorte).
STRIPE = [(x / 2 + 80, y / 2 + 860) for x, y in [
    (290, 0), (395, 0), (395, 40), (352, 250), (348, 335), (310, 390), (240, 452), (175, 560),
    (135, 650), (96, 660), (102, 590), (142, 500), (182, 445), (236, 352), (262, 250), (280, 120)]]
save(cut('2.webp', (80, 40, 900, 1270), STRIPE), 'couple.webp')
save(cut('1.webp', (200, 40, 700, 1240)), 'daniel-wave.webp')

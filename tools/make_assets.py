#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): cofre de moedas
com compartimentos por serviço nos valores reais da demo."""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 820, 460
SERVICOS = [("computacao", "R$ 6.126,97", 1.0), ("banco", "R$ 4.541,11", 0.74),
            ("rede", "R$ 1.351,15", 0.22), ("armazenamento", "R$ 918,42", 0.15),
            ("observabilidade", "R$ 718,00", 0.12), ("filas", "R$ 167,34", 0.03)]


def fonte(tamanho):
    for caminho in ("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
                    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def cena(giro):
    img = Image.new("RGB", (W, H), (13, 32, 22))
    d = ImageDraw.Draw(img)
    d.text((36, 24), "ARA 728 · Custos de Nuvem", font=fonte(29), fill=(240, 226, 196))
    d.text((36, 60), "cofre de moedas — compartimentos por serviço", font=fonte(16), fill=(154, 184, 164))
    # porta redonda do cofre
    cx, cy, r = 196, 262, 132
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(22, 48, 31), outline=(138, 109, 46), width=14)
    d.ellipse([cx - r + 26, cy - r + 26, cx + r - 26, cy + r - 26], outline=(201, 162, 39), width=2)
    for rotulo, y, tam, cor in (("TOTAL NO COFRE", cy - 58, 13, (154, 184, 164)),
                                ("R$ 13.822,99", cy - 36, 27, (255, 238, 194)),
                                ("14 dias · projeção R$ 29.620,69", cy + 2, 13, (216, 196, 145))):
        tw = d.textlength(rotulo, font=fonte(tam))
        d.text((cx - tw / 2, y), rotulo, font=fonte(tam), fill=cor)
    # manivela girando
    mx, my = cx, cy + 62
    for k in range(4):
        ang = giro + k * math.pi / 2
        d.line([(mx, my), (mx + 34 * math.cos(ang), my + 34 * math.sin(ang))],
               fill=(201, 162, 39), width=8)
    d.ellipse([mx - 40, my - 40, mx + 40, my + 40], outline=(201, 162, 39), width=7)
    # compartimentos
    x0, y0 = 372, 108
    for i, (nome, valor, frac) in enumerate(SERVICOS):
        x = x0 + (i % 3) * 148
        y = y0 + (i // 3) * 158
        d.rounded_rectangle([x, y, x + 136, y + 144], 8, fill=(18, 42, 29), outline=(138, 109, 46), width=3)
        d.text((x + 10, y + 9), nome, font=fonte(13), fill=(216, 196, 145))
        d.text((x + 10, y + 30), valor, font=fonte(15), fill=(255, 238, 194))
        pilha = max(1, round(frac * 6))
        for m in range(pilha):
            yy = y + 128 - m * 13
            d.ellipse([x + 34, yy - 11, x + 102, yy + 5], fill=(217, 180, 92),
                      outline=(110, 83, 32), width=2)
    d.text((36, 424), "ocioso R$ 2.447,75 (dev) · anomalia: banco em 2026-12-11",
           font=fonte(15), fill=(240, 226, 196))
    return img


def main():
    os.makedirs(os.path.join(ROOT, "assets"), exist_ok=True)
    cena(0.6).save(os.path.join(ROOT, "assets", "print.png"))
    quadros = [cena(i * math.pi / 6) for i in range(12)]
    quadros[0].save(os.path.join(ROOT, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=140, loop=0)
    print("assets gerados: print.png, demo.gif (12 quadros)")


if __name__ == "__main__":
    main()

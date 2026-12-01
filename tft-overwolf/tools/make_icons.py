"""Gera os ícones exigidos pelo manifest (icon.png, icon_gray.png, launcher.ico)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "icons"
OUT.mkdir(exist_ok=True)


def draw(size, gold=(232, 182, 90), bg=(18, 22, 30)):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = size // 16
    # hexágono (tabuleiro do TFT)
    cx, cy, r = size / 2, size / 2, size / 2 - pad
    pts = [(cx + r * x, cy + r * y) for x, y in [(0, -1), (0.866, -0.5), (0.866, 0.5), (0, 1), (-0.866, 0.5), (-0.866, -0.5)]]
    d.polygon(pts, fill=bg, outline=gold, width=max(2, size // 20))
    try:
        font = ImageFont.truetype("arialbd.ttf", int(size * 0.34))
    except OSError:
        font = ImageFont.load_default()
    d.text((cx, cy), "TFT", fill=gold, font=font, anchor="mm")
    return img


icon = draw(256)
icon.save(OUT / "icon.png")
draw(256, gold=(150, 150, 150), bg=(40, 40, 40)).save(OUT / "icon_gray.png")
icon.save(OUT / "launcher.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("ícones gerados em", OUT)

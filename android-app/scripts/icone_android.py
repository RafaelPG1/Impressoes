"""Troca o ícone padrão do Capacitor pelo ícone do site (assets/favicon.svg), desenhado aqui com o Pillow.

Nada de imagem no repositório: o desenho (aro, cruz de registro e ponto ciano) é refeito a cada build.
Ícone adaptativo (Android 8+): camada de frente com o desenho dentro da zona segura + cor de fundo #11151a.
Ícones antigos (quadrado arredondado e redondo): o mesmo desenho sobre o fundo.
Precisa do Pillow (o fluxo do GitHub instala).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parent.parent / "android" / "app" / "src" / "main" / "res"
FUNDO, TRACO, PONTO = (0x11, 0x15, 0x1A, 255), (0xF3, 0xF5, 0xF7, 255), (0x2A, 0xA8, 0xE6, 255)
# pasta: (lado do ícone, lado da camada do ícone adaptativo)
DENSIDADES = {"mdpi": (48, 108), "hdpi": (72, 162), "xhdpi": (96, 216), "xxhdpi": (144, 324), "xxxhdpi": (192, 432)}
S = 8  # desenha 8x maior e reduz (bordas lisas)


def desenho(lado: int, escala: float, fundo: bool, arredondar: float = 0.0, redondo: bool = False) -> Image.Image:
    """O desenho do favicon (viewBox 32) ocupando `escala` do quadrado, centrado."""
    g = lado * S
    img = Image.new("RGBA", (g, g), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if fundo:
        if redondo:
            d.ellipse((0, 0, g - 1, g - 1), fill=FUNDO)
        else:
            d.rounded_rectangle((0, 0, g - 1, g - 1), radius=int(g * arredondar), fill=FUNDO)
    u = g * escala / 32          # 1 unidade do viewBox, em pixels
    ox = oy = (g - 32 * u) / 2   # canto do viewBox

    def p(x, y):
        return ox + x * u, oy + y * u

    w = max(1, round(2 * u))
    (x0, y0), (x1, y1) = p(8, 8), p(24, 24)
    d.ellipse((x0, y0, x1, y1), outline=TRACO, width=w)
    for a, b in (((16, 3), (16, 10)), ((16, 22), (16, 29)), ((3, 16), (10, 16)), ((22, 16), (29, 16))):
        d.line([p(*a), p(*b)], fill=TRACO, width=w)
        for ponta in (a, b):  # pontas arredondadas
            cx, cy = p(*ponta)
            d.ellipse((cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2), fill=TRACO)
    (cx0, cy0), (cx1, cy1) = p(16 - 3.2, 16 - 3.2), p(16 + 3.2, 16 + 3.2)
    d.ellipse((cx0, cy0, cx1, cy1), fill=PONTO)
    return img.resize((lado, lado), Image.LANCZOS)


def main() -> None:
    for pasta, (lado, camada) in DENSIDADES.items():
        destino = RES / f"mipmap-{pasta}"
        if not destino.is_dir():
            sys.exit(f"ERRO: não achei {destino} (o modelo do Capacitor mudou?).")
        desenho(lado, 0.92, True, arredondar=7 / 32).save(destino / "ic_launcher.png")
        desenho(lado, 0.8, True, redondo=True).save(destino / "ic_launcher_round.png")
        desenho(camada, 0.56, False).save(destino / "ic_launcher_foreground.png")  # 56% cabe na zona segura (66/108)
    arquivo = RES / "values" / "ic_launcher_background.xml"
    texto = arquivo.read_text(encoding="utf-8")
    if "#FFFFFF" not in texto:
        sys.exit("ERRO: não achei a cor de fundo padrão do ícone.")
    arquivo.write_text(texto.replace("#FFFFFF", "#11151A", 1), encoding="utf-8")
    print("Ícone do app trocado (fundo #11151A).")


if __name__ == "__main__":
    main()

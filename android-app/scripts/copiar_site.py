"""Copia o site (a pasta acima de android-app) para android-app/www, que o Capacitor empacota no APK.

Roda antes de `npx cap sync android` (o fluxo do GitHub já faz isso). Vão só os arquivos que o app usa:
index.html, css/, js/, assets/ e vendor/. Não vão: tests, apps-script, firestore.rules*, README, android-app/.
"""
import os
import shutil
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent.parent
WWW = Path(__file__).resolve().parent.parent / "www"


def main() -> None:
    if not (SITE / "index.html").is_file() or not (SITE / "js" / "main.js").is_file():
        sys.exit(f"ERRO: não achei o site em {SITE} (esperava index.html e js/main.js).")
    if WWW.exists():
        shutil.rmtree(WWW)
    WWW.mkdir()
    shutil.copy2(SITE / "index.html", WWW / "index.html")
    for pasta in ("css", "js", "assets", "vendor"):
        if (SITE / pasta).is_dir():
            shutil.copytree(SITE / pasta, WWW / pasta)
    # No fluxo do GitHub: diz ao app qual repositório consultar e qual é a sua própria versão
    # (a conferência de atualização usa a release "apk-latest"). Fora do GitHub, o site fica como está.
    repo, versao = os.environ.get("REPO", ""), os.environ.get("VERSION_CODE", "")
    if repo and versao.isdigit():
        (WWW / "js" / "apk.js").write_text(f'window.IMPRESSOES_APK = {{ repo: "{repo}", versao: {versao} }};\n', encoding="utf-8")
        html = (WWW / "index.html").read_text(encoding="utf-8")
        alvo = '<script src="js/atualizar-app.js"></script>'
        if alvo not in html:
            sys.exit("ERRO: não achei a linha do atualizar-app.js no index.html.")
        (WWW / "index.html").write_text(html.replace(alvo, '<script src="js/apk.js"></script>\n<script src="js/atualizar-app.js"></script>', 1), encoding="utf-8")
    print(f"Site copiado para {WWW}: " + ", ".join(sorted(p.name for p in WWW.iterdir())))


if __name__ == "__main__":
    main()

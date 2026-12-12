# App Android do Impressões

O app é o mesmo site dentro de um "casco" Android (Capacitor). O GitHub compila o APK sozinho; você não precisa instalar nada no notebook, só criar uma chave uma vez.

## 1. Criar a chave de assinatura (uma vez só)

A chave identifica o app. Todo APK novo precisa ser assinado com a MESMA chave, senão o Android recusa instalar por cima do antigo.

- Ferramentas: Python 3 e a biblioteca `cryptography`.
- Pasta: abra o terminal dentro da pasta `android-app` do projeto.
- Comandos:
  ```
  pip install cryptography
  python scripts/gerar_chave_apk.py
  ```
- Resultado esperado: aparece o arquivo `chave-apk.base64.txt` (um texto longo) e uma mensagem de sucesso.
- Erros comuns: `python` não encontrado → tente `python3` ou `py`. `No module named cryptography` → rode o `pip install` de novo.
- **Guarde uma cópia desse arquivo fora do projeto.** Se perder a chave, só dá para instalar um app novo desinstalando o antigo. Ele está no `.gitignore`: nunca vai para o GitHub.

## 2. Cadastrar a chave no GitHub

No repositório: Settings > Secrets and variables > Actions > aba **Secrets** (não "Variables") > New repository secret.
- Name: `KEYSTORE_BASE64`
- Secret: cole o conteúdo inteiro de `chave-apk.base64.txt`.

## 3. Compilar

Envie estes arquivos ao GitHub (commit na `main`). O fluxo "Compilar APK" roda sozinho (aba Actions, uns 5 a 10 minutos). Também dá para rodar à mão: Actions > Compilar APK > Run workflow.

Se falhar, abra a execução, copie o texto do passo vermelho e me mande.

## 4. Instalar

No celular, abra a página **Releases** do repositório, baixe `Impressoes.apk` e instale. Na primeira vez o Android pede para liberar "Instalar apps desconhecidos" para o navegador.

## 5. Atualizações

A cada mudança em `index.html`, `css/`, `js/`, `assets/`, `vendor/` ou `android-app/`, o GitHub gera um APK novo (versão = número da execução). O app confere a cada 5 minutos e ao abrir. Quando houver versão nova aparece "Há uma versão nova do app" com **Atualizar**: baixa em segundo plano (anel de progresso, continua com o app fechado) e vira **Instalar**. O Android sempre exige um toque seu para confirmar a instalação; não há como pular isso.

## Limites

- Precisa de internet: o Firebase é carregado da internet (CDN). Sem sinal o app não abre os dados.
- PDF e QR do Pix: no app abrem a tela de compartilhar do Android (salvar, WhatsApp, imprimir), em vez de baixar.
- O botão "voltar" do Android não fecha janelas internas do site; ele sai do app.
- O APK nunca foi compilado antes de você rodar. O primeiro build pode falhar por algum detalhe; me mande o log.
- Não mexi em regras nem dados do Firebase.

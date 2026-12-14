import base64
import json
import time
from playwright.sync_api import sync_playwright

URL = "http://localhost:4000"
EMAIL = f"foto.offline2.{int(time.time())}@example.com"

PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
)

resultado = {}
erros_pagina = []

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context()
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erros_pagina.append(str(e)))

    pg.goto(URL, wait_until="networkidle")
    pg.get_by_role("button", name="Criar conta").first.click()
    pg.get_by_placeholder("Seu nome").fill("Teste Foto 2")
    pg.get_by_placeholder("voce@exemplo.com").fill(EMAIL)
    pg.get_by_placeholder("••••••").fill("senha123")
    pg.locator("form").get_by_role("button", name="Criar conta").click()
    pg.wait_for_url(f"{URL}/", timeout=15000)
    pg.wait_for_function("navigator.serviceWorker.controller !== null", timeout=10000)
    pg.reload(wait_until="networkidle")

    # Offline: cadastra imóvel com uma foto da fachada anexada.
    ctx.set_offline(True)
    pg.goto(f"{URL}/imoveis/novo", wait_until="load")
    pg.get_by_placeholder("Ex.: Centro").fill("Bairro Foto")
    pg.get_by_placeholder("Rua, avenida, travessa...").fill("Rua Foto")

    caminho = "/tmp/foto_teste2.png"
    with open(caminho, "wb") as f:
        f.write(PNG_1X1)
    pg.locator("input[type=file]").first.set_input_files(caminho)
    time.sleep(1.0)

    img_preview = pg.locator("img[alt='Foto 1']")
    resultado["miniatura_apareceu_offline"] = img_preview.count() > 0
    resultado["miniatura_e_data_uri"] = (
        img_preview.first.get_attribute("src").startswith("data:image/") if img_preview.count() else None
    )

    pg.locator("button", has_text="Salvar").first.click()
    pg.wait_for_url(lambda u: "/imoveis/" in u and u.rstrip("/").split("/")[-1] != "novo", timeout=15000)
    imovel_id = pg.url.rstrip("/").split("/")[-1]
    resultado["imovel_id"] = imovel_id
    resultado["foto_aparece_na_ficha_offline"] = pg.locator("img").count() > 0

    # Reconecta e espera sincronizar.
    ctx.set_offline(False)
    status_ok = False
    for _ in range(25):
        time.sleep(1)
        texto = pg.locator("text=/Salvo na nuvem|aguardando envio/").first
        if texto.count() and "Salvo na nuvem" in texto.inner_text():
            status_ok = True
            break
    resultado["sincronizou"] = status_ok

    # Recarrega (já online) e confirma que a foto virou uma URL de verdade do servidor (/uploads/...).
    pg.reload(wait_until="networkidle")
    time.sleep(1)
    img = pg.locator("img").first
    src = img.get_attribute("src") if img.count() else None
    resultado["foto_final_src"] = src
    resultado["foto_final_e_url_do_servidor"] = bool(src) and src.startswith("/uploads/")
    resultado["erros_pagina"] = erros_pagina

print(json.dumps(resultado, indent=2, ensure_ascii=False))

import json
import time
from playwright.sync_api import sync_playwright

URL = "http://localhost:4000"
EMAIL = f"offline.completo.{int(time.time())}@example.com"

ESPIAO = """
window.__chamadas = window.__chamadas || [];
(function () {
  const original = window.fetch;
  window.fetch = function (...args) {
    const url = (args[0] && args[0].url) || args[0];
    const entrada = { url: String(url) };
    window.__chamadas.push(entrada);
    return original.apply(this, args);
  };
})();
"""

resultado = {}
erros_pagina = []

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(permissions=["camera"])
    ctx.add_init_script(ESPIAO)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: erros_pagina.append(str(e)))

    # 1) Cria conta e garante que o service worker assumiu a página.
    pg.goto(URL, wait_until="networkidle")
    pg.get_by_role("button", name="Criar conta").first.click()
    pg.get_by_placeholder("Seu nome").fill("Teste Completo")
    pg.get_by_placeholder("voce@exemplo.com").fill(EMAIL)
    pg.get_by_placeholder("••••••").fill("senha123")
    pg.locator("form").get_by_role("button", name="Criar conta").click()
    pg.wait_for_url(f"{URL}/", timeout=15000)
    pg.wait_for_function("navigator.serviceWorker.controller !== null", timeout=10000)
    pg.reload(wait_until="networkidle")

    # 2) Fica offline e cadastra um imóvel.
    ctx.set_offline(True)
    pg.goto(f"{URL}/imoveis/novo", wait_until="load")
    pg.evaluate("window.__chamadas = []")
    pg.get_by_placeholder("Ex.: Centro").fill("Bairro Final")
    pg.get_by_placeholder("Rua, avenida, travessa...").fill("Rua Final")
    pg.locator("button", has_text="Salvar").first.click()
    pg.wait_for_url(lambda u: "/imoveis/" in u and u.rstrip("/").split("/")[-1] != "novo", timeout=15000)
    imovel_id = pg.url.rstrip("/").split("/")[-1]
    resultado["imovel_criado_offline"] = imovel_id
    resultado["chamadas_rede_no_cadastro_imovel"] = pg.evaluate("window.__chamadas")

    # 3) Registra uma visita completa offline: acesso, atendimento (com foto), depósitos, procedimentos, revisão.
    pg.evaluate("window.__chamadas = []")
    pg.goto(f"{URL}/visitas/nova?imovel={imovel_id}", wait_until="load")
    time.sleep(0.5)
    resultado["wizard_abriu_offline"] = pg.locator("text=Acesso").count() > 0

    pg.locator("button", has_text="Acesso permitido").first.click()
    time.sleep(0.3)

    botao_avancar = pg.locator("button", has_text="Próximo")
    if botao_avancar.count():
        botao_avancar.first.click()
        time.sleep(0.6)

    resultado["passo_apos_acesso"] = pg.url

    # Tira/anexa uma foto (usa um PNG 1x1 gerado na hora) se o campo de arquivo existir nesta etapa.
    campos_arquivo = pg.locator("input[type=file]")
    if campos_arquivo.count():
        import base64
        png_1x1 = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        )
        caminho = "/tmp/foto_teste.png"
        with open(caminho, "wb") as f:
            f.write(png_1x1)
        campos_arquivo.first.set_input_files(caminho)
        time.sleep(0.6)

    resultado["tinha_campo_de_foto"] = campos_arquivo.count() > 0
    resultado["chamadas_rede_durante_wizard"] = pg.evaluate("window.__chamadas")
    resultado["erros_pagina_no_wizard"] = list(erros_pagina)

    pend = pg.locator("text=/aparelho|aguardando envio|Sem conexão/")
    resultado["indicador_offline_texto"] = pend.first.inner_text() if pend.count() else None

    # 4) Volta a internet e espera a fila sincronizar sozinha.
    ctx.set_offline(False)
    for _ in range(20):
        time.sleep(1)
        texto = pg.locator("text=/Salvo na nuvem|aguardando envio|Sincronizando/").first
        if texto.count() and "Salvo na nuvem" in texto.inner_text():
            break
    resultado["status_final_apos_reconectar"] = texto.inner_text() if texto.count() else None
    resultado["erros_pagina_total"] = erros_pagina

print(json.dumps(resultado, indent=2, ensure_ascii=False))

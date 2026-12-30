"""Teste em uma instalação local com banco exclusivo e conta editorial de teste.
Requer Python Playwright e Chromium. PDC_TEST_URL, PDC_TEST_EMAIL e
PDC_TEST_PASSWORD identificam o ambiente local. A conta de teste usa login por senha.
"""
import io
import json
import os
import uuid
import wave
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = os.environ["PDC_TEST_URL"].rstrip("/")
assert urlsplit(base).hostname in ("localhost", "127.0.0.1")
run = uuid.uuid4().hex[:10]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    editor = browser.new_context(base_url=base)
    login = editor.request.post("/api/auth/sign-in/email", headers={"Origin": base}, data={
        "email": os.environ["PDC_TEST_EMAIL"], "password": os.environ["PDC_TEST_PASSWORD"]
    })
    assert login.ok, login.status
    title = "Ensaio de verificação " + run
    article = dict(title=title, theme="cultura", type="Artigo", cover="/art/cul1.webp",
                   color="#d5ad3b", authors=[dict(name="Redação", role="autor")], gate="sempre",
                   status="rascunho", audio="/teste-de-audio.wav", audioDur=60,
                   notes={"n1": "Referência da edição de teste."},
                   html='<p>Veja na foto abaixo.<button type="button" class="fn" data-nid="n1">1</button></p>' + "<p>Parágrafo de leitura.</p>" * 90 +
                        "<p>Último parágrafo exclusivo.</p>")
    draft = editor.request.post("/api/admin/articles", data=article)
    assert draft.ok, draft.status
    saved = draft.json()
    reader = browser.new_context(base_url=base, viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    url = "/artigo/" + saved["slug"]
    assert reader.request.get(url).status == 404
    article.update(status="publicado", openingNote="Uma nota da redação", noteAuthor="Editora")
    result = editor.request.put("/api/admin/articles/" + saved["id"], data=article)
    assert result.ok, result.status
    page = reader.new_page()
    # Áudio silencioso local, sem serviços externos, para testar continuidade real.
    buf = io.BytesIO()
    with wave.open(buf, "wb") as sound:
        sound.setparams((1, 1, 8000, 0, "NONE", ""))
        sound.writeframes(bytes([128]) * 8000 * 60)
    page.route("**/teste-de-audio.wav", lambda route: route.fulfill(content_type="audio/wav", body=buf.getvalue()))
    response = page.goto(url)
    assert response.status == 200
    policy = response.headers["content-security-policy"].split(";")
    for directive in ("script-src", "frame-src"):
        assert "https://challenges.cloudflare.com" in next(rule for rule in policy if rule.strip().startswith(directive))
    expect(page.get_by_role("heading", name=title)).to_be_visible()
    expect(page.locator(".opening-note-mobile")).to_be_visible()
    expect(page.locator(".prose")).to_contain_text("na foto abaixo")
    expect(page.locator(".prose")).not_to_contain_text("Último parágrafo exclusivo")
    assert json.loads(page.locator('script[type="application/ld+json"]').first.inner_text())["image"] == [base + article["cover"]]
    search = page.get_by_role("button", name="Buscar artigos")
    search.focus()
    page.keyboard.press("Enter")
    expect(page.locator("#dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(search).to_be_focused()
    form = page.locator('[data-sub="gate"]')
    form.locator('[name="email"]').fill(run + "@example.invalid")
    form.locator('[type="tel"]').fill("71987654321")
    form.locator('[type="checkbox"]').check()
    form.locator('[type="submit"]').click()
    expect(page.locator(".prose")).to_contain_text("Último parágrafo exclusivo")
    page.reload()
    expect(page.locator(".prose")).to_contain_text("Último parágrafo exclusivo")
    assert "Último parágrafo exclusivo" not in browser.new_context(base_url=base).request.get(url).text()
    page.locator('[data-note="1"]').click()
    expect(page.locator("#nota-1")).to_be_focused()
    page.locator('[data-back="1"]').click()
    expect(page.locator("#ref-1")).to_be_focused()
    page.locator("[data-theme-toggle]").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    menu = page.locator('[data-action="menu"]')
    menu.focus()
    page.keyboard.press("Enter")
    expect(page.locator("#dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(menu).to_be_focused()
    page.locator(".listen").click()
    expect(page.locator(".listen")).to_contain_text("Ouvindo")
    page.locator(".crumb-home").click()
    expect(page).to_have_url(base + "/")
    expect(page.locator(".dock button[aria-label^='Pausar']")).to_be_visible()
    expect(page.locator(".feature-cta")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    article.update(openingNote="", cover="https://example.public.blob.vercel-storage.com/capa.webp")
    assert editor.request.put("/api/admin/articles/" + saved["id"], data=article).ok
    page.goto(url)
    expect(page.locator(".nota-abertura")).to_have_count(0)
    assert json.loads(page.locator('script[type="application/ld+json"]').first.inner_text())["image"] == [article["cover"]]
    assert any(hit["slug"] == saved["slug"] for hit in reader.request.get("/api/search?q="+run).json())
    browser.close()
    print("Publicação, busca, cadastro, metadados, nota e continuidade do áudio passaram.")

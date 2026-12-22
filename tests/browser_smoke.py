"""Actual browser smoke test for the current prototype.
Run from repository root: python tests/browser_smoke.py
Playwright Chromium must be installed. Full feature acceptance is still pending.
"""
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import ssl
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "test-results"
OUT.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}"
START = datetime(2026, 12, 21, 8, tzinfo=timezone.utc)

def check_page(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, timezone_id="UTC",
                            has_touch=True, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE+"/") else route.abort())
    page.clock.install(time=START)
    page.clock.pause_at(START + timedelta(seconds=1))
    page.goto(BASE+"/")
    expect(page.get_by_text("Ready to train?")).to_be_visible()
    expect(page.locator("details").nth(0)).to_have_attribute("open", "")
    page.locator("#drill-wake").check()
    expect(page.locator("#drill-wake")).to_be_checked()
    page.reload()
    expect(page.locator("#drill-wake")).to_be_checked()
    for idx in range(3):
        details = page.locator("details").nth(idx)
        if details.get_attribute("open") is None:
            details.locator("summary").click()
        for box in details.locator("input").all():
            box.check()
    expect(page.get_by_text("Training complete!", exact=False)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "horizontal overflow"
    page.screenshot(path=str(OUT/f"today-{width}x{height}.png"), full_page=True)
    # Advance the clock and mark the following day as a school holiday.
    page.evaluate("""() => {
        const s=JSON.parse(localStorage.getItem('academy.v1'));
        s.schoolDays['2026-12-22']=false;
        localStorage.setItem('academy.v1',JSON.stringify(s));
    }""")
    page.reload()  # Load the externally injected fixture before the clock changes.
    page.clock.fast_forward(24*60*60*1000)
    assert page.evaluate("new Date().toISOString().slice(0,10)") == "2026-12-22"
    page.reload()
    expect(page.locator("#drill-bag")).to_have_count(0)
    expect(page.locator("#drill-homework")).to_have_count(0)
    expect(page.locator("#drill-wake")).not_to_be_checked()
    assert not errors, errors
    page.goto(BASE+"/review/")
    expect(page.locator(".sample")).to_have_count(62)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "review overflow"
    assert page.locator("svg").count() == 62
    assert page.evaluate("""async () => {
      const [b,n] = await Promise.all([document.fonts.load("400 20px Bangers"), document.fonts.load("600 20px Nunito")]);
      return b.length > 0 && n.length > 0;
    }"""), "local fonts did not load"
    assert not errors, errors
    page.screenshot(path=str(OUT/f"svg-review-{width}x{height}.png"), full_page=True)
    page.goto(BASE+"/review/environments.html")
    expect(page.locator("figure")).to_have_count(5)
    page.wait_for_function("""() => [...document.querySelectorAll('figure img')].every(img => img.complete && img.naturalWidth===1440 && img.naturalHeight===810)""")
    assert page.locator("figure img").count() == 5
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "environment review overflow"
    assert not errors, errors
    page.screenshot(path=str(OUT/f"environment-review-{width}x{height}.png"), full_page=True)
    page.goto(BASE+"/review/app.html")
    stored = page.evaluate("localStorage.getItem('academy.v1')")
    for tab in ["Today","Homework","Hero","Match"]:
        page.locator(f'nav button[data-tab="{tab}"]').click()
        expect(page.locator(f'nav button[data-tab="{tab}"]')).to_have_attribute("aria-current","page")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{tab} preview overflow"
        assert not errors, errors
        if tab == "Hero":
            page.wait_for_function("""() => {const imgs=[...document.querySelectorAll('.theme-select img')];return imgs.length===5&&imgs.every(img=>img.complete&&img.naturalWidth===1440&&img.naturalHeight===810)}""")
            page.locator(".theme-select img").evaluate_all("imgs => Promise.all(imgs.map(img => img.decode()))")
        page.screenshot(path=str(OUT/f"preview-{tab.lower()}-{width}x{height}.png"), full_page=False)
    # All five painted themes must actually load from the repository and keep
    # a separately rendered, unwarped SVG character in the Today banner.
    for theme in ["Academy","Dojo Village","Cyber City","Sky Isles","Star Forge"]:
        page.locator('nav button[data-tab="Hero"]').click()
        page.locator(f'[data-theme="{theme}"]').click()
        page.locator('nav button[data-tab="Today"]').click()
        page.wait_for_function("""() => {const img=document.querySelector('.hero-banner img');return img.complete && img.naturalWidth===1440 && img.naturalHeight===810}""")
        expect(page.locator('.hero-banner .banner-hero svg')).to_have_count(1)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), theme
        assert page.locator('.hero-banner img').evaluate("(img) => getComputedStyle(img).objectFit")=="cover"
        page.screenshot(path=str(OUT/f"hybrid-{theme.lower().replace(' ','-')}-{width}x{height}.png"), full_page=False)
    page.locator('nav button[data-tab="Homework"]').click()
    for checkbox in page.locator('input[data-step]').all():
        checkbox.check()
    expect(page.get_by_text("Homework drill complete.")).to_be_visible()
    page.locator('[data-minutes="10"]').click()
    page.locator('[data-timer="start"]').click()
    page.clock.fast_forward(10*60*1000)
    expect(page.locator('#timer-label')).to_have_text("TIME!")
    page.locator('[data-timer="extend"]').click()
    expect(page.locator('#timer-label')).to_have_text("5:00")
    page.locator('[data-timer="finish"]').click()
    page.locator('nav button[data-tab="Hero"]').click()
    page.locator('[data-style="sharp"]').click()
    expect(page.locator("#hair")).to_have_value("Wild")
    locked = page.locator("#hair option",has_text="Surge · Win 3 matches")
    expect(locked).to_have_attribute("disabled","")
    assert locked.evaluate("(option) => option.disabled"), "Surge must be natively disabled"
    page.locator('[data-builder-group="Face and hair"] summary').click()
    page.locator('#eyeStyle').select_option('Gentle')
    page.locator('#mouth').select_option('Grin')
    page.locator('#skin').select_option('Deep')
    page.locator('[data-style="classic"]').click()
    expect(page.locator('#hair')).to_have_value("Mop")
    expect(page.locator('#eyeStyle')).to_have_value("Gentle")
    expect(page.locator('#mouth')).to_have_value("Grin")
    expect(page.locator('#skin')).to_have_value("Deep")
    page.locator('[data-builder-group="Soccer kit"] summary').click()
    gold = page.locator('#pattern option',has_text="gold · Win 6 matches")
    assert gold.evaluate("(option) => option.disabled")
    page.locator('[data-avatar="number"]').fill('23')
    page.locator('[data-avatar="number"]').press('Tab')
    expect(page.locator('.hero-card svg text')).to_have_text("23")
    page.locator('[data-outfit="wizard"]').click()
    expect(page.locator('[data-outfit="wizard"]')).to_have_attribute("aria-pressed","true")
    page.locator('[data-builder-group="Wizard accessories"] summary').click()
    page.locator('[data-avatar="hat"]').check()
    page.locator('#scarf').select_option('Tide')
    page.locator('#robe').select_option('Forest')
    expect(page.locator('.hero-card svg')).to_have_attribute('aria-label', 'classic hero, Mop, wizard outfit, hat, scarf')
    expect(page.locator('.hero-card svg text')).to_have_count(0)
    expect(page.locator('[data-avatar="magpie"]')).to_be_disabled()
    page.evaluate("window.scrollTo(0,0)")
    page.locator(".theme-select img").evaluate_all("imgs => Promise.all(imgs.map(img => img.decode()))")
    page.screenshot(path=str(OUT/f"preview-wizard-{width}x{height}.png"), full_page=False)
    assert page.evaluate("localStorage.getItem('academy.v1')") == stored, "design preview touched live data"
    assert not errors, errors
    page.close()
    print(f"PASS: {width}x{height} routine completion, reload, holiday, SVG review, all five environments, local fonts, four-tab preview, timer and builder, no page errors")

def check_offline(browser):
    # This HTTPS server uses a disposable self-signed test-only certificate.
    # The browser launch flag is limited to this test environment.
    with TemporaryDirectory() as tmp:
        cert, key = Path(tmp)/"cert.pem", Path(tmp)/"key.pem"
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes",
                        "-keyout", str(key), "-out", str(cert), "-days", "1",
                        "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"],
                       check=True, capture_output=True)
        secure = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
        ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ssl_context.load_cert_chain(certfile=str(cert), keyfile=str(key))
        secure.socket = ssl_context.wrap_socket(secure.socket, server_side=True)
        Thread(target=secure.serve_forever, daemon=True).start()
        try:
            context = browser.new_context(viewport={"width": 820, "height": 1180}, ignore_https_errors=True, timezone_id="UTC")
            page = context.new_page()
            page.clock.install(time=START)
            page.clock.pause_at(START+timedelta(seconds=1))
            page.goto(f"https://localhost:{secure.server_port}/")
            expect(page.get_by_text("Ready to train?")).to_be_visible()
            page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=30000)
            page.locator("#drill-wake").check()
            context.set_offline(True)
            page.reload()
            expect(page.locator("#drill-wake")).to_be_checked()
            page.locator("#drill-teeth").check()
            expect(page.locator("#drill-teeth")).to_be_checked()
            assert page.evaluate("""async () => {
              for (const file of ["fonts/Bangers-Regular.ttf", "fonts/Nunito-Variable.ttf", "fonts/fonts.css", "art/environments.mjs", "art/environments/academy.webp", "art/environments/dojo-village.webp", "art/environments/cyber-city.webp", "art/environments/sky-isles.webp", "art/environments/star-forge.webp"]) {
                if (!(await fetch(file)).ok) return false;
              }
              return true;
            }"""), "local fonts or environment paintings were not cached"
            page.screenshot(path=str(OUT/"today-offline.png"), full_page=True)
            context.close()
            print("PASS: HTTPS service worker installation, offline reload, local fonts, all five paintings and local routine completion")
        finally:
            secure.shutdown()

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--ignore-certificate-errors"])
        for size in [(820,1180), (1180,820)]:
            check_page(browser, *size)
        check_offline(browser)
        browser.close()
finally:
    server.shutdown()

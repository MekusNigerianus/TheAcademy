"""Actual browser smoke test for the current prototype.
Run from repository root: python tests/browser_smoke.py
Playwright Chromium must be installed. Full feature acceptance is still pending.
"""
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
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
    assert not errors, errors
    page.screenshot(path=str(OUT/f"svg-review-{width}x{height}.png"), full_page=True)
    page.close()
    print(f"PASS: {width}x{height} routine completion, reload, holiday, SVG review, no page errors")

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for size in [(820,1180), (1180,820)]:
            check_page(browser, *size)
        browser.close()
finally:
    server.shutdown()

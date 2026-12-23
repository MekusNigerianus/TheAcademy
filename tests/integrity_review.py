"""Actual browser sign-off renders. Isolated fictional data at iPad sizes."""
from datetime import datetime, timezone
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'integrity-review-renders'
OUT.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/review/integrity.html'
NOW=datetime(2026,12,22,18,0,tzinfo=timezone.utc)
def capture(page,name):
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),name
    assert page.evaluate("document.fonts.check('20px Bangers') && document.fonts.check('20px Nunito')")
    if page.locator('dialog').evaluate('(el)=>el.open'):
        assert page.locator('dialog').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
        assert page.locator('dialog').evaluate('(el)=>el.getBoundingClientRect().bottom <= innerHeight+1')
    if page.locator('#settings').count():
        assert page.locator('#settings').evaluate("el=>Array.from(el.querySelectorAll('label,select,input,button')).filter(x=>x.getClientRects().length).every(x=>x.getBoundingClientRect().left>=el.getBoundingClientRect().left-1 && x.getBoundingClientRect().right<=el.getBoundingClientRect().right+1)")
    page.screenshot(path=str(OUT/name),full_page=bool(page.locator('#settings').count()))
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(820,1180),(1180,820)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True,timezone_id='UTC',reduced_motion='reduce')
        page=ctx.new_page();errors=[];external=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:external.append(r.url) if not r.url.startswith(f'http://127.0.0.1:{server.server_port}/') else None)
        page.clock.install(time=NOW);page.clock.pause_at(NOW)
        page.goto(URL)
        expect(page.locator('#score')).to_have_text('3 / 8')
        expect(page.locator('.banner-hero svg')).to_be_visible()
        expect(page.locator('.hero-banner img')).to_have_js_property('complete',True)
        capture(page,f'today-{w}x{h}.png')
        page.locator('#reminder').check();expect(page.locator('#score')).to_have_text('3 / 8')
        page.locator('[data-self=play]').check();expect(page.locator('#score')).to_have_text('4 / 8')
        page.locator('[data-self=play]').uncheck();expect(page.locator('#score')).to_have_text('3 / 8')
        page.locator('[data-drill=piano]').click()
        capture(page,f'timer-{w}x{h}.png')
        page.locator('[data-timer-start]').click();page.clock.fast_forward(15*60*1000+1000)
        expect(page.locator('#timer')).to_have_text('TIME!')
        expect(page.locator('#score')).to_have_text('3 / 8')
        page.locator('input[name=minutes]').fill('15');page.locator('#minutes-form button[type=submit]').click()
        expect(page.locator('#score')).to_have_text('4 / 8')
        page.locator('[data-drill=homework]').click();capture(page,f'milestones-{w}x{h}.png')
        page.locator('[data-step="2"]').check();page.locator('[data-step="3"]').check()
        expect(page.locator('#score')).to_have_text('4 / 8')
        page.locator('[data-finish]').click();expect(page.locator('#score')).to_have_text('5 / 8')
        page.locator('[data-drill=homework]').click();page.locator('[data-step="3"]').uncheck()
        page.locator('[data-close]').click();expect(page.locator('#score')).to_have_text('4 / 8')
        page.locator('[data-drill=screens]').click();capture(page,f'window-{w}x{h}.png')
        page.locator('[data-window=changed]').click();capture(page,f'ready-{w}x{h}.png')
        page.locator('[data-claim]').click();expect(page.locator('#score')).to_have_text('4 / 8')
        expect(page.get_by_text('1 waiting for a coach check. Carry on with your day.')).to_be_visible()
        capture(page,f'pending-{w}x{h}.png')
        assert page.evaluate("localStorage.getItem('academy.v1')===null")
        page.goto(URL+'?view=coach');capture(page,f'coach-time-{w}x{h}.png')
        page.locator('[data-select=screens]').click();page.evaluate('window.scrollTo(0,0)');capture(page,f'coach-options-{w}x{h}.png')
        page.locator('select[name=mode]').select_option('review');page.locator('#settings button[type=submit]').click()
        expect(page.get_by_role('status')).to_have_text('Saved in this preview.')
        page.locator('[data-tab=checkins]').click();capture(page,f'coach-checkins-{w}x{h}.png')
        expect(page.locator('#score')).to_have_text('3 / 8 drills')
        page.locator('[data-reviewed=bag]').click();expect(page.locator('#score')).to_have_text('3 / 8 drills')
        page.locator('[data-confirm=screens]').click();expect(page.locator('#score')).to_have_text('4 / 8 drills')
        page.locator('[data-tab=weekly]').click();capture(page,f'weekly-review-{w}x{h}.png')
        assert page.evaluate("localStorage.getItem('academy.v1')===null")
        assert not errors, errors
        assert not external, external
        print(f'PASS {w}x{h}: child checks, timer, milestone correction, coach review/confirm, settings, isolation, fonts, no errors')
        ctx.close()
    browser.close()
server.shutdown()

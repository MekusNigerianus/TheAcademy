"""Render and exercise isolated task manager sign-off preview at iPad sizes."""
from datetime import datetime, timezone
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'task-review-renders'
OUT.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/review/task-manager.html'
NOW=datetime(2026,12,22,15,0,tzinfo=timezone.utc)
def capture(page,name):
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),name
    assert page.evaluate("document.fonts.check('20px Bangers') && document.fonts.check('20px Nunito')"),'Local fonts'
    if page.locator('dialog').evaluate('(el)=>el.open'):
        assert page.locator('dialog').evaluate('(el)=>el.scrollWidth <= el.clientWidth+1')
        assert page.locator('dialog').evaluate('(el)=>el.getBoundingClientRect().bottom <= innerHeight+1')
    page.screenshot(path=str(OUT/name))
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(820,1180),(1180,820)]:
        context=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True,timezone_id='UTC',reduced_motion='reduce')
        page=context.new_page(); errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.clock.install(time=NOW);page.clock.pause_at(NOW)
        page.goto(URL)
        expect(page.get_by_role('heading',name='Ready to train?')).to_be_visible()
        expect(page.locator('.banner-hero svg')).to_be_visible()
        expect(page.locator('.hero-banner img')).to_have_js_property('complete',True)
        capture(page,f'today-{w}x{h}.png')
        score=page.locator('.cards > .panel').first.locator('strong').inner_text()
        page.locator('[data-add="once"]').click()
        expect(page.locator('#personal-form')).to_be_visible()
        capture(page,f'add-task-{w}x{h}.png')
        page.locator('[data-kind="project"]').click()
        capture(page,f'add-project-{w}x{h}.png')
        page.locator('[data-kind="goal"]').click()
        capture(page,f'add-goal-{w}x{h}.png')
        page.locator('[data-kind="once"]').click()
        page.locator('#personal-form input[name="title"]').fill('Sample reminder')
        page.locator('#personal-form button[type="submit"]').click()
        expect(page.get_by_text('Sample reminder',exact=True)).to_be_visible()
        page.get_by_role('checkbox',name='Sample reminder').check()
        assert page.locator('.cards > .panel').first.locator('strong').inner_text()==score
        page.get_by_role('button',name='Edit Sample reminder').click()
        page.locator('#personal-form input[name="title"]').fill('Sample updated')
        page.locator('#personal-form button[type="submit"]').click()
        expect(page.get_by_text('Sample updated',exact=True)).to_be_visible()
        page.locator('[data-progress="reading"]').click()
        capture(page,f'log-goal-{w}x{h}.png')
        page.locator('input[name="value"]').fill('94')
        page.locator('#progress-form button[type="submit"]').click()
        expect(page.get_by_text('94 / 240',exact=True)).to_be_visible()
        page.locator('nav [data-tab="Homework"]').click()
        expect(page.get_by_role('heading',name='Science project')).to_be_visible()
        capture(page,f'homework-{w}x{h}.png')
        page.locator('[data-project="science"][data-step="3"]').check()
        expect(page.get_by_text('3/5',exact=True)).to_be_visible()
        page.goto(URL+'?view=coach')
        expect(page.locator('#coach-form')).to_be_visible()
        capture(page,f'coach-days-{w}x{h}.png')
        page.locator('input[name="days"][value="1"]').check()
        page.locator('#coach-form button[type="submit"]').click()
        expect(page.get_by_text('Saved in this preview.')).to_be_visible()
        page.locator('[data-coach-tab="schedule"]').click()
        expect(page.locator('#schedule-form')).to_be_visible()
        page.goto(URL+'?stage=1')
        expect(page.get_by_role('heading',name='My tasks')).to_be_visible()
        assert page.get_by_role('heading',name='My goals').count()==0
        page.locator('[data-add="once"]').click()
        assert page.locator('[data-kind]').count()==0
        assert not errors,errors
        print(f'PASS {w}x{h}: actual review interactions, stage 1, score separation, project and goal controls, coach days; no page errors')
        context.close()
    browser.close()
server.shutdown()

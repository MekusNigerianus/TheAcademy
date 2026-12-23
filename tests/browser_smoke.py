"""Actual browser smoke test for the current prototype.
Run from repository root: python tests/browser_smoke.py
Playwright Chromium must be installed. Physical iPad acceptance is separate.
"""
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import ssl
import json
import os
import traceback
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

def setup_profile(page, setup=None):
    page.locator('input[name="name"]').fill("Sample Player")
    page.locator('input[name="pin"]').fill("1234")
    if setup is not None:
        page.locator('input[name="setup"]').set_input_files({"name": "fixture.json", "mimeType": "application/json", "buffer": json.dumps(setup).encode()})
    page.get_by_role("button", name="Start training").click()
    expect(page.get_by_text("Ready to train?")).to_be_visible()

def press_logo(page):
    page.locator("#logo").scroll_into_view_if_needed()
    box = page.locator("#logo").bounding_box()
    page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
    page.mouse.down()
    page.clock.run_for(1850)
    page.mouse.up()
    expect(page.locator("#pin-form")).to_be_visible()

def parent_access(page):
    press_logo(page)
    page.locator('#pin-form input[name="pin"]').fill("1234")
    page.locator('#pin-form button[type="submit"]').click()
    expect(page.get_by_text("Coach settings")).to_be_visible()

def capture_chapter(page, filename):
    # The fixed navigation stays visible in the app, while the art-only
    # capture excludes its overlay. Confirm the ending is actually reachable.
    page.evaluate("document.fonts.ready")
    assert page.evaluate("""() => {
      const art=document.querySelector('.chronicle-art');
      const nav=document.querySelector('#tabs');
      window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
      return art.getBoundingClientRect().bottom <= nav.getBoundingClientRect().top;
    }"""), "Final manga panel cannot scroll above the bottom navigation"
    assert page.evaluate("""() => [...document.querySelectorAll('.chronicle-art text[data-fit-width]')]
      .every(t => !t.hasAttribute('textLength') && t.getComputedTextLength() <= Number(t.dataset.fitWidth))"""), "Manga caption overflow or stretched glyphs"
    page.locator(".chronicle-art").screenshot(path=str(OUT/filename),style="#tabs { visibility: hidden !important; }")

def open_builder_group(page, name):
    group=page.locator(f'details[data-builder-group="{name}"]')
    if group.get_attribute("open") is None: group.locator("summary").click()


def check_accessory_builder(page, width, height):
    # Real production controls and shared SVG, not the isolated visual preview.
    page.locator('[data-outfit="wizard"]').click()
    open_builder_group(page,"Wizard accessories")
    page.locator('[data-avatar="hat"]').check()
    page.locator('#scarf').select_option('Tide')
    page.locator('#robe').select_option('Forest')
    open_builder_group(page,"Face and hair")
    page.locator('#glasses').select_option('Square')
    page.locator('[data-avatar="headband"]').check()
    card=page.locator('.hero-card svg')
    for style,hair in [('soft','Twists'),('sharp','Locs'),('classic','Cornrows')]:
        page.locator(f'[data-style="{style}"]').click()
        page.locator('#hair').select_option(hair)
        for part in ['scarf','hat','glasses','robe']:
            expect(card.locator(f'[data-accessory="{part}"]')).to_be_visible()
        expect(card.locator('[data-fabric="stat-hero-scarf-knot"]')).to_have_count(1)
        expect(card.locator('g[clip-path="url(#stat-hero-hatclip)"]')).to_have_count(2)
        page.locator('[data-avatar="hat"]').uncheck()
        expect(card.locator('[data-accessory="hat"]')).to_have_count(0)
        expect(card.locator('g[clip-path="url(#stat-hero-hatclip)"]')).to_have_count(0)
        page.locator('[data-avatar="hat"]').check()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        card.screenshot(path=str(OUT/f"accessory-{style}-{width}x{height}.png"))
    for palette in ['Ember','Dusk','Spring','Rose','Tide']:
        page.locator('#scarf').select_option(palette)
        expect(card.locator('[data-accessory="scarf"]')).to_be_visible()
    page.reload()
    page.locator('[data-tab="Hero"]').click()
    expect(card).to_have_attribute('aria-label','classic hero, Cornrows, wizard outfit, hat, glasses, scarf')
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=str(OUT/f"production-accessory-builder-{width}x{height}.png"))
    page.locator('[data-tab="Today"]').click()
    expect(page.locator('.banner-hero [data-accessory="scarf"]')).to_be_visible()
    page.locator('[data-tab="Hero"]').click()
    page.locator('[data-outfit="soccer"]').click()
    expect(card.locator('[data-accessory="scarf"], [data-accessory="hat"], [data-accessory="robe"]')).to_have_count(0)
    expect(card.locator('text')).to_have_text('7')
    # Restore the pre-check cosmetic selection for the rest of the suite.
    page.locator('#hair').select_option('Mop')
    open_builder_group(page,"Face and hair")
    page.locator('#glasses').select_option('none')
    page.locator('[data-avatar="headband"]').uncheck()
    print(f"PASS: {width}x{height} actual wizard accessory controls, all styles/palettes, hat clipping, persistence, Today avatar and soccer kit")


FIXTURE={
 "academySetup":1,
 "routines":[
  {"id":"wake","label":"Get ready for training","group":"Morning","stat":"PAC"},
  {"id":"teeth","label":"Brush teeth","group":"Morning","stat":"DEF"},
  {"id":"bag","label":"Pack school bag","group":"Morning","stat":"DEF","schoolOnly":True},
  {"id":"homework","label":"Complete homework","group":"After school","stat":"VIS","schoolOnly":True},
  {"id":"play","label":"Move and play","group":"After school","stat":"STA"},
  {"id":"read","label":"Read a book","group":"Evening","stat":"IQ"}],
 "events":[{"id":"club","label":"Example practice","time":"16:30","days":[1,2]}],
 "school":{"daysOff":["2026-12-22"]},
 "weather":{"town":"Example Town","latitude":10,"longitude":20},
 "season":{"name":"Sample season","endDate":"2027-03-20"}
}
ENDPOINT="https://script.google.com/macros/s/fictional-test-only/exec"
TOKEN="fixture-token-not-a-real-secret"
def check_page(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, timezone_id="UTC",
                            has_touch=True, device_scale_factor=1)
    errors,posts=[],[]
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    dates=[(START+timedelta(days=i)).strftime("%Y-%m-%d") for i in range(40)]
    def route_request(route):
        url=route.request.url
        if url.startswith(BASE+"/"): route.continue_()
        elif url.startswith("https://api.open-meteo.com/v1/forecast"):
            route.fulfill(json={"daily":{"time":dates,"temperature_2m_min":[44]+[60]*39,"temperature_2m_max":[65]*40,
              "precipitation_probability_max":[20,80]+[0]*38,"snowfall_sum":[0]*40,"weather_code":[3]*40}},headers={"Access-Control-Allow-Origin":"*"})
        elif url.startswith("https://geocoding-api.open-meteo.com/v1/search"):
            route.fulfill(json={"results":[{"name":"Example Town","latitude":10,"longitude":20}]},headers={"Access-Control-Allow-Origin":"*"})
        elif url==ENDPOINT and route.request.method=="POST":
            posts.append(json.loads(route.request.post_data));route.fulfill(status=200,body="ok",headers={"Access-Control-Allow-Origin":"*"})
        else: route.abort()
    page.route("**/*",route_request)
    page.clock.install(time=START)
    page.clock.pause_at(START + timedelta(seconds=1))
    page.goto(BASE+"/")
    setup_profile(page,FIXTURE)
    expect(page.get_by_text("Example practice",exact=False)).to_be_visible()
    expect(page.get_by_text("Sample season",exact=True)).to_be_visible()
    expect(page.locator("#drill-weather-jacket")).to_be_visible()
    expect(page.get_by_text("ready for training",exact=False)).to_be_visible()
    expect(page.locator("details[data-group]").nth(0)).to_have_attribute("open","")
    page.locator('[data-tab="Match"]').click()
    expect(page.get_by_text("Your story starts here")).to_be_visible()
    expect(page.locator(".chronicle-art")).to_have_count(0)
    page.locator('[data-tab="Homework"]').click()
    expect(page.get_by_text("Unlocks on day 7.",exact=False)).to_be_visible()
    page.locator('[data-tab="Today"]').click()
    page.locator("#drill-wake").check()
    page.reload()
    expect(page.locator("#drill-wake")).to_be_checked()
    for group in ["Morning","After school","Evening"]:
        details=page.locator(f'details[data-group="{group}"]')
        if details.get_attribute("open") is None: details.locator("summary").click()
        for checkbox in details.locator("input").all(): checkbox.check()
    expect(page.get_by_text("Training complete!",exact=False)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=str(OUT/f"today-{width}x{height}.png"),full_page=True)
    # Parent settings are only available after the long press and correct PIN.
    press_logo(page)
    page.locator('#pin-form input[name="pin"]').fill("4321")
    page.locator('#pin-form button[type="submit"]').click()
    expect(page.get_by_text("Incorrect PIN.")).to_be_visible()
    page.locator('#pin-form input[name="pin"]').fill("1234")
    page.locator('#pin-form button[type="submit"]').click()
    expect(page.get_by_text("Coach settings")).to_be_visible()
    page.locator('[data-parent-tab="Schedule"]').click()
    expect(page.locator("#modal").get_by_text("Example practice",exact=True)).to_be_visible()
    page.locator('[data-parent-tab="Link"]').click()
    page.locator('input[name="enabled"]').check()
    page.locator('input[name="endpoint"]').fill(ENDPOINT)
    page.locator('input[name="token"]').fill(TOKEN)
    page.locator('form[data-parent-form="summary"] button[type="submit"]').click()
    expect(page.get_by_text("Saved on this device.")).to_be_visible()
    page.locator('[data-action="send"]').click()
    expect(page.get_by_text("Submitted. Check the Sheet to confirm.")).to_be_visible()
    assert len(posts)==1 and set(posts[0])=={"academySummary","sentOn","weeks","token"}
    assert set(posts[0]["weeks"][0])=={"week","wins","daysRecorded","drillsCompleted","drillsApplicable","restDays","matchWon"}
    assert posts[0]["token"]==TOKEN and "Sample Player" not in json.dumps(posts[0])
    page.locator('[data-action="send"]').click()
    expect(page.get_by_text("Already attempted today.")).to_be_visible()
    assert len(posts)==1
    page.locator('[data-action="exit"]').click()
    page.clock.fast_forward(24*60*60*1000)
    page.reload()
    expect(page.get_by_text("No school today")).to_be_visible()
    expect(page.locator("#drill-bag")).to_have_count(0)
    expect(page.locator("#drill-homework")).to_have_count(0)
    expect(page.locator("#drill-wake")).not_to_be_checked()
    expect(page.locator("#drill-weather-jacket")).to_be_visible()
    expect(page.get_by_text("Bring a raincoat.",exact=False)).to_be_visible()
    # Jump to day 28 with the clock still under Playwright control.
    for _ in range(3): page.clock.fast_forward(9*24*60*60*1000)
    page.reload()
    for title in ["Homework Helper","Focus Timer and Team Talk","Plan Ahead"]:
        expect(page.locator("#modal h2")).to_have_text(title)
        assert page.locator("dialog[open]").count()==1
        page.locator("#modal [data-continue]").click()
    expect(page.locator("dialog[open]")).to_have_count(0)
    page.locator('[data-tab="Homework"]').click()
    page.locator('input[name="title"]').fill("Sample task")
    page.locator('select[name="template"]').select_option("homework")
    page.locator("#task-form button[type=submit]").click()
    for checkbox in page.locator('input[data-step]').all(): checkbox.check()
    expect(page.get_by_text("Homework drill complete.")).to_be_visible()
    page.locator('[data-minutes="10"]').click()
    page.locator('[data-timer="start"]').click()
    page.clock.fast_forward(10*60*1000)
    expect(page.locator('#timer-label')).to_have_text("TIME!")
    page.locator('[data-timer="extend"]').click()
    expect(page.locator('#timer-label')).to_have_text("5:00")
    page.locator('[data-timer="finish"]').click()
    page.locator('[data-tab="Today"]').click()
    page.locator('details[data-group="After school"] summary').click()
    expect(page.locator("#drill-homework")).to_be_checked()
    page.locator('[data-tab="Hero"]').click()
    page.locator('[data-style="sharp"]').click()
    expect(page.locator("#hair")).to_have_value("Wild")
    expect(page.locator("#hair option",has_text="Surge · Win 3 matches")).to_have_attribute("disabled","")
    page.locator('[data-builder-group="Face and hair"] summary').click()
    page.locator("#eyeStyle").select_option("Gentle")
    page.locator("#mouth").select_option("Grin")
    page.locator('[data-style="classic"]').click()
    expect(page.locator("#hair")).to_have_value("Mop")
    expect(page.locator("#eyeStyle")).to_have_value("Gentle")
    expect(page.locator("#mouth")).to_have_value("Grin")
    page.locator('[data-draw="open"]').click()
    canvas=page.locator("#drawing-pad")
    expect(canvas).to_be_visible()
    box=canvas.bounding_box()
    page.mouse.move(box["x"]+40,box["y"]+40)
    page.mouse.down()
    page.mouse.move(box["x"]+100,box["y"]+110,steps=8)
    page.mouse.up()
    page.locator('[data-use]').click()
    expect(page.locator(".hero-card img.drawing-avatar")).to_be_visible()
    page.reload()
    page.locator('[data-tab="Hero"]').click()
    expect(page.locator(".hero-card img.drawing-avatar")).to_be_visible()
    page.locator('[data-draw="switch"]').click()
    check_accessory_builder(page,width,height)
    for theme in ["Academy","Dojo Village","Cyber City","Sky Isles","Star Forge"]:
        page.locator(f'[data-theme="{theme}"]').click()
        page.locator('[data-tab="Today"]').click()
        page.wait_for_function("() => {const img=document.querySelector('.hero-banner img');return img.complete && img.naturalWidth===1440}")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator('[data-tab="Hero"]').click()
    page.locator('[data-tab="Match"]').click()
    # Actual closed history is archived even if later hero/theme edits occur.
    chapter_dates = page.locator("#chapter-week option").evaluate_all("opts => opts.map(o => o.value)")
    assert len(chapter_dates)>=4,chapter_dates
    page.locator("#chapter-week").select_option("2026-12-21")
    expect(page.locator(".chronicle-art > svg")).to_be_visible()
    expect(page.locator(".chronicle-art > svg > desc")).to_contain_text("1 day won")
    before = page.evaluate("JSON.parse(localStorage.getItem('academy.v1')).chapters['2026-12-21']")
    assert before["theme"]=="Academy"
    assert page.locator(".chronicle-art svg[viewBox='-24 0 238 692']").count()==1
    page.wait_for_function("""() => [...document.querySelectorAll('.chronicle-art image')].some(i => i.getAttribute('href').endsWith('academy.webp'))""")
    capture_chapter(page, f"manga-{width}x{height}.png")
    page.reload()
    page.locator('[data-tab="Match"]').click()
    page.locator("#chapter-week").select_option("2026-12-21")
    assert page.evaluate("JSON.parse(localStorage.getItem('academy.v1')).chapters['2026-12-21']") == before
    for tab in ["Today","Homework","Hero","Match"]:
        page.locator(f'[data-tab="{tab}"]').click()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),tab
        page.screenshot(path=str(OUT/f"production-{tab.lower()}-{width}x{height}.png"),full_page=False)
    assert not errors,errors
    print(f"PASS: production {width}x{height}, setup and schedule, school holiday, cold/rain jacket, PIN, summary keys, queued unlocks, homework/timer, drawing/persistence, all themes and four tabs")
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


def check_task_manager(browser, width, height):
    page = browser.new_page(viewport={"width":width,"height":height}, timezone_id="UTC", has_touch=True, device_scale_factor=1)
    errors=[]
    page.on("pageerror",lambda exc: errors.append(str(exc)))
    page.clock.install(time=START)
    page.clock.pause_at(START+timedelta(seconds=1))
    page.goto(BASE+"/")
    setup_profile(page, {"academySetup":1,"school":{"daysOff":["2026-12-22"]}})
    saved=lambda:page.evaluate("JSON.parse(localStorage.getItem('academy.v1'))")
    baseline=saved()
    page.locator('[data-personal-add="once"]').click()
    expect(page.locator('[data-personal-kind="project"]')).to_have_count(0)
    page.locator('#personal-form [name="title"]').fill("Return library book")
    page.locator('#personal-form [name="due"]').fill("2026-12-22")
    page.locator('#personal-form button[type="submit"]').click()
    expect(page.get_by_text("Return library book",exact=True)).to_be_visible()
    page.locator('[data-personal-once]').check()
    assert saved()["xp"]==baseline["xp"] and saved()["days"]==baseline["days"]
    page.reload()
    expect(page.locator('[data-personal-once]')).to_be_checked()
    page.locator('[data-personal-once]').uncheck()
    page.get_by_role("button",name="Edit Return library book").click()
    page.locator('#personal-form [name="title"]').fill("Pack library book")
    page.locator('#personal-form [name="due"]').fill("2026-12-23")
    page.locator('#personal-form button[type="submit"]').click()
    expect(page.get_by_text("Pack library book",exact=True)).to_be_visible()
    # Real parent gate and recurring scored drill, with empty weekday validation.
    parent_access(page)
    routine=page.locator('form[data-parent-form="routine"]')
    routine.locator('[name="label"]').fill("Example practice")
    routine.locator('[name="group"]').select_option("After school")
    routine.locator('[name="stat"]').select_option("STA")
    routine.locator('[name="time"]').fill("16:30")
    routine.locator('[name="repeat"]').select_option("custom")
    routine.locator('button[type="submit"]').click()
    expect(page.locator('.admin-message')).to_contain_text("Choose at least one valid day")
    for day in [1,2,4]: routine.locator(f'[name="days"][value="{day}"]').check()
    routine.locator('[name="skip"]').check()
    page.screenshot(path=str(OUT/f"task-coach-days-{width}x{height}.png"))
    routine.locator('button[type="submit"]').click()
    expect(page.locator('.admin-message')).to_have_text("Saved on this device.")
    row=saved()["routines"][-1];rid=row["id"]
    assert row["days"]==[1,2,4] and row["schoolOnly"]
    page.locator('[data-action="exit"]').click()
    expect(page.locator(f'#drill-{rid}')).to_have_count(1)
    page.locator('details[data-group="After school"] summary').click()
    page.locator(f'#drill-{rid}').check()
    prior=saved()["days"]["2026-12-21"]
    # The only allowed rollover change is expiry of a transient log-batch marker.
    prior.pop("integrityBatch",None)
    page.clock.fast_forward(24*60*60*1000)
    page.reload()
    expect(page.get_by_text("No school today")).to_be_visible()
    expect(page.locator(f'#drill-{rid}')).to_have_count(0)
    page.clock.fast_forward(24*60*60*1000)
    page.reload()
    expect(page.locator(f'#drill-{rid}')).to_have_count(0)
    page.clock.fast_forward(24*60*60*1000)
    page.reload()
    expect(page.locator(f'#drill-{rid}')).to_have_count(1)
    assert saved()["days"]["2026-12-21"]==prior
    # Move to stage 4 with the real staged unlock queue.
    for _ in range(3): page.clock.fast_forward(9*24*60*60*1000)
    page.reload()
    for title in ["Homework Helper","Focus Timer and Team Talk","Plan Ahead"]:
        expect(page.locator("#modal h2")).to_have_text(title)
        page.locator("#modal [data-continue]").click()
    before=saved()
    page.locator('[data-personal-add="once"]').click()
    page.locator('[data-personal-kind="project"]').click()
    page.locator('#personal-form [name="title"]').fill("Science project")
    future=page.evaluate("new Date(Date.now()+3*86400000).toISOString().slice(0,10)")
    page.locator('#personal-form [name="due"]').fill(future)
    page.locator('#personal-form [name="steps"]').fill("Choose topic\nGather materials\nWrite report")
    page.locator('#personal-form [name="plan"]').check()
    page.screenshot(path=str(OUT/f"task-add-project-{width}x{height}.png"))
    page.locator('#personal-form button[type="submit"]').click()
    project=saved()["personalTasks"][-1]
    assert len(project["steps"])==3 and project["steps"][-1]["date"]==future
    page.locator('[data-personal-add="goal"]').click()
    page.locator('#personal-form [name="title"]').fill("Finish my book")
    page.locator('#personal-form [name="target"]').fill("240")
    page.screenshot(path=str(OUT/f"task-add-goal-{width}x{height}.png"))
    page.locator('#personal-form button[type="submit"]').click()
    page.locator('[data-personal-progress]').click()
    page.locator('#progress-form [name="value"]').fill("84")
    page.locator('#progress-form button[type="submit"]').click()
    expect(page.get_by_text("84 / 240",exact=True)).to_be_visible()
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=str(OUT/f"task-today-{width}x{height}.png"))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator('.task-section [data-tab="Homework"]').click()
    for step in page.locator('[data-personal-project]').all(): step.check()
    expect(page.get_by_text("Project finished. Nice planning!")).to_be_visible()
    page.screenshot(path=str(OUT/f"task-homework-{width}x{height}.png"))
    assert saved()["xp"]==before["xp"] and saved()["days"]==before["days"]
    page.reload()
    expect(page.get_by_text("84 / 240",exact=True)).to_be_visible()
    page.locator('[data-personal-progress]').click()
    page.locator('#progress-form [name="value"]').fill("240")
    page.locator('#progress-form button[type="submit"]').click()
    expect(page.get_by_text("Goal achieved!")).to_be_visible()
    page.locator('[data-personal-progress]').click()
    page.locator('#progress-form [name="value"]').fill("84")
    page.locator('#progress-form button[type="submit"]').click()
    expect(page.get_by_text("Goal achieved!")).to_have_count(0)
    # Export and restore through actual parent UI; current PIN is preserved.
    parent_access(page)
    page.locator('[data-parent-tab="Data"]').click()
    with page.expect_download() as download:
        page.locator('[data-action="export"]').click()
    backup=Path(download.value.path()).read_bytes()
    assert len(json.loads(backup)["state"]["personalTasks"])==3
    page.locator('[data-action="exit"]').click()
    page.get_by_role("button",name="Edit Pack library book").click()
    page.locator('[data-personal-remove]').click()
    page.locator('[data-personal-remove]').click()
    expect(page.get_by_text("Pack library book",exact=True)).to_have_count(0)
    parent_access(page)
    page.locator('[data-parent-tab="Data"]').click()
    import_form=page.locator('form[data-parent-form="import"]')
    import_form.locator('[name="file"]').set_input_files({"name":"fixture-backup.json","mimeType":"application/json","buffer":backup})
    import_form.locator('[name="pin"]').fill("1234")
    import_form.locator('button[type="submit"]').click()
    expect(page.locator('.admin-message')).to_have_text("Saved on this device.")
    page.locator('[data-action="exit"]').click()
    expect(page.get_by_text("Pack library book",exact=True)).to_be_visible()
    assert saved()["routines"][-1]["days"]==[1,2,4]
    assert not errors,errors
    page.close()
    print(f"PASS: {width}x{height} production personal tasks, recurrence, stage gates, project planning, goal correction, XP separation, reload, backup/restore, no page errors")


def check_manga_story(browser, width, height):
    page = browser.new_page(viewport={"width":width,"height":height}, timezone_id="UTC",has_touch=True,device_scale_factor=1)
    errors=[]
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.clock.install(time=START)
    page.clock.pause_at(START+timedelta(seconds=1))
    page.goto(BASE+"/")
    setup_profile(page)
    # Fictional history injected as a test fixture only; the production code
    # must calculate the finalized result, chapter, and cosmetic history.
    page.evaluate("""() => {
      const s=JSON.parse(localStorage.getItem('academy.v1'));
      s.started='2026-12-07';
      s.routines=[
        {id:'homework',label:'Complete homework',group:'After school',stat:'VIS',schoolOnly:true},
        {id:'ready',label:'Prepare for tomorrow',group:'Evening',stat:'DEF'}
      ];
      s.days={};
      for(let i=0;i<14;i++){
        const d=new Date(Date.UTC(2026,11,7+i,12)),key=d.toISOString().slice(0,10);
        const school=d.getUTCDay()>0&&d.getUTCDay()<6;
        const drills=s.routines.filter(r=>!r.schoolOnly||school);
        const winning=i<7?[0,2,4].includes(i):[7,8,10,11].includes(i);
        s.days[key]={drills,done:winning?Object.fromEntries(drills.map(r=>[r.id,true])):{},awarded:{}};
      }
      s.focusByWeek={'2026-12-14':'homework','2026-12-21':'ready'};
      s.hero={style:'soft',hair:'Twists',skin:'Deep',hairColor:'Midnight',number:7,
        outfit:'wizard',hat:true,glasses:'Round',scarf:'Tide',robe:'Dusk'};
      s.theme='Dojo Village';delete s.matches;delete s.chapters;
      localStorage.setItem('academy.v1',JSON.stringify(s));
    }""")
    page.reload()
    # Day 14 may queue the two introductory celebrations; dismiss in order.
    for title in ["Homework Helper","Focus Timer and Team Talk"]:
        expect(page.locator("#modal h2")).to_have_text(title)
        page.locator("#modal [data-continue]").click()
    page.locator('[data-tab="Match"]').click()
    expect(page.locator("#chapter-week")).to_have_value("2026-12-14")
    art=page.locator(".chronicle-art > svg")
    expect(art.locator(":scope > desc")).to_contain_text("Complete homework: 4 of 5 completed")
    expect(art.locator(":scope > desc")).to_contain_text("4 days won, versus 3 last week")
    expect(art.locator('svg[aria-label*="wizard outfit"]').first).to_be_visible()
    expect(art.locator('svg[aria-label*="soccer outfit"]')).to_have_count(1)
    expect(art.locator('svg[aria-label*="wizard outfit"] [data-accessory="scarf"]')).to_have_count(3)
    expect(art.locator('svg[aria-label*="wizard outfit"] [data-accessory="hat"]')).to_have_count(3)
    expect(art.locator('svg[aria-label*="soccer outfit"] [data-accessory="scarf"]')).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.wait_for_function("""async () => {
      const img=document.querySelector('.chronicle-art image');
      if(!img||!img.getAttribute('href').endsWith('dojo-village.webp'))return false;
      const bitmap=new Image();bitmap.src=img.getAttribute('href');await bitmap.decode();
      return bitmap.naturalWidth===1440;
    }""")
    capture_chapter(page, f"chronicles-strong-{width}x{height}.png")
    page.evaluate("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
    page.screenshot(path=str(OUT/f"chronicles-ending-{width}x{height}.png"))
    page.locator("#chapter-week").select_option("2026-12-07")
    expect(art.locator(":scope > desc")).to_contain_text("3 days won")
    capture_chapter(page, f"chronicles-challenging-{width}x{height}.png")
    assert not errors,errors
    print(f"PASS: {width}x{height} actual closed-week manga, recovery and drill counts, wardrobe, local paintings and archive")
    page.close()

def check_integrity(browser,width,height):
    context=browser.new_context(viewport={"width":width,"height":height},timezone_id="UTC",device_scale_factor=1,has_touch=True,reduced_motion="reduce")
    page=context.new_page();errors=[];external=[]
    page.on("pageerror",lambda exc:errors.append(str(exc)))
    page.on("request",lambda req:external.append(req.url) if not req.url.startswith(BASE+"/") else None)
    now=START+timedelta(hours=10); day="2026-12-21"
    page.clock.install(time=now);page.clock.pause_at(now+timedelta(seconds=1))
    def drill(id,label,group,stat,verification=None):
        return {"id":id,"label":label,"group":group,"stat":stat,**({"verification":verification} if verification else {})}
    setup={"academySetup":1,"routines":[
        drill("wake","Make my bed","Morning","PAC"),
        drill("teeth","Brush teeth","Morning","DEF"),
        drill("bag","Pack school bag","Morning","DEF",{"method":"coach","mode":"review"}),
        drill("homework","Complete homework","After school","VIS",{"method":"steps","steps":["Check assignments","Gather materials","Finish assignments","Review and pack"]}),
        drill("piano","Piano practice","After school","TEC",{"method":"time","target":15}),
        drill("play","Active play","After school","STA"),
        drill("read","Read a book","Evening","IQ"),
        drill("screens","Put screens away","Evening","DEF",{"method":"coach","mode":"required","window":["19:30","21:00"]})
    ],"season":{"stageOverride":4}}
    def state():return page.evaluate("JSON.parse(localStorage.getItem('academy.v1'))")
    def score():return page.locator(".cards > .panel").first.locator("strong").inner_text()
    def modal_capture(name):
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator("#modal").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        assert page.locator("#modal").evaluate("el=>el.getBoundingClientRect().bottom<=innerHeight+1")
        page.screenshot(path=str(OUT/f"integrity-{name}-{width}x{height}.png"))
    def group(name):
        d=page.locator(f'details[data-group="{name}"]')
        if d.get_attribute("open") is None:d.locator("summary").click()
    def coach_tab(view):
        page.locator('[data-parent-tab="Training integrity"]').click()
        if view!="settings":page.locator(f'[data-action="integrity-tab"][data-view="{view}"]').click()
    try:
        page.goto(BASE+"/");setup_profile(page,setup)
        for _ in range(3):
            expect(page.locator('#modal [data-continue]')).to_be_visible()
            page.locator('#modal [data-continue]').click()
        parent_access(page);coach_tab("settings")
        page.locator('[data-action="integrity-select"][data-index="4"]').click()
        expect(page.locator('select[name="method"]')).to_have_value("time")
        page.locator('input[name="target"]').fill("15")
        page.locator('form[data-parent-form="integrity"] button[type="submit"]').click()
        expect(page.get_by_role("status").filter(has_text="Saved on this device.")).to_be_visible()
        modal_capture("coach-time")
        page.locator('[data-action="integrity-select"][data-index="7"]').click()
        expect(page.locator('select[name="mode"]')).to_have_value("required")
        assert page.locator('form[data-parent-form="integrity"]').evaluate("el=>Array.from(el.querySelectorAll('label,select,input,button')).filter(x=>x.getClientRects().length).every(x=>x.getBoundingClientRect().left>=el.getBoundingClientRect().left-1 && x.getBoundingClientRect().right<=el.getBoundingClientRect().right+1)")
        modal_capture("coach-options")
        # Verify method switching and prospective settings do not corrupt existing values.
        page.locator('select[name="method"]').select_option("steps")
        expect(page.locator('textarea[name="steps"]')).to_be_visible()
        page.locator('select[name="method"]').select_option("coach")
        expect(page.locator('select[name="mode"]')).to_have_value("required")
        page.locator('[data-action="exit"]').click()
        group("Morning");group("After school");group("Evening")
        page.locator("#drill-wake").check()
        assert state()["xp"]["PAC"]==5
        page.locator("#drill-wake").uncheck()
        assert state()["xp"]["PAC"]==0
        page.locator("#drill-wake").check()
        page.locator("#drill-teeth").check()
        page.locator('[data-integrity-drill="bag"]').click()
        assert score()=="3 / 8"
        assert state()["days"][day]["integrityQuick"] is True
        page.screenshot(path=str(OUT/f"integrity-today-{width}x{height}.png"),full_page=True)
        page.locator('[data-integrity-drill="piano"]').click()
        modal_capture("timer")
        page.locator('[data-integrity-action="timer-start"]').click()
        page.clock.fast_forward(901000)
        expect(page.locator("#integrity-timer")).to_have_text("TIME!")
        assert state()["xp"]["TEC"]==0
        page.locator('input[name="minutes"]').fill("15")
        page.locator('form[data-integrity-minutes] button[type="submit"]').click()
        assert state()["xp"]["TEC"]==5
        page.locator('[data-integrity-drill="piano"]').click()
        page.locator('input[name="minutes"]').fill("7")
        page.locator('form[data-integrity-minutes] button[type="submit"]').click()
        assert state()["xp"]["TEC"]==0 and score()=="3 / 8"
        page.locator('[data-integrity-drill="homework"]').click()
        page.locator('[data-integrity-step="0"]').check();page.locator('[data-integrity-step="1"]').check()
        modal_capture("steps")
        expect(page.locator('[data-integrity-action="finish"]')).to_be_disabled()
        page.locator('[data-integrity-step="2"]').check();page.locator('[data-integrity-step="3"]').check()
        assert state()["xp"]["VIS"]==0
        page.locator('[data-integrity-action="finish"]').click()
        assert score()=="4 / 8" and state()["xp"]["VIS"]==5
        page.locator('[data-integrity-drill="homework"]').click()
        page.locator('[data-integrity-step="3"]').uncheck()
        page.locator('[data-integrity-action="close"]').click()
        assert score()=="3 / 8" and state()["xp"]["VIS"]==0
        page.locator('[data-integrity-drill="screens"]').click()
        modal_capture("window")
        page.locator('[data-integrity-action="window"]').first.click()
        modal_capture("ready")
        page.locator('[data-integrity-action="claim"]').click()
        expect(page.get_by_text("1 waiting for a coach check. Carry on with your day.")).to_be_visible()
        assert score()=="3 / 8"
        page.screenshot(path=str(OUT/f"integrity-pending-{width}x{height}.png"),full_page=True)
        page.reload()
        expect(page.get_by_text("1 waiting for a coach check. Carry on with your day.")).to_be_visible()
        parent_access(page);coach_tab("checkins")
        modal_capture("coach-checkins")
        page.locator('[data-action="integrity-review"]').click()
        assert state()["days"][day]["integrity"]["bag"]["review"]=="reviewed"
        page.locator('[data-action="integrity-not-yet"]').click()
        assert not state()["days"][day]["integrity"]["screens"].get("pending")
        page.locator('[data-action="exit"]').click()
        group("Evening");page.locator('[data-integrity-drill="screens"]').click()
        expect(page.locator('[data-integrity-action="claim"]')).to_be_visible()
        page.locator('[data-integrity-action="claim"]').click()
        parent_access(page);coach_tab("checkins")
        page.locator('[data-action="integrity-confirm"]').click()
        assert state()["days"][day]["done"]["screens"] is True
        page.locator('[data-action="integrity-tab"][data-view="weekly"]').click()
        modal_capture("weekly")
        page.locator('[data-action="exit"]').click()
        group("Evening");page.locator('[data-integrity-drill="screens"]').click()
        page.locator('[data-integrity-action="undo"]').click()
        page.locator('[data-integrity-drill="screens"]').click()
        page.locator('[data-integrity-action="claim"]').click()
        before=state()["xp"].copy()
        page.clock.fast_forward(24*60*60*1000)
        page.reload()
        assert state()["days"][day]["integrity"]["screens"]["neutral"] is True
        assert state()["xp"]==before
        page.clock.set_system_time(now+timedelta(hours=1));page.reload()
        expect(page.get_by_text("Check the device date.",exact=False)).to_be_visible()
        group("Morning");expect(page.locator("#drill-wake")).to_be_disabled()
        assert state()["xp"]==before
        assert not errors,errors
        assert not external,external
        print(f"PASS: Training Integrity {width}x{height}, settings, XP correction, timer, milestones, windows, PIN coach review/confirmation, reload, pending expiry, rollback, no external requests/page errors")
    finally:context.close()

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
            setup_profile(page,{"academySetup":1,"routines":FIXTURE["routines"]+[{"id":"piano","label":"Piano practice","group":"After school","stat":"TEC","verification":{"method":"time","target":15}},{"id":"screens","label":"Put screens away","group":"Evening","stat":"DEF","verification":{"method":"coach","mode":"required"}}]})
            page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=30000)
            page.locator("#drill-wake").check()
            page.locator('[data-tab="Hero"]').click()
            page.locator('[data-outfit="wizard"]').click()
            open_builder_group(page,"Wizard accessories")
            page.locator('[data-avatar="hat"]').check()
            page.locator('#scarf').select_option('Tide')
            page.locator('#robe').select_option('Forest')
            page.locator('[data-tab="Today"]').click()
            context.set_offline(True)
            page.reload()
            page.locator('[data-personal-add="once"]').click()
            page.locator('#personal-form [name="title"]').fill("Offline reminder")
            page.locator('#personal-form button[type="submit"]').click()
            page.locator('[data-personal-once]').check()
            page.reload()
            expect(page.locator('[data-personal-once]')).to_be_checked()
            expect(page.locator("#drill-wake")).to_be_checked()
            page.locator("#drill-teeth").check()
            expect(page.locator("#drill-teeth")).to_be_checked()
            page.locator('details[data-group="After school"] summary').click()
            page.locator('[data-integrity-drill="piano"]').click()
            page.locator('input[name="minutes"]').fill("15")
            page.locator('form[data-integrity-minutes] button[type="submit"]').click()
            page.locator('details[data-group="Evening"] summary').click()
            page.locator('[data-integrity-drill="screens"]').click()
            page.locator('[data-integrity-action="claim"]').click()
            parent_access(page)
            page.locator('[data-parent-tab="Training integrity"]').click()
            page.locator('[data-action="integrity-tab"][data-view="checkins"]').click()
            page.locator('[data-action="integrity-confirm"]').click()
            page.locator('[data-action="exit"]').click()
            page.reload()
            assert page.evaluate("JSON.parse(localStorage.getItem('academy.v1')).days['2026-12-21'].done.piano === true")
            assert page.evaluate("JSON.parse(localStorage.getItem('academy.v1')).days['2026-12-21'].done.screens === true")
            assert page.evaluate("""async () => {
              for (const file of ["fonts/Bangers-Regular.ttf", "fonts/Nunito-Variable.ttf", "fonts/fonts.css", "art/environments.mjs", "task-planning.mjs", "personal-ui.mjs", "integrity.mjs", "integrity-ui.mjs", "integrity-coach.mjs", "review/accessory-art.mjs", "art/environments/academy.webp", "art/environments/dojo-village.webp", "art/environments/cyber-city.webp", "art/environments/sky-isles.webp", "art/environments/star-forge.webp"]) {
                if (!(await fetch(file)).ok) return false;
              }
              return true;
            }"""), "local fonts or environment paintings were not cached"
            page.screenshot(path=str(OUT/"today-offline.png"), full_page=True)
            page.locator('[data-tab="Hero"]').click()
            expect(page.locator('.hero-card [data-accessory="scarf"]')).to_be_visible()
            expect(page.locator('.hero-card [data-accessory="hat"]')).to_be_visible()
            page.locator('.hero-card svg').screenshot(path=str(OUT/"accessory-offline.png"))
            page.locator('[data-tab="Today"]').click()
            page.clock.fast_forward(7*24*60*60*1000)
            page.reload()
            expect(page.locator("#modal h2")).to_have_text("Homework Helper")
            page.locator("#modal [data-continue]").click()
            page.locator('[data-tab="Match"]').click()
            expect(page.locator(".chronicle-art > svg")).to_be_visible()
            assert page.evaluate("""async () => {
              const img=document.querySelector('.chronicle-art image');
              const response=await fetch(img.getAttribute('href'));
              return response.ok && (await response.blob()).size>0;
            }""")
            capture_chapter(page, "manga-offline.png")
            context.close()
            print("PASS: HTTPS service worker installation, offline reload, local fonts, all five paintings, local routine and personal task completion, offline persistence, Training Integrity and manga")
        finally:
            secure.shutdown()

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--ignore-certificate-errors"], **({"executable_path": os.environ["CHROMIUM_EXECUTABLE"]} if os.environ.get("CHROMIUM_EXECUTABLE") else {}))
        failures=[]
        for size in [(820,1180), (1180,820)]:
            for check in (check_page,check_manga_story,check_task_manager,check_integrity):
                try:
                    check(browser,*size)
                except Exception as exc:
                    failures.append(f"{size} {check.__name__}: {exc}")
                    traceback.print_exc()
        try: check_offline(browser)
        except Exception as exc:
            failures.append(f"offline: {exc}")
            traceback.print_exc()
        browser.close()
        if failures: raise AssertionError("\n".join(failures))
finally:
    server.shutdown()

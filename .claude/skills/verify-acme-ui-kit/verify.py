#!/usr/bin/env python3
"""Drives the built docs site of a checkout in Chrome. See SKILL.md beside this file."""
import argparse, functools, glob, http.server, os, re, shutil, subprocess, sys, tempfile, threading, time
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    # The default python3 of this machine has no Playwright; another one may.
    if not os.environ.get('VERIFY_REEXEC'):
        found = [os.environ.get('VERIFY_PYTHON'), *sorted(glob.glob('/Library/Frameworks/Python.framework/Versions/*/bin/python3'), reverse=True),
                 *sorted(glob.glob('/opt/homebrew/bin/python3*')), '/usr/bin/python3']
        for python in filter(None, found):
            if os.path.exists(python) and subprocess.run([python, '-c', 'import playwright'], capture_output=True).returncode == 0:
                os.execve(python, [python, *sys.argv], {**os.environ, 'VERIFY_REEXEC': '1'})
    print('blocked | no python3 with Playwright; set VERIFY_PYTHON to one that has it')
    sys.exit(2)

FAULTS = {
    'console': "addEventListener('load', () => console.error('injected fault'))",
    'overflow': "addEventListener('load', () => { const e = document.createElement('div'); e.style.cssText = 'width:3000px;height:1px'; document.body.append(e); })",
    # Dead controls: no click, key, pointer or scroll event reaches the page, and nothing is observed.
    'dead': "window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }; for (const t of ['click','keydown','keyup','pointerdown','pointermove','pointerover','pointerenter','mouseover','mouseenter','focusin','input','scroll']) addEventListener(t, (e) => { e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); }, true)",
}


# The Pictures page shows a broken src on purpose.
EXPECTED = 'missing-photo.jpg'


class Blocked(Exception):
    pass


class Caught(BaseException):
    """Ends a selftest probe at its first expected failure; not an Exception, so the checks do not swallow it."""


class Run:
    def __init__(self, out):
        self.out, self.rows = out, []

    def add(self, screen, width, theme, check, ok, seen=''):
        seen = re.sub(r'\s+', ' ', str(seen))[:300]
        self.rows.append((bool(ok), f"{screen} | {width} {theme} | {check} | {'pass' if ok else 'fail'} | {seen}"))


def until(read, want, seconds=3.0):
    """Polls read() until want(value) holds; returns (held, last value)."""
    end = time.monotonic() + seconds
    while True:
        value = read()
        if want(value):
            return True, value
        if time.monotonic() > end:
            return False, value
        time.sleep(0.05)


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def build(checkout, temp):
    kit = checkout / 'kit'
    if not (kit / 'package.json').exists():
        raise Blocked(f'{checkout} is not a checkout of the kit')
    vite = kit / 'node_modules/.bin/vite'
    if not vite.exists():
        raise Blocked(f'no node_modules: run `npm ci` in {kit}')
    end = time.monotonic() + 60
    while True:
        done = subprocess.run([str(vite), 'build', '--outDir', str(temp), '--emptyOutDir', '--logLevel', 'error'], cwd=kit, capture_output=True, text=True, timeout=240)
        # Vite allows one build per project; another run of this script holds it for a few seconds.
        if 'Found another Vite build' not in done.stderr or time.monotonic() > end:
            break
        time.sleep(1)
    if done.returncode:
        raise Blocked('build failed: ' + (done.stderr or done.stdout)[-1500:])


def open_page(browser, base, route, width, theme, fault=None, height=None):
    context = browser.new_context(viewport={'width': width, 'height': height or (844 if width < 600 else 900)}, has_touch=width < 600)
    context.add_init_script(f"try {{ localStorage.setItem('ui-theme', '{theme}') }} catch {{}}")
    if fault:
        context.add_init_script(FAULTS[fault])
    page = context.new_page()
    page.set_default_timeout(1500 if fault else 5000)
    log = []
    page.on('console', lambda m: log.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') and EXPECTED not in m.location.get('url', '') else None)
    page.on('pageerror', lambda e: log.append(f'pageerror: {e}'))
    page.on('requestfailed', lambda r: log.append(f'request failed: {r.url}') if r.url.startswith(base) else None)
    page.goto(f'{base}/#{route}', wait_until='load')
    page.wait_for_selector('#root > *')
    page.evaluate('document.fonts.ready.then(() => 0)')
    page.wait_for_timeout(250)
    return context, page, log


def overflow(page):
    return page.evaluate('''() => {
      const w = document.documentElement.clientWidth, over = document.documentElement.scrollWidth - w;
      if (over <= 0) return '';
      const wide = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > w + 1).slice(0, 3);
      return `${over}px too wide: ` + wide.map((e) => e.tagName.toLowerCase() + '.' + [...e.classList].join('.')).join(', ');
    }''')


def all_routes(browser, base):
    context, page, _ = open_page(browser, base, '/', 1280, 'light')
    hrefs = page.eval_on_selector_all('a[href^="#/"]', 'els => els.map((e) => e.getAttribute("href").slice(1).split("?")[0])')
    context.close()
    return list(dict.fromkeys(hrefs))


def sweep(run, browser, base, routes, widths, themes, fault=None):
    for route in routes:
        for width in widths:
            for theme in themes:
                add = functools.partial(run.add, route, width, theme)
                context = None
                try:
                    context, page, log = open_page(browser, base, route, width, theme, fault)
                    heading = page.locator('h1').first.inner_text() if page.locator('h1').count() else ''
                    add('page renders', heading != 'Page not found' and page.locator('#root').inner_text().strip(), f'h1: {heading or "none"}')
                    add('theme applied', page.evaluate("document.documentElement.dataset.theme") == theme)
                    wide = overflow(page)
                    add('no sideways overflow', not wide, wide)
                    add('no console error', not log, ' ; '.join(log[:4]))
                    page.screenshot(path=run.out / f"{route.strip('/').replace('/', '-') or 'home'}-{width}-{theme}.png", full_page=True)
                except Exception as error:
                    add('script finished', False, error)
                finally:
                    if context:
                        context.close()


# ---- features: each takes (page, add) and drives the component as a user does ----

def split_button(page, add):
    chevron = page.get_by_role('button', name='More save options').first
    item = page.get_by_role('menuitem', name='Save as draft')
    chevron.click()
    add('chevron opens the menu', *until(item.is_visible, bool))
    page.keyboard.press('Escape')
    add('Escape closes it', *until(item.is_visible, lambda v: not v))


def toggle(page, add):
    button = page.locator("section:has(h2:text-is('Toggle'))").first.get_by_role('button', name='Italic').first
    state = lambda: button.get_attribute('aria-pressed')
    before = state()
    button.click()
    add('click flips aria-pressed', *until(state, lambda v: v != before))
    flipped = state()
    button.press('Space')
    add('Space flips it back', *until(state, lambda v: v != flipped))


def toolbar(page, add):
    bar = page.get_by_role('toolbar').first
    active = lambda: page.evaluate("document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim()")
    stops = "e => [...e.querySelectorAll('button:not(:disabled)')].filter((b) => b.tabIndex === 0)"
    add('one Tab stop among its buttons', *until(lambda: bar.evaluate(f'e => ({stops})(e).length'), lambda n: n == 1))
    bar.evaluate(f'e => ({stops})(e)[0].focus()')
    page.keyboard.press('Home')
    first = active()
    page.keyboard.press('ArrowRight')
    add('ArrowRight moves on', *until(active, lambda v: v != first))
    page.keyboard.press('End')
    last = active()
    page.keyboard.press('Home')
    add('Home returns to the first', active() == first and last != first, f'{last} -> {active()}')


def inline_edit(page, add):
    text = page.locator('button.ui-inline-edit-text').first
    field = page.locator('.ui-inline-edit input').first
    label = lambda: (text.get_attribute('aria-label') or '') if text.count() else ''
    text.click()
    add('click opens the field', *until(field.is_visible, bool))
    field.fill('Ship the monthly invoice')
    field.press('Enter')
    add('Enter saves', *until(label, lambda v: 'monthly' in v))
    text.click()
    field.fill('junk draft')
    field.press('Escape')
    add('Escape puts the old text back', *until(label, lambda v: 'monthly' in v and 'junk' not in v))
    add('focus returns to the text', *until(lambda: text.evaluate('e => e === document.activeElement'), bool))


def carousel(page, add):
    box = page.locator('section.ui-carousel').first
    track, status = box.locator('.ui-carousel-track'), box.locator('.ui-carousel-status')
    after, before = box.get_by_role('button', name='Next slide'), box.get_by_role('button', name='Previous slide')
    number = lambda: int(re.search(r'\d+', status.inner_text())[0])
    offset = lambda: track.evaluate('e => e.scrollLeft')
    after.click()
    add('Next moves the track and the status', *until(lambda: (number(), offset()), lambda v: v[0] == 2 and v[1] > 10))
    page.wait_for_timeout(500)
    add('status stays after the scroll settles', number() == 2, status.inner_text())
    after.click(); page.wait_for_timeout(80); before.click()
    add('Previous during a scroll wins', *until(number, lambda n: n == 2)); page.wait_for_timeout(600)
    add('and stays', number() == 2, status.inner_text())
    track.focus()
    for _ in range(12):
        if after.is_disabled():
            break
        page.keyboard.press('ArrowRight')
        page.wait_for_timeout(400)
    add('ArrowRight reaches the end, Next is disabled', *until(after.is_disabled, bool))
    add('focus stays in the carousel', page.evaluate("!!document.activeElement.closest('.ui-carousel')"))
    for _ in range(12):
        if before.is_disabled():
            break
        page.keyboard.press('ArrowLeft')
        page.wait_for_timeout(400)
    add('ArrowLeft returns, Previous is disabled', *until(before.is_disabled, bool))


def lightbox(page, add):
    opener = page.locator('ul.ui-gallery').first.get_by_role('button').first
    dialog = page.locator('.ui-lightbox-dialog').first
    label = lambda: dialog.get_attribute('aria-label') if dialog.count() else ''
    opener.click()
    add('a picture opens it', *until(dialog.is_visible, bool))
    first = label()
    page.keyboard.press('ArrowRight')
    add('ArrowRight moves one picture', *until(label, lambda v: v != first))
    page.keyboard.press('ArrowLeft')
    add('ArrowLeft moves back', *until(label, lambda v: v == first))
    close = dialog.get_by_role('button', name='Close')
    page.set_viewport_size({'width': 844, 'height': 390})
    add('Close can be reached on a landscape phone', *until(lambda: close.evaluate('''e => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect();
      return r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }'''), bool))
    page.keyboard.press('Escape')
    add('Escape closes it, focus returns to the picture', *until(lambda: not dialog.is_visible() and opener.evaluate('e => e === document.activeElement'), bool))


def marquee(page, add):
    box = page.locator('.ui-marquee').first
    state = lambda: box.locator('.ui-marquee-track').evaluate('e => getComputedStyle(e).animationPlayState')
    box.get_by_role('button', name='Pause').click()
    page.mouse.move(2, 2)
    add('Pause stops the row', *until(state, lambda v: v == 'paused'))
    add('the button now says Play', *until(box.get_by_role('button', name='Play').is_visible, bool))


def highlight(page, add):
    page.get_by_label('Find words').first.fill('da nang')
    add('marks ignore accents', *until(lambda: page.locator('mark').all_inner_texts(), lambda v: any('Đà' in t or 'Nẵng' in t for t in v)))


def read_more(page, add):
    button = page.locator('.ui-read-more button').first
    if not until(button.is_visible, bool, 1)[0]:
        page.set_viewport_size({'width': 390, 'height': 844})  # the button only exists while the text is cut
    state = lambda: button.get_attribute('aria-expanded')
    button.click()
    add('opens', *until(state, lambda v: v == 'true'))
    button.click()
    add('closes', *until(state, lambda v: v == 'false'))


def contents(page, add):
    links = page.locator('.ui-toc a')
    current = lambda: page.evaluate("document.querySelector('.ui-toc a[aria-current]')?.textContent ?? ''")
    # The mark is the last heading in the top 40% of the window. The example sits at the page end, so only a low window gets it there.
    page.set_viewport_size({'width': page.viewport_size['width'], 'height': 130})
    for link in (links.last, links.first):
        heading = page.locator(link.get_attribute('href'))
        heading.evaluate('e => scrollBy({ top: e.getBoundingClientRect().top - 40, behavior: "instant" })')
        add(f'reading "{link.inner_text()}" marks its link', *until(current, lambda v: v == link.inner_text()))
    links.first.click()
    top = lambda: page.locator(links.first.get_attribute('href')).evaluate('e => e.getBoundingClientRect().top')
    add('a link brings its heading to the top', *until(top, lambda y: -2 <= y < 30))


def hover_card(page, add):
    trigger, card = page.get_by_role('button', name='Acme Studio').first, page.locator('.ui-hover-card').first
    trigger.hover()
    add('opens on hover', *until(card.is_visible, bool))
    card.hover()
    page.wait_for_timeout(500)
    add('stays open under the pointer', card.is_visible())
    page.mouse.move(2, 2)
    add('closes when the pointer leaves', *until(card.is_visible, lambda v: not v))
    page.keyboard.press('Shift')
    trigger.focus()
    add('opens on keyboard focus', *until(card.is_visible, bool))


def tour(page, add):
    panel, title = page.locator('.ui-tour').first, page.locator('.ui-tour-title').first
    start = page.get_by_role('button', name='Start tour')
    start.click()
    add('starts with focus inside', *until(lambda: panel.is_visible() and page.evaluate("!!document.activeElement.closest('.ui-tour')"), bool))
    first = title.inner_text()
    panel.get_by_role('button', name='Next').click()
    add('Next goes on', *until(title.inner_text, lambda v: v != first))
    panel.get_by_role('button', name='Back').click()
    add('Back returns', *until(title.inner_text, lambda v: v == first))
    page.keyboard.press('Escape')
    add('Escape ends it, focus returns', *until(lambda: not panel.is_visible() and start.evaluate('e => e === document.activeElement'), bool))


def splitter(page, add):
    handle = page.locator('.ui-splitter [role=separator]').first
    if not handle.is_visible():
        add('stacks when narrow', page.viewport_size['width'] < 640, 'separator hidden')
        return
    value = lambda: float(handle.get_attribute('aria-valuenow'))
    start = value()
    handle.press('ArrowRight')
    add('ArrowRight resizes', *until(value, lambda v: v > start))
    keyed = value()
    box = handle.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x + 60, y, steps=5); page.mouse.up()
    add('dragging resizes', *until(value, lambda v: v > keyed))


def scroll_area(page, add):
    area = page.locator('.ui-scroll-area').first
    fades = lambda: area.evaluate("e => [e.hasAttribute('data-start'), e.hasAttribute('data-end')]")
    add('fade at the end only, at the top', *until(fades, lambda v: v == [False, True]))
    area.evaluate('e => { e.scrollTop = e.scrollHeight }')
    add('fade at the start only, at the bottom', *until(fades, lambda v: v == [True, False]))


FEATURES = {
    'split-button': ('/forms/actions', split_button), 'toggle': ('/forms/actions', toggle), 'toolbar': ('/forms/actions', toolbar),
    'inline-edit': ('/forms/actions', inline_edit), 'carousel': ('/data/media', carousel), 'lightbox': ('/data/media', lightbox),
    'marquee': ('/data/media', marquee), 'highlight': ('/data/reading', highlight), 'read-more': ('/data/reading', read_more),
    'contents': ('/data/reading', contents), 'hover-card': ('/overlays/guides', hover_card), 'tour': ('/overlays/guides', tour),
    'splitter': ('/overlays/guides', splitter), 'scroll-area': ('/overlays/guides', scroll_area),
}


def drive(run, browser, base, names, widths, theme='light', fault=None):
    for name in names:
        route, check = FEATURES[name]
        for width in widths:
            add = functools.partial(run.add, name, width, theme)
            context = None
            try:
                context, page, log = open_page(browser, base, route, width, theme, fault)
                check(page, add)
                add('no console error after use', not log, ' ; '.join(log[:4]))
                page.screenshot(path=run.out / f'feature-{name}-{width}.png')
            except Exception as error:
                add('script finished', False, error)
            finally:
                if context:
                    context.close()


def selftest(run, browser, base, only):
    """The checks must fail on a broken page, or a pass means nothing."""
    def broken(name, job, wanted=''):
        probe = Run(run.out)

        def add(screen, width, theme, check, ok, seen=''):
            if not ok and wanted in check:
                raise Caught(f'{check}: {str(seen)[:120]}')
        probe.add = add
        try:
            job(probe)
            run.add('selftest', '-', '-', f'{name} is caught', False, 'every check passed on a broken page')
        except Caught as caught:
            run.add('selftest', '-', '-', f'{name} is caught', True, caught)

    if not only:
        broken('console error', lambda r: sweep(r, browser, base, ['/feedback'], [390], ['light'], 'console'), 'no console error')
        broken('overflow', lambda r: sweep(r, browser, base, ['/feedback'], [390], ['light'], 'overflow'), 'no sideways overflow')
        broken('unknown page', lambda r: sweep(r, browser, base, ['/no/such/page'], [390], ['light']), 'page renders')
    for name in only or FEATURES:
        broken(f'dead {name}', lambda r: drive(r, browser, base, [name], [1280], fault='dead'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['doctor', 'routes', 'sweep', 'features', 'selftest'])
    parser.add_argument('checkout', type=Path, help='root of the checkout or worktree to test')
    parser.add_argument('--only', default='', help='comma list: routes for sweep, feature names for features and selftest')
    parser.add_argument('--widths', default='390,1280')
    parser.add_argument('--themes', default='light,dark', help='sweep only')
    parser.add_argument('--out', type=Path, help='evidence folder (default: a new one in the temp folder)')
    args = parser.parse_args()
    only = [part for part in args.only.split(',') if part]
    widths = [int(part) for part in args.widths.split(',')]
    checkout = args.checkout.resolve()
    if args.command in ('features', 'selftest') and set(only) - set(FEATURES):
        parser.error(f'unknown feature; known: {", ".join(FEATURES)}')
    out = (args.out or Path(tempfile.mkdtemp(prefix='verify-acme-ui-kit-'))).resolve()
    if out.is_relative_to(checkout):
        parser.error('--out must be outside the checkout')
    out.mkdir(parents=True, exist_ok=True)
    run, began, temp, server = Run(out), time.monotonic(), Path(tempfile.mkdtemp(prefix='verify-build-')), None
    try:
        build(checkout, temp)
        server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(temp)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}'
        with sync_playwright() as playwright:
            try:
                browser = playwright.chromium.launch(channel='chrome')
            except Exception as error:
                raise Blocked(f'Chrome does not start: {str(error)[:300]}')
            known = all_routes(browser, base)
            if args.command == 'routes':
                print('\n'.join(known))
                return 0
            if args.command == 'doctor':
                run.add('doctor', '-', '-', 'builds, serves, opens in Chrome', len(known) > 1, f'{len(known)} routes, python {sys.executable}')
            elif args.command == 'sweep':
                sweep(run, browser, base, only or known, widths, args.themes.split(','))
            elif args.command == 'features':
                drive(run, browser, base, only or list(FEATURES), widths)
            else:
                selftest(run, browser, base, only)
            browser.close()
    except (Blocked, subprocess.TimeoutExpired) as error:
        print(f'blocked | {error}')
        return 2
    finally:
        if server:
            server.shutdown()
        shutil.rmtree(temp, ignore_errors=True)
    failed = [line for ok, line in run.rows if not ok]
    (out / 'results.txt').write_text('\n'.join(line for _, line in run.rows) + '\n')
    print('\n'.join(failed[:40]))
    if len(failed) > 40:
        print(f'... {len(failed) - 40} more in results.txt')
    print(f'{args.command}: {len(run.rows) - len(failed)} pass, {len(failed)} fail, {time.monotonic() - began:.0f} s | {out}/results.txt')
    return 1 if failed or not run.rows else 0


if __name__ == '__main__':
    sys.exit(main())

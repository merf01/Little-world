import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--no-sandbox"]
    )
    page = b.new_page(has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.set_default_timeout(2000)
    L = page.locator
    c = page.context.new_cdp_session(page)

    def drag(piece, target, touch=True, cancel=False):
        a, d = [el.bounding_box() for el in (piece, target)]
        for i, t in enumerate(["touchStart", "touchMove", "touchEnd"]):
            x, y = [
                (a if not i else d)[k] + a[s] * 0.4
                for k, s in [("x", "width"), ("y", "height")]
            ]
            if touch:
                c.send(
                    "Input.dispatchTouchEvent",
                    dict(
                        type="touchCancel" if i == 2 and cancel else t,
                        touchPoints=[] if i == 2 else [dict(x=x, y=y)],
                    ),
                )
            elif i == 0:
                page.mouse.move(x, y)
                page.mouse.down()
            elif i == 1:
                page.mouse.move(x, y, steps=4)
            else:
                page.mouse.up()
        page.wait_for_timeout(220)

    for w, h in [(390, 844), (844, 390), (1024, 768), (768, 1024)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.goto("http://localhost:4173/Little-world/")
        L("nav").wait_for()
        for g in range(3):
            L(".card").nth(g).tap()
            for lv in range(1 if g == 2 else 2):
                page.wait_for_timeout(150)
                assert page.evaluate(
                    "document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight"
                ), (w, g)
                pieces = L(".piece")
                order = pieces.evaluate_all("els=>els.map(e=>e.dataset.id).join()")
                L("header button").last.tap()
                assert order != pieces.evaluate_all(
                    "els=>els.map(e=>e.dataset.id).join()"
                )
                for i, el in enumerate(pieces.all()):
                    id = el.get_attribute("data-id")
                    target = L(".slot[data-id=" + id + "]")
                    if i == 0:
                        drag(el, L(".slot:not([data-id=" + id + "])").first)
                        assert el.is_enabled()
                        drag(el, target, cancel=True)
                        assert el.is_enabled()
                        drag(el, target)
                    elif i == 1:
                        drag(el, target, False)
                    else:
                        el.tap()
                        target.tap()
                    assert el.is_disabled(), (w, g, lv, id, errors)
                L("footer").wait_for()
                if lv == 0 and g != 2:
                    L(".next").tap()
            if g == 0:
                L(".mode button").last.tap()
                L(".piece").tap()
                L(".slot").tap()
                L(".next").tap()
                assert L(".piece").get_attribute("data-id") == "horse"
            L("header button").first.tap()
            L("nav").wait_for()
        assert not L("audio,video").count()
        assert (
            page.evaluate(
                """new Set(performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.png')).map(r=>r.name)).size"""
            )
            == 12
        )
        print(w, errors, flush=True)
    assert not errors

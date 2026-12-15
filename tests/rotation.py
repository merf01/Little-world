import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--no-sandbox"]
    )
    page = b.new_page(has_touch=True, is_mobile=True, reduced_motion="reduce")
    L = page.locator
    for game in [1, 2]:
        page.set_viewport_size(dict(width=390, height=844))
        page.goto("http://localhost:4173/Little-world/")
        L(".card").nth(game).tap()
        L(".mode button").last.tap()

        def target(a):
            return L(".slot[data-id=" + a.get_attribute("data-id") + "]")

        a = L(".piece").first
        a.tap()
        target(a).tap()
        assert page.evaluate("document.getAnimations().length===0")
        x = L(".piece").nth(1)
        s = x.bounding_box()
        page.mouse.move(s["x"] + 20, s["y"] + 20)
        page.mouse.down()
        page.mouse.move(170, 260)
        page.set_viewport_size(dict(width=844, height=390))
        page.wait_for_timeout(200)
        page.mouse.up()
        assert x.is_enabled() and not L(".moving").count() and L(".placed").count() == 1
        # Release just outside and just inside the quarter-width snap radius.
        for ratio in [0.26, 0.24]:
            s = x.bounding_box()
            d = target(x).bounding_box()
            page.mouse.move(s["x"] + 20, s["y"] + 20)
            page.mouse.down()
            page.mouse.move(
                d["x"] + d["width"] * (0.5 + ratio) - s["width"] / 2 + 20,
                d["y"] + (d["height"] - s["height"]) / 2 + 20,
                steps=3,
            )
            page.mouse.up()
            assert x.is_disabled() == (ratio == 0.24)
        print(game, "OK")

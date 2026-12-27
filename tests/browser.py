"""Run python -m tests.browser after building the frontend."""

import re
import secrets
from playwright.sync_api import sync_playwright
from threading import Thread
from waitress import create_server
from backend.app import create_app

server = create_server(create_app(True), host="127.0.0.1", port=5018)
Thread(target=server.run, daemon=True).start()

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:5018/")

    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    page.get_by_text("How it works").wait_for()
    page.screenshot(path="docs/screenshots/home.png", full_page=True)
    page.set_viewport_size({"width": 375, "height": 812})
    click("தமிழ்")
    page.get_by_text("செயல்முறை").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    click("English")
    click("Create account →")
    page.locator("[name=alias]").fill("demo" + secrets.token_hex(4))
    page.locator("[name=password]").fill(secrets.token_urlsafe(18))
    click("Fill fictional example")
    click("Create account")
    click("Generate demo codes")
    for k in ["email", "mobile"]:
        field = page.locator("input[name=" + k + "]")
        field.fill(re.search(r"\d{6}", field.locator("..").inner_text())[0])
    click("Confirm")
    click("Text")
    page.get_by_label("18 or older").check()
    click("Review")
    click("Confirm sharing")
    token = page.get_by_label("Temporary code").input_value()
    viewer=browser.new_page()
    viewer.goto(page.locator("a[target=_blank]").get_attribute("href"))
    viewer.get_by_text("Yes",exact=True).wait_for()
    assert viewer.locator("dd").count()==1
    click("Verifier portal")
    page.locator("[name=token]").fill(token)
    click("Verify")
    page.get_by_text("Yes", exact=True).wait_for()
    assert page.locator("dd").count() == 1
    click("History")
    click("Revoke")
    page.get_by_text("Access revoked", exact=False).first.wait_for()
    click("Sign out")
    page.get_by_text("How it works").wait_for()
    assert not errors, errors
    print("Browser flow passed")


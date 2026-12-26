"""Check that the folder agent preserves an external edit between read and write."""
from playwright.sync_api import sync_playwright, expect


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", args=["--disable-gpu"])
        page = browser.new_page()
        page.goto("http://localhost:3000")
        page.get_by_role("button", name="Folder Explorer", exact=True).click()
        page.get_by_role("button", name="Use demo folder").click()
        panel = page.locator(".folder-workbench")
        expect(panel.locator(".folder-path")).to_contain_text("RBS demo")
        filename = "synthetic.txt"
        write = """async ([name, content]) => {
          const root = await (await navigator.storage.getDirectory()).getDirectoryHandle("RBS demo");
          const file = await root.getFileHandle(name, {create:true});
          const stream = await file.createWritable();
          await stream.write(content); await stream.close();
        }"""
        page.evaluate(write, [filename, "First version"])
        page.evaluate(write, ["long.txt", "A" * 12500])
        calls = iter([
            ("read", filename, ""),
            ("write", filename, "Outdated replacement"),
            ("write", "../outside.txt", "Outside"),
            ("read", "long.txt", ""),
            ("write", "long.txt", "Partial replacement"),
            ("finish", "", "Finished conflict checks."),
        ])

        def respond(route):
            action, path, content = next(calls)
            if content == "Outdated replacement":
                page.evaluate(write, [filename, "External revision"])
            route.fulfill(json={"action":action, "path":path, "content":content})

        page.route("**/api/folder-agent", respond)
        panel.get_by_label("Task").fill("Exercise the synthetic file conflict.")
        panel.get_by_role("button", name="Run agent").click()
        expect(panel.get_by_text("Finished conflict checks.")).to_be_visible()
        expect(panel.locator("[aria-live]")).to_contain_text("Read the current file")
        expect(panel.locator("[aria-live]")).to_contain_text("relative file")
        expect(panel.locator("[aria-live]")).to_contain_text("12,000-character")
        panel.get_by_role("button", name="Refresh files").click()
        panel.get_by_role("button", name=filename).click()
        expect(panel.locator("article pre")).to_have_text("External revision")
        panel.get_by_role("button", name="long.txt").click()
        expect(panel.locator("article pre")).to_have_text("A" * 12500)
        browser.close()
        print("Concurrent edit and out-of-folder path checks passed.")


if __name__ == "__main__":
    main()

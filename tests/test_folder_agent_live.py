"""Run a live Ollama folder task and RBS draft in an isolated browser workspace."""
from playwright.sync_api import sync_playwright, expect

def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", args=["--disable-gpu"])
        page = browser.new_page(viewport={"width": 1440, "height": 960})
        page.goto("http://localhost:3000")
        panel = page.get_by_role("complementary", name="RBS Copilot")
        panel.get_by_role("button", name="File agent", exact=True).click()
        panel.get_by_role("button", name="Use demo folder").click()
        expect(panel.get_by_label("Model")).to_have_value("qwen3:8b")
        def run(task):
            panel.get_by_label("Agent task").fill(task)
            button = panel.get_by_role("button", name="Run agent")
            button.click()
            expect(button).to_be_enabled(timeout=600000)
            print(panel.locator("[aria-live]").inner_text(), flush=True)
            expect(panel.get_by_role("alert")).to_have_count(0)

        run("Create the folder drafts, then write the exact text synthetic-check to drafts/check.txt.")
        panel.get_by_role("button", name="drafts", exact=True).click()
        panel.get_by_role("button", name="check.txt").click()
        expect(panel.locator("article pre")).to_have_text("synthetic-check")
        panel.get_by_role("button", name="Report chat").click()
        expect(panel.get_by_label("Ask RBS Copilot")).to_be_visible()
        page.get_by_role("button", name="Folder Explorer", exact=True).click()
        expect(page.locator("main article pre")).to_have_text("synthetic-check")
        page.get_by_role("button", name="Overview", exact=True).first.click()
        panel.get_by_role("button", name="File agent", exact=True).click()
        panel.get_by_label("Agent", exact=True).select_option("RBS generator")
        expect(panel.get_by_label("Model")).to_have_value("rbs-generator:latest")
        run("Read drafts/check.txt. Replace its contents with a short Markdown RBS working draft identifying the active reporting period and the return named Past Due Loans. Include its status from the supplied records.")
        panel.get_by_role("button", name="check.txt").click()
        expect(panel.locator("article pre")).to_contain_text("Past Due Loans")
        expect(panel.locator("article pre")).to_contain_text("2026")
        records = page.request.get("http://localhost:3000/api/v1/workspace?period=2026-12-31").json()["reports"]
        status = next(r["status"] for r in records if r["name"] == "Past Due Loans")
        assert status.lower() in panel.locator("article pre").inner_text().lower()
        page.reload()
        panel = page.locator(".folder-workbench")
        page.get_by_role("button", name="Folder Explorer", exact=True).click()
        page.get_by_role("button", name="Use demo folder").click()
        panel.get_by_role("button", name="drafts", exact=True).click()
        panel.get_by_role("button", name="check.txt").click()
        expect(panel.locator("article pre")).to_contain_text("Past Due Loans")
        browser.close()


if __name__ == "__main__":
    main()

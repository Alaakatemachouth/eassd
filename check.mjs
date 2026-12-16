import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : "chrome", headless: true });
try {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:3001",
  });
  const p = await context.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  const visit = async (url) => {
    const res = await p.goto(url, { timeout: 120000 });
    assert.equal(res.status(), 200, url);
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      url,
    );
  };
  for (const width of [1440, 390]) {
    await p.setViewportSize({ width, height: 900 });
    await visit("/");
    await p.screenshot({ path: width + ".png" });
    if (width < 800) await p.getByRole("button", { name: "Menu" }).click();
    const nav = p.locator("nav a");
    assert.equal(await nav.count(), 7);
    await nav.first().waitFor();
    const links = await p
      .locator('a[href^="/"]')
      .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    for (const url of links) {
      if (url.endsWith(".xml")) {
        assert((await context.request.get(url)).ok());
        continue;
      }
      await visit(url);
      const issues = (
        await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations;
      if (issues.length)
        console.log(
          url,
          issues.map((i) => [i.id, i.nodes[0].html.slice(0, 90)]),
        );
      if (url === "/opportunities") {
        assert.equal(await p.getByRole("link",{name:"AI Career Advisor"}).getAttribute("href"),"https://app.80000hours.org/?flow=explore-jobs");
        const count = await p.locator('main a[href*="jobPk="]').count();
        assert(count > 0);
        assert.equal(await p.getByRole("link",{name:/Apply/}).count(),count);
        await p.getByLabel("Category",{exact:true}).selectOption({label:"Remote work"});
        await p.getByLabel("Location",{exact:true}).selectOption({label:"Remote, Global"});
        await p.getByLabel("Remote",{exact:true}).selectOption({label:"Yes"});
        await p.getByLabel("Experience",{exact:true}).selectOption({index:1});
        assert(await p.locator("main section").count() > 0);
        await p.getByLabel("Deadline by").fill("2020-01-01");
        await p.getByText("0 results", { exact: true }).waitFor();
        await p.getByText("Clear filters").click();
        assert.equal(await p.locator("main section").count(),count);
      }
    }
    await visit("/learn?topic=Effective%20Altruism");
    assert.equal(await p.locator(".card").count(), 1);
    console.log(width, links.length, "routes checked");
  }
  assert((await context.request.get("/sitemap.xml")).ok());
} finally {
  await browser.close();
}

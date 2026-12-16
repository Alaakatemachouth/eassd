import {chromium} from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({channel: process.platform === "win32" ? "msedge" : "chrome"});
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:3001/opportunities",{timeout:90000});
  await page.locator(".opening").first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    const cards = page.locator(".opening");
    const checked = await cards.evaluateAll(nodes=>nodes.map((n,i)=>
      getComputedStyle(n).borderTopStyle==="solid" &&
      (!i || n.getBoundingClientRect().top-nodes[i-1].getBoundingClientRect().bottom>=20) &&
      n.querySelector(".summary").innerText.length>40 &&
      n.querySelectorAll("a").length===2 &&
      n.scrollWidth<=n.clientWidth && document.documentElement.scrollWidth<=innerWidth
    ));
    assert(checked.length && checked.every(Boolean));
    console.log(width,checked.length);
  }
  const first=await page.locator(".opening h3").first().innerText();
  await page.getByRole("searchbox").fill(first);
  assert.equal(await page.locator(".opening h3").first().innerText(),first);
  await page.goto("http://127.0.0.1:3001/");
  assert((await page.locator("main").innerText()).includes(first));
  assert.equal(await page.locator('a[href="/frontier-corps"]').count(),0);
}finally{await browser.close()}

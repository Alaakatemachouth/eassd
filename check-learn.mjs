import {chromium} from "playwright";
import assert from "node:assert/strict";
import catalog from "./content/catalog.json" with {type:"json"};
import videos from "./content/videos.json" with {type:"json"};
const articles=catalog.articles.filter(a=>a.approved && !a.sample);
const films=videos.filter(v=>v.approved);
assert.deepEqual(films.map(v=>"/videos/"+v.file+".mp4").sort(),articles.map(a=>a.video).filter(Boolean).sort());
const browser=await chromium.launch({channel: process.platform === "win32" ? "msedge" : "chrome"});
try {
  const page=await browser.newPage({baseURL:"http://127.0.0.1:3001"});
  for (const width of [1440,390]){
    await page.setViewportSize({width,height:850});
    await page.goto("/");
    const firstThree=["EASSD","The Diaspora Multiplier","Impact Without a Paycheck"];
    assert.deepEqual(await page.locator(".card h3").allTextContents(),firstThree);
    if (width === 1440) {
      const active = page.locator(".indicators [aria-pressed=true]");
      const pause = page.getByRole("button",{name:"Pause chart rotation"});
      await pause.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const height = await page.locator(".hero").evaluate(el=>el.offsetHeight);
      for (const label of ["Poverty","Literacy","Health","Schooling"]) {
        await active.filter({hasText:label}).waitFor({timeout:12000});
        assert.equal(await page.locator(".hero").evaluate(el=>el.offsetHeight),height);
      }
      await pause.click();
      await page.getByRole("button",{name:"Start chart rotation"}).click();
      await pause.waitFor();
    }
    for (const [label, file] of Object.entries({
      Schooling:"schooling", Poverty:"poverty", Literacy:"literacy", Health:"life-expectancy"
    })) {
      const button = page.getByRole("button", {name:label, exact:true});
      await button.click();
      const link = page.locator(`.evidence a[href="/charts/${file}.png"]`);
      await link.waitFor();
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const widths = await page.locator(".comparisons:visible li > div").evaluateAll(rows=>rows.map(r=>r.clientWidth));
      assert(widths.length >= 2 && widths.every(w=>w>0 && w===widths[0]));
      assert((await page.request.head(await link.getAttribute("href"))).ok());
    }
    for (const path of ["/learn","/learn?topic=Videos",...articles.filter(a=>a.video && !a.sample).map(a=>"/learn/"+a.slug)]){
      await page.goto(path);
      if (path.includes("?topic=Videos")) await page.locator("#videos").waitFor();
      await page.evaluate(()=>document.fonts.ready);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path);
      assert.equal(await page.locator("video").count(),0);
      assert.equal(await page.locator(".card img, article > img").count(),0);
      if(path.includes("/learn/")){
        // Let Next finish loading the overview controls before toggling native details.
        await page.waitForLoadState("networkidle");
        const item=articles.find(a=>path==="/learn/"+a.slug);
        assert.equal(await page.locator("article details[open]").count(),0);
        await page.locator("article summary").click();
        const body=await page.locator("article").innerText();
        assert(body.includes("Generated with NotebookLM") && !body.includes("Editorial draft"));
        assert(body.length>(["ea-ssd","diaspora"].includes(item.slug)?27000:2500));
        assert(await page.locator("article h2").count()>=3);
        assert.equal(await page.locator("article h1").innerText(),item.title);
      }else if(path==="/learn"){
        const titles=await page.locator(".card h3").allTextContents();
        assert.deepEqual(titles.slice(0,3),firstThree);
        const ordered=[...articles].sort((a,b)=>a.date.localeCompare(b.date));
        assert.deepEqual(titles,ordered.map(a=>a.title));
        assert.equal(await page.locator(".read-row .btn").count(),articles.length);
        assert.equal(await page.locator(".learn-video, #videos, .film").count(),0);
        console.log(width,path,"passed");
        continue;
      }else{
        assert.equal(await page.locator("#videos button.film").count(),films.length);
      }
      const cards=page.locator("button.film:visible");
      const count=path.includes("Videos")?films.length:1;
      for (let i=0;i<count;i++) {
        await cards.first().click();
        await page.waitForFunction(()=>[...document.querySelectorAll("video")].some(v=>v.currentTime>0 && !v.paused));
        if(path.includes("/learn/")) {
          const player=page.locator("article video");
          assert.equal(await player.getAttribute("src"),articles.find(a=>path==="/learn/"+a.slug).video);
          await page.locator("article summary").click();
          await page.waitForFunction(()=>document.querySelector("article video").paused);
        }
        await page.evaluate(()=>document.querySelectorAll("video").forEach(v=>v.pause()));
      }
      console.log(width,path,"passed");
    }
  }
}finally{await browser.close()}

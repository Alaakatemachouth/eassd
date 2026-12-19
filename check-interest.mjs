import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({channel: process.platform === "win32" ? "msedge" : "chrome"});
try {
  const p = await browser.newPage();
  const base="http://127.0.0.1:3001";
  await p.goto(base+"/events");
  assert.equal((await p.locator("main p").allTextContents()).join(""),"We don’t currently have any events.");
  assert.equal(await p.locator('a[href="/frontier-corps"]').count(),0);
  assert(!(await (await p.request.get(base+"/sitemap.xml")).text()).includes("frontier-corps"));
  await p.goto(base+"/frontier-corps");
  await p.waitForURL(base+"/get-involved");
  let submissions=0, deliveries=0, data, fail=false;
  await p.route("https://formsubmit.co/**", route=>{
    assert.equal(route.request().url(), "https://formsubmit.co/ajax/b9a500996adc713920d7a5ba2b9abd1c");
    assert.equal(route.request().postDataJSON().Request, data.kind);
    deliveries++;
    return route.fulfill({json:{success:true}});
  });
  await p.route("**/api/interest", route=>{
    submissions++;
    data=route.request().postDataJSON();
    return route.fulfill({status:fail?502:200,json:fail?{ok:false}:{payload:{Request:data.kind}}});
  });
  const options = p.locator(".involve-options button");
  const field = name => p.locator('form [name="'+name+'"]');
  const fits = async () => assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await options.first().waitFor();
  assert.equal(await options.count(),8);
  for (const width of [390,1440]) {
    await p.setViewportSize({width,height:900});
    for (let i=0;i<8;i++) {
      await options.nth(i).click();
      await fits();
      await field("Name").fill("Example");
      await field("Reply email").fill("test@example.org");
      for (let j=0; j<(i===3?4:1); j++) {
        if (i===3) await field("Advice topic").selectOption({index:j});
        if (i===2) {
          await field("Open to volunteering").check();
          await p.getByLabel(/one-to-one conversation/).check();
        }
        for (const el of await p.locator("form .interest-fields .interest-fields :is(textarea,input):required").all())
          await el.fill("Community research & communications");
        if (i===2 || i===3) {
          await field("Preferred date").fill("2035-01-04");
          await field("Preferred time").fill("14:30");
          await field("Time zone or city").fill("Juba");
        }
        assert.equal(await field("Consent to follow up").isChecked(),false);
        const submit=p.getByRole("button",{name:"Submit request"});
        const before=submissions;
        await submit.click();
        assert.equal(submissions,before);
        await field("Consent to follow up").check();
        const topic=i===3?await field("Advice topic").inputValue():null;
        if(i===0){
          fail=true;
          await submit.click();
          await p.locator("#interest-form [role=alert]").waitFor();
          assert.equal(await field("Name").inputValue(),"Example");
          fail=false;
        }
        const previousDeliveries=deliveries;
        await submit.click();
        await p.getByText("Request submitted",{exact:true}).waitFor();
        assert.equal(deliveries,previousDeliveries+1);
        assert.equal(data["Reply email"],"test@example.org");
        assert.equal(data["Time zone or city"]==="Juba",i===2 || i===3);
        if(i===2) assert.equal(data["Open to volunteering"],"Yes");
        if(i===3) assert.equal(data["Advice topic"],topic);
        await fits();
        await p.getByText("Make another request").click();
        await field("Name").fill("Example");
        await field("Reply email").fill("test@example.org");
      }
    }
    console.log(width,"passed all eight choices and four advice topics");
  }
} finally {await browser.close()}

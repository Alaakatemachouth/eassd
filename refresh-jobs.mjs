import { chromium } from "playwright";
import { writeFileSync, renameSync } from "node:fs";
import summaries from "./content/job-summaries.json" with { type: "json" };

const browser = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : "chrome" });
try {
  const page = await browser.newPage();
  await page.route("**/*", route => ["image","font","media"].includes(route.request().resourceType()) ? route.abort() : route.continue());
  const root = "https://jobs.80000hours.org/";
  await page.goto(root, {waitUntil:"domcontentloaded", timeout:90000});
  const cards = page.locator("button.job-card");
  await cards.first().waitFor({timeout:90000});
  await page.getByText("Country / Region",{exact:true}).filter({visible:true}).first().click({timeout:3000}).catch(()=>{});
  const remote = page.getByText("Remote, Global",{exact:true}).filter({visible:true}).first();
  if(await remote.count() && !(await remote.evaluate(el=>!!el.closest(".job-card")))){
    await remote.click();
    await page.waitForTimeout(3000);
  }
  await page.getByText("Ranked",{exact:true}).filter({visible:true}).first().click({timeout:10000});
  await page.getByText("New",{exact:true}).filter({visible:true}).first().click({timeout:10000});
  await page.getByText("Clear all filters",{exact:true}).filter({visible:true}).first().waitFor();
  await page.waitForFunction(()=> {
    const cards = Array.from(document.querySelectorAll("button.job-card")).slice(0,5);
    return cards.length >= 1 && cards.every(card=>card.innerText.includes("Remote, Global"));
  });
  await page.waitForTimeout(1800);
  console.log("Newest remote roles:",(await cards.first().innerText()).slice(0,140));
  const jobs = [];
  for (const card of (await cards.all()).slice(0,20)) {
    const lines = (await card.innerText()).split(/\n+/).map(s=>s.trim()).filter(s=>s && !/Highlighted role/i.test(s));
    const [title,organization,location] = lines;
    if (!lines.includes("Remote, Global") || !organization || !location) continue;
    const previous = page.url();
    await card.click();
    await page.waitForURL(url=>url.href!==previous && url.searchParams.has("jobPk"),{timeout:5000}).catch(()=>{});
    if(page.url()===previous) continue;
    await card.getByText(/^description$/i).first().waitFor({timeout:1500}).catch(()=>{});
    await page.waitForTimeout(300);
    const text = await card.innerText();
    const id = new URL(page.url()).searchParams.get("jobPk");
    const links = await card.locator("a[href]").evaluateAll(as=>as.map(a=>[a.innerText,a.href]));
    const apply = links.find(([name])=>/VIEW (JOB|OPPORTUNITY) DETAILS/i.test(name))?.[1] || links.find(([,url])=>url.includes("utm_medium=job-board"))?.[1];
    if(!id || jobs.some(j=>j.source===root+"?jobPk="+id) || !apply?.startsWith("https://") || !text.includes("DESCRIPTION")) {
      console.log("Skipped",title,links.map(l=>l[0])); continue;
    }
    const closing = text.match(/APPLICATIONS CLOSE\s+(\d+)(?:th|nd|rd|st)? (\w+ \d{4})/i);
    const deadline = closing ? new Date(closing[1]+" "+closing[2]+" UTC").toISOString().slice(0,10) : "";
    const level = lines.filter(s=>/experience/i.test(s)).join(" / ") || "See employer";
    const description = text.split("DESCRIPTION")[1]?.trim().split("\n")[0].trim();
    if(!description || description.length < 25) continue;
    jobs.push({title,organization,location:"Remote, Global",remote:true,level,deadline,
      category:/intern\b|internship/i.test(title)?"Internships":/fellow/i.test(title)?"Fellowships":/bootcamp|project sprint/i.test(title)?"Training programs":/orientation fund/i.test(title)?"Grants":/volunteer/i.test(title)?"Volunteering":"Jobs",
      description:summaries[id] || (description.length > 230 ? description.slice(0,225).replace(/\s+\S*$/, "")+"…" : description),
      eligibility:"Check location restrictions and qualifications with the employer",
      source:root+"?jobPk="+id,apply,sample:false});
  }
  if(!jobs.length) throw Error("No verified job links. Previous snapshot retained.");
  const temp = "content/board."+process.pid+".tmp";
  writeFileSync(temp,JSON.stringify({updated:new Date().toISOString(),jobs},null,2)+"\n");
  renameSync(temp,"content/board.json");
  console.log(jobs.length,"listings imported");
} finally { await browser.close(); }

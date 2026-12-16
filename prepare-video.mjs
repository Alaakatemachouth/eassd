import { chromium } from "playwright";
import {existsSync,writeFileSync} from "node:fs";
import videos from "./content/videos.json" with { type:"json" };

const browser = await chromium.launch({channel: process.platform === "win32" ? "msedge" : "chrome"});
try {
  const page = await browser.newPage();
  for (const item of videos) {
    const file = "public/videos/"+item.file;
    if(!existsSync(file+".mp4") || existsSync(file+".jpg")) continue;
    await page.goto("http://127.0.0.1:3001/videos/"+item.file+".mp4");
    const frame = await page.locator("video").evaluate(async v=>{
      v.pause();
      if (v.readyState<1) await new Promise(ok=>v.onloadedmetadata=ok);
      const c=document.createElement("canvas");
      c.width=800;
      c.height=Math.round(c.width*v.videoHeight/v.videoWidth);
      const ctx=c.getContext("2d");
      const seek=t=>new Promise((ok,fail)=>{
        v.onseeked=ok;
        v.onerror=fail;
        v.currentTime=t;
      });
      await seek(3);
      ctx.drawImage(v,0,0,c.width,c.height);
      await seek(v.duration-2);
      return {duration:v.duration,jpg:c.toDataURL("image/jpeg",0.85)};
    });
    const [minutes,seconds]=item.duration.split(":").map(Number);
    if(Math.abs(frame.duration-60*minutes-seconds)>2)throw Error(item.title);
    writeFileSync(file+".jpg",Buffer.from(frame.jpg.split(",")[1],"base64"));
    console.log(item.title,frame.duration);
  }
} finally {await browser.close()}

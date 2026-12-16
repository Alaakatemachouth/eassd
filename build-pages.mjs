import {cpSync, mkdirSync, readdirSync, statSync, existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {join} from "node:path";

// Keep the private review area and the local Node server out of the static export.
mkdirSync(".pages", {recursive:true});
for (const file of ["app","content","public","package.json","tsconfig.json","next.config.ts","postcss.config.mjs"]) {
  cpSync(file,join(".pages",file),{recursive:true,filter:src =>
    !["app/api","app/review","content/review.json"].includes(src.replaceAll("\\","/"))});
}
execFileSync(process.execPath,["../node_modules/next/dist/bin/next","build","--webpack"],{
  cwd:".pages",stdio:"inherit",env:{...process.env,EASSD_PAGES:"1",
    SITE_URL:process.env.SITE_URL || "https://eassd.pages.dev",
    NEXT_PUBLIC_BOARD_URL:"https://raw.githubusercontent.com/Alaakatemachouth/eassd/jobs/board.json"}
});
const out = ".pages/out";
for (const file of readdirSync(out,{recursive:true})) {
  if (statSync(join(out,file)).size > 25*1024*1024) throw Error("Pages asset too large: "+file);
}
for (const file of ["index.html","learn.html","opportunities.html","feed.xml","sitemap.xml","_routes.json","_redirects"]) {
  if (!existsSync(join(out,file))) throw Error("Missing "+file);
}

import catalog from "../content/catalog.json";
import directory from "../content/resources.json";
import fs from "node:fs";
export const base = process.env.SITE_URL || "http://127.0.0.1:3001";
export const pages: Record<string, string> = {
  "": "Home",
  about: "About Us",
  learn: "Learn",
  opportunities: "Opportunities",
  ecosystem: "EA Ecosystem",
  events: "Events",
  "get-involved": "Get Involved",
};
export const visible = (item: { approved: boolean }) => item.approved === true;
export const articles = catalog.articles.filter(a => visible(a) && !a.sample).map((a) => {
  const body = fs.readFileSync("content/" + a.slug + ".md", "utf8");
  return { ...a, body, minutes: Math.ceil(body.split(/\s+/).length / 210) };
});
export const resources = directory.filter(visible);
export const references = (ids: number[]) =>
  ids.map((i) => directory[i]).filter((x) => x && visible(x));
export const today = () => new Date().toISOString().slice(0, 10);
export { catalog };

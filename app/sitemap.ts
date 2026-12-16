import { base, articles, pages } from "./data";
export default function sitemap() {
  return [...Object.keys(pages), ...articles.map((a) => "learn/" + a.slug)].map(
    (path) => ({ url: base + "/" + path }),
  );
}

export const dynamic = "force-static";

import { base, articles } from "../data";
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function GET() {
  return new Response(
    `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Effective Altruism South Sudan</title><link>${base}</link><description>Essays and research</description>${articles.map((a) => `<item><title>${escape((a.sample ? "Sample · " : "") + a.title)}</title><description>${escape(a.subtitle)}</description><link>${base}/learn/${a.slug}</link><guid>${base}/learn/${a.slug}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}

export const dynamic = "force-static";

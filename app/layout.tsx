import "./style.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/source-serif-4/index.css";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import { base, pages } from "./data";
import { Navigation } from "./interactive";
export const metadata = {
  metadataBase: new URL(base),
  verification: { google: "F5e0or0jcZCo2x54J4j_ontiZr0TWo16zvIj-Qr9OgQ" },
  title: { default: "Effective Altruism South Sudan", template: "%s | EASSD" },
  description:
    "Explore evidence, career paths and neglected problems with Effective Altruism South Sudan.",
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
};
function Brand() {
  return (
    <a className="brand" href="/">
      <img width="46" height="46" src="/icon.svg" alt="" />
      <span>
        Effective Altruism<strong>South Sudan</strong>
      </span>
    </a>
  );
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header>
          <div className="wrap row">
            <Brand />
            <Navigation pages={pages} />
          </div>
        </header>
        <main id="main">{children}</main>
        <footer>
          <div className="wrap">
            <Brand />
            <div className="flex flex-wrap gap-5 my-7">
              {Object.entries(pages).map(([k, v]) => (
                <a href={"/" + k} key={k}>
                  {v}
                </a>
              ))}
              <a href="/feed.xml">RSS</a>
            </div>
            <small>
              © 2026 Effective Altruism South Sudan · Independent community.
              External links do not imply affiliation or endorsement.
            </small>
          </div>
        </footer>
      </body>
    </html>
  );
}

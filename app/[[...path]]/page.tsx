import {
  articles,
  base,
  catalog,
  pages,
  resources,
  references,
  today,
  visible,
} from "../data";
import { LearnList, LiveJobs } from "../listing";
import { Share, Film, OverviewPanel } from "../interactive";
import { Interest } from "../interest";
import { SouthSudanCharts } from "../south-sudan-charts";
import collection from "../../content/videos.json";
import careerAdvice from "../../content/career-advice.json";
const videos = collection.filter(v => visible(v) && articles.some(a => a.video === "/videos/" + v.file + ".mp4"));
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, BookOpen, CirclePlay, ChevronDown } from "lucide-react";
import Markdown from "react-markdown";
import { readFileSync } from "node:fs";
import { connection } from "next/server";
import type snapshot from "../../content/board.json";

const advisor = "https://app.80000hours.org/?flow=explore-jobs";
// Stable sorting preserves the series order for articles published on the same day.
const essays = [...articles].sort((a, b) => a.date.localeCompare(b.date));
const articleTopics = catalog.topics.filter(topic => essays.some(a => a.category === topic));
function readBoard(): typeof snapshot {
  return JSON.parse(readFileSync("content/board.json","utf8"));
}
export function generateStaticParams() {
  return [...Object.keys(pages).map(key => ({path:key ? [key] : []})),
    ...articles.map(a => ({path:["learn",a.slug]}))];
}
type Props = {
  params: Promise<{ path?: string[] }>;
};
async function resolve(params: Props["params"]) {
  const key = (await params).path?.join("/") || "";
  if (key === "frontier-corps") permanentRedirect("/get-involved");
  const article = articles.find((a) => "learn/" + a.slug === key);
  if (!article && !Object.hasOwn(pages, key)) notFound();
  return { key, article };
}
export async function generateMetadata({ params }: Props) {
  const { key, article } = await resolve(params);
  const title =
    article?.title || (key ? pages[key] : "Effective Altruism South Sudan");
  const description =
    article?.subtitle ||
    "Explore " +
      title +
      " with the independent Effective Altruism South Sudan community.";
  return {
    title,
    description,
    alternates: {
      canonical: "/" + key,
      types: { "application/rss+xml": "/feed.xml" },
    },
    openGraph: {
      title,
      description,
      url: base + "/" + key,
      type: article ? "article" : "website",
      images: [article?.cover || "/nile.svg"],
    },
  };
}
function VideoOverview({ item }: { item: (typeof articles)[number] }) {
  const { video, title, cover } = item;
  const label = "Video overview of " + title;
  if (!video) return null;
  if (/\.(mp4|webm|m4v)(?:[?#]|$)/i.test(video)) {
    const match = videos.find(v=>video==='/videos/'+v.file+'.mp4');
    return <Film src={video} title={match?.title || label} duration={match?.duration}
      poster={match ? '/videos/'+match.file+'.jpg' : cover} />;
  }
  if (/^https:\/\/notebooklm\.google\.com\//i.test(video)) {
    return <a className="action" href={video}>Watch on NotebookLM ↗</a>;
  }
  return <iframe title={label} loading="lazy" src={video} allowFullScreen />;
}
function CareerAdvice({ slug }: { slug: string }) {
  const links = Object.entries(careerAdvice).find(([key]) => key === slug)?.[1];
  if (!links) return null;
  return <aside className="career-reading" aria-label="Career advice from 80,000 Hours">
    <h2>Career advice from 80,000 Hours</h2>
    {links.map(([title, path, description]) => (
      <div key={path}>
        <a href={"https://80000hours.org/" + path}>{title} <ArrowUpRight size={16} aria-hidden /></a>
        <p>{description}</p>
      </div>
    ))}
  </aside>;
}
function Overview({ item }: { item: (typeof articles)[number] }) {
  if (!item.video) return null;
  const film = videos.find(v => item.video === "/videos/" + v.file + ".mp4");
  return <OverviewPanel>
    <summary aria-label={`Watch overview of ${item.title}${film ? ", " + film.duration : ""}`}>
      <CirclePlay size={19} aria-hidden />
      <span>Watch overview{film && " · "+film.duration}</span>
      <ChevronDown size={17} aria-hidden />
    </summary>
    <VideoOverview item={item} />
    <small>Generated with NotebookLM</small>
  </OverviewPanel>;
}
function Cards({ list = articles }: { list?: typeof articles }) {
  return list.length ? (
    <div className="cards">
      {list.map((a) => (
        <div key={a.slug} className="learn-card" role="group" aria-labelledby={"title-"+a.slug}>
        <a className="card block" href={"/learn/" + a.slug}>
          <b>{a.category}</b>
          <h3 id={"title-"+a.slug}>{a.title}</h3>
          <p>{a.subtitle}</p>
          <span className="read-row">
            <span className="btn">Read article <ArrowRight size={16} aria-hidden /></span>
            <small>{a.minutes} min read</small>
          </span>
        </a>
        </div>
      ))}
    </div>
  ) : (
    <p>No publications in this category yet.</p>
  );
}
function Action({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <a className="action" href={"/" + to}>
      {children}
      <ArrowRight size={18} />
    </a>
  );
}
const mission =
  "We use evidence and reason to ask how people can make the greatest possible impact on their own lives and the lives of others.";
const ea =
  "Effective Altruism is a way of deciding how to help others. It asks us to compare the good different choices could do, listen to the people affected and change course as we learn.";
function Events() {
  const events = catalog.events
    .filter((e) => visible(e) && !e.sample && e.date >= today())
    .sort((a, b) => a.date.localeCompare(b.date));
  return events.length ? (
    events.map((e) => (
      <div key={e.title}>
        <b>
          {e.date}
        </b>
        <h3>{e.title}</h3>
        <p>{e.description}</p>
      </div>
    ))
  ) : (
    <p>We don’t currently have any events.</p>
  );
}
function Home() {
  const board = readBoard();
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <div className="intro">
            <b className="eyebrow">Effective Altruism South Sudan</b>
            <h1>
              How can we do
              <br /> the <em>most good?</em>
            </h1>
            <p>
              South Sudan can realise its potential through the choices we make
              together, from our homes and communities to the national parliament.
              At EASSD, we use evidence to ask how each of us can help more
              children learn, more families escape poverty and more people live longer.
            </p>
            <div className="flex flex-wrap gap-4">
              <a className="btn" href="/get-involved">
                Join our community <ArrowRight size={18} />
              </a>
              <a className="btn outlineBtn" href="/learn">
                <BookOpen size={18} />
                Explore ideas
              </a>
            </div>
          </div>
          <SouthSudanCharts />
        </div>
      </div>
      <div className="wrap home">
        <div className="row heading">
          <h2>Start here</h2>
          <Action to="learn">View all articles</Action>
        </div>
        <Cards list={essays.slice(0,3)} />
        {catalog.announcements.filter(visible).map((a) => (
          <section key={a.title}>
            <h2>{a.title}</h2>
            {a.description}
          </section>
        ))}
        <section className="pair">
          <div>
            <h2>What is Effective Altruism?</h2>
            <p>{ea}</p>
            <Action to="about">Learn about Effective Altruism</Action>
          </div>
          <div>
            <h2>Our mission</h2>
            <p>
              {mission} We focus on livelihoods, career choices and overlooked
              problems in South Sudan.
            </p>
            <Action to="ecosystem">Explore the EA ecosystem</Action>
          </div>
        </section>
        <section className="pair">
          <div>
            <h2>Recent opportunities</h2>
            <LiveJobs initial={board} renderedAt={Date.now()} compact />
            <Action to="opportunities">Explore opportunities</Action>
            <p><a className="action" href={advisor}>AI Career Advisor ↗</a></p>
          </div>
          <div>
            <h2>Upcoming events</h2>
            <Events />
            <Action to="events">All events</Action>
          </div>
        </section>
        <section>
          <div>
            <h2>Stay connected</h2>
            <p>
              Join the community, volunteer your skills or request a one-to-one conversation.
            </p>
            <Action to="get-involved">Join our community</Action>
          </div>
        </section>
      </div>
    </>
  );
}
export default async function Page({ params }: Props) {
  const { key, article: a } = await resolve(params);
  if (process.env.EASSD_PAGES !== "1" && (!key || key === "opportunities")) await connection();
  if (!key) return <Home />;
  const board = key === "opportunities" ? readBoard() : null;
  if (a)
    return (
      <div className="wrap inside">
        <article>
          <a href="/learn">← Learn</a>
          <p>
            <b>
              {a.category}
            </b>
          </p>
          <h1>{a.title}</h1>
          <p>{a.subtitle}</p>
          <small>
            {a.author} · {a.date} · {a.minutes} min read
          </small>
          {a.audio && (
            <audio
              controls
              preload="none"
              src={a.audio}
              aria-label="Article narration"
            />
          )}
          <Overview item={a} />
          <Markdown>{a.body}</Markdown>
          <CareerAdvice slug={a.slug} />
          {!!a.references.length && <h2>References</h2>}
          {references(a.references).map((r) => (
            <a key={r.url} href={r.url}>
              {r.title} ↗{" "}
            </a>
          ))}
          <p>Tags · {a.tags.join(", ")}</p>
          <Share url={base + "/" + key} />
        </article>
        <section>
          <h2>Related publications</h2>
          <Cards list={articles.filter((x) => x !== a).slice(0, 3)} />
        </section>
      </div>
    );
  return (
    <div
      className={
        "wrap inside " +
        (["about", "events"].includes(key)
          ? "narrow"
          : "")
      }
    >
      <b className="eyebrow">EASSD</b>
      <h1>{pages[key]}</h1>
      {key === "about" && (
        <>
          <p>{mission}</p>
          <h2>What is Effective Altruism?</h2>
          <p>{ea}</p>
          <h2>Why South Sudan?</h2>
          <p>
            For a young person choosing between an apprenticeship and further
            study, a course fee is only part of the cost. Travel, time away from
            work and the chance of finding a job all matter. We want to
            investigate these trade-offs alongside people making them.
          </p>
          <p>
            We are an independent EA-inspired community. Our research starts
            with neglected problems and stays open to any industry or technology
            that can help.
          </p>
          <Action to="learn">Read our essays</Action>
        </>
      )}
      {key === "learn" && (
        <>
          <p>{ea}</p>
          <LearnList articleTopics={articleTopics} lists={["", ...articleTopics].map(t => <Cards key={t} list={essays.filter(a => !t || a.category === t)} />)}>
            <section id="videos">
              <h2>Video overviews</h2>
              <p>Explore these ideas in short videos generated with NotebookLM. Select a video to start streaming.</p>
              <div className="cards">
                {videos.map(v=>{
                  const src = "/videos/"+v.file+".mp4";
                  const related = articles.find(a=>a.video===src);
                  return <div key={v.file} className="learn-card video-card" role="group" aria-label={v.title}>
                    <Film src={src} poster={"/videos/"+v.file+".jpg"} title={v.title} duration={v.duration}/>
                    <small>Generated with NotebookLM</small>
                    <h3>{v.title}</h3>
                    {related ? <a className="article-link" href={"/learn/"+related.slug}>
                      <BookOpen size={18} aria-hidden />
                      {v.title === related.title ? "Read the article" : "Read " + related.title}
                    </a> : <small>{v.topic}</small>}
                  </div>
                })}
              </div>
            </section>
          </LearnList>
        </>
      )}
      {key === "opportunities" && board && (
        <>
          <div className="panel row flex-wrap">
            <div>
              <h3>Which roles fit your skills?</h3>
              Explore career options with the AI Career Advisor.
            </div>
            <a className="btn" href={advisor}>AI Career Advisor <ArrowUpRight size={18}/></a>
          </div>
          <h2>Career advice from 80,000 Hours</h2>
          <p>Start with the <a href="https://80000hours.org/career-guide/">career guide</a>, use the <a href="https://80000hours.org/career-planning/">career planning template</a> to compare your options, or read <a href="https://80000hours.org/career-guide/how-to-get-a-job/">how to get a job</a> when you’re ready to apply.</p>
          <h2>Job openings</h2>
          <LiveJobs initial={board} renderedAt={Date.now()} />
        </>
      )}
      {key === "ecosystem" && (
        <>
          <p>
            Independent resources for learning, giving and career planning.
            Inclusion implies no partnership or endorsement.
          </p>
          <div className="cards">
            {resources.map((r) => (
              <a className="resource" key={r.url} href={r.url}>
                <h3>
                  {r.title} <ArrowUpRight size={20} />
                </h3>
                {r.description}
              </a>
            ))}
          </div>
        </>
      )}
      {key === "events" && <Events />}
      {key === "get-involved" && (
        <>
          <p>
            Join Effective Altruism South Sudan, find ways to put your skills to
            work or talk through a decision with us. Choose how you’d like to start.
          </p>
          <Interest />
        </>
      )}
    </div>
  );
}

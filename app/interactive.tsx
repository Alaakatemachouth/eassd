"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, ArrowRight, ArrowUpRight, Copy, Play } from "lucide-react";
export function OverviewPanel({ children }: { children: React.ReactNode }) {
  return <details className="learn-video" onToggle={({currentTarget}) => {
    if (!currentTarget.open) currentTarget.querySelector("video")?.pause();
  }}>{children}</details>;
}
export function Film({ src, poster, title, duration }: {
  src: string; poster: string; title: string; duration?: string;
}) {
  const [started, setStarted] = useState(false);
  return started ? (
    <video className="film" controls autoPlay playsInline aria-label={title} src={src}
      onPlay={event => {
        for (const other of document.querySelectorAll("video")) {
          if (other !== event.currentTarget) other.pause();
        }
      }}>
      <a href={src}>Open video</a>
    </video>
  ) : (
    <button className="film" type="button" onClick={() => setStarted(true)}
      aria-label={"Play " + title + (duration ? ", " + duration : "")}>
      <img loading="lazy" src={poster} alt="" />
      <span><Play size={21} fill="currentColor" aria-hidden /></span>
      {duration && <small>{duration}</small>}
    </button>
  );
}
import type catalog from "../content/catalog.json";
export function Navigation({ pages }: { pages: Record<string, string> }) {
  const [open, set] = useState(false),
    current = usePathname().split("/")[1];
  return (
    <>
      <button
        className="toggle"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="nav"
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav
        id="nav"
        className={open ? "open" : ""}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            set(false);
            document.querySelector<HTMLButtonElement>(".toggle")?.focus();
          }
        }}
      >
        {Object.entries(pages).map(([k, v]) => (
          <a
            key={k}
            aria-current={current === k ? "page" : undefined}
            className={k === "get-involved" ? "btn" : ""}
            href={"/" + k}
          >
            {v}
            {k === "get-involved" && <ArrowRight size={16} />}
          </a>
        ))}
      </nav>
    </>
  );
}
type Job = Omit<(typeof catalog.jobs)[number], "approved">;
export function Board({
  jobs,
  categories,
}: {
  jobs: Job[];
  categories: string[];
}) {
  const [q, set] = useState<Record<string, string>>({});
  const router = useRouter();
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BOARD_URL) return;
    const refresh = () => { if (!document.hidden) router.refresh(); };
    const timer = setInterval(refresh, 2 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  const results = jobs.filter(
    (j) =>
      (!q.search || [j.title,j.organization,j.description].join(" ").toLowerCase().includes(q.search.trim().toLowerCase())) &&
      (!q.Category ||
        (q.Category === "Remote work"
          ? j.remote
          : j.category === q.Category)) &&
      (!q.Location || q.Location === j.location) &&
      (!q.Remote || j.remote === (q.Remote === "Yes")) &&
      (!q.Experience || q.Experience === j.level) &&
      (!q.date || (j.deadline && j.deadline <= q.date)),
  );
  return (
    <>
      <div className="filters">
        <label>Search jobs
          <input type="search" placeholder="Role or employer" value={q.search || ""}
            onChange={e=>set({...q,search:e.target.value})}/>
        </label>
        {Object.entries({
          Category: [...new Set([...categories, ...jobs.map(j=>j.category)])],
          Location: [...new Set(jobs.map((j) => j.location))],
          Remote: ["Yes", "No"],
          Experience: [...new Set(jobs.map((j) => j.level))],
        }).map(([key, list]) => (
          <label key={key}>
            {key}
            <select
              aria-label={key}
              value={q[key] || ""}
              onChange={(e) => set({ ...q, [key]: e.target.value })}
            >
              <option value="">All</option>
              {list.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Deadline by
          <input
            type="date"
            value={q.date || ""}
            onChange={(e) => set({ ...q, date: e.target.value })}
          />
        </label>
      </div>
      <div className="row">
        <p role="status">{results.length} {results.length === 1 ? "result" : "results"}</p>
        <button onClick={() => set({})}>Clear filters</button>
      </div>
      {results.map((j) => (
        <section className="opening" key={j.source || j.title}>
          <div className="opening-top">
            <span>{j.sample ? "Sample · " : ""}{j.category}</span>
            {j.deadline ? <time dateTime={j.deadline}>Closes {new Date(j.deadline).toLocaleDateString("en-GB", {day:"numeric", month:"short",year:"numeric",timeZone:"UTC"})}</time> : "Deadline not listed"}
          </div>
          <h3>{j.title}</h3>
          <strong>{j.organization}</strong>
          <div className="opening-meta">
            <span>{j.location}{j.remote && !/remote/i.test(j.location) && " · Remote eligible"}</span>
            <span>{j.level}</span>
          </div>
          <p className="summary">{j.description}</p>
          {!j.source.startsWith("https://jobs.80000hours.org/") && <p>{j.eligibility}</p>}
          {!j.sample && (
            <div className="opening-links">
              <a className="action" href={j.source}>{j.source.startsWith("https://jobs.80000hours.org/") ? "View on 80,000 Hours" : "Original source"} ↗</a>
              <a className="btn" aria-label={"Apply for " + j.title} href={j.apply}>Apply ↗</a>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
export function Share({ url }: { url: string }) {
  const [msg, set] = useState("Copy link");
  const link = encodeURIComponent(url);
  return (
    <div className="flex flex-wrap gap-5 items-center">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href);
            set("Copied");
          } catch {
            set(location.href);
          }
        }}
      >
        <Copy size={16} />
        {msg}
      </button>
      <a
        href={"https://www.linkedin.com/sharing/share-offsite/?url=" + link}
      >
        LinkedIn <ArrowUpRight size={16} />
      </a>
      <a href={"https://wa.me/?text=" + link}>
        WhatsApp ↗
      </a>
    </div>
  );
}

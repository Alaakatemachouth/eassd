"use client";
import {useEffect, useState} from "react";
import {Board} from "./interactive";
import catalog from "../content/catalog.json";
import type snapshot from "../content/board.json";

export function LearnList({articleTopics,lists,children}:{articleTopics:string[];lists:React.ReactNode[];children:React.ReactNode}) {
  const [topic, setTopic] = useState("");
  useEffect(() => setTopic(new URLSearchParams(location.search).get("topic") || ""), []);
  return <>
    <div className="topics">
            {["", "Videos", ...articleTopics].map((t) => (
              <a
                key={t}
                aria-current={(topic || "") === t ? "true" : undefined}
                href={t ? "?topic=" + encodeURIComponent(t) : "/learn"}
              >
                {t || "All"}
              </a>
            ))}
          </div>
    {topic === "Videos" ? children : <><h2>Articles</h2>{lists[articleTopics.indexOf(topic)+1]}</>}
  </>;
}

function openings(board: typeof snapshot) {
  const date = new Date().toISOString().slice(0,10);
  const recent = Date.now() - Date.parse(board.updated) < 7 * 86400000;
  return [
    ...catalog.jobs.filter(j => j.approved && !j.sample && j.source && j.apply),
    ...(recent ? board.jobs : []),
  ].filter(j => !j.deadline || j.deadline >= date);
}
export function LiveJobs({initial, compact=false}:{initial:typeof snapshot;compact?:boolean}) {
  const [latest,setLatest] = useState(initial);
  const board = latest.updated > initial.updated ? latest : initial;
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_BOARD_URL;
    if (!url) return;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const result = await fetch(url!, {signal:controller.signal,cache:"no-store",referrerPolicy:"no-referrer"});
        if (!result.ok) return;
        const data: typeof snapshot = await result.json();
        if (Number.isFinite(Date.parse(data.updated)) && data.jobs.length && data.jobs.every(j =>
            j.source.startsWith("https://jobs.80000hours.org/") && j.apply.startsWith("https://"))) {
          setLatest(old => data.updated >= old.updated ? data : {...old});
        }
      } catch { /* Keep the last working snapshot. */ }
    }
    refresh();
    const timer = setInterval(refresh,120000);
    document.addEventListener("visibilitychange",refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[]);
  if (compact) return <>{openings(board)
              .slice(0, 2)
              .map((j) => (
                <p key={j.source}>
                  <a className="action" href={j.source}>{j.title} ↗</a><br/>
                  {j.organization} · {j.location}
                </p>
              ))}</>;
  return <><p>Global remote roles from the <a href="https://jobs.80000hours.org/">80,000 Hours job board ↗</a>.
            {" "}Last updated <time dateTime={board.updated}>{new Date(board.updated).toLocaleString("en-GB", {timeZone:"Africa/Juba",dateStyle:"medium",timeStyle:"short"})}</time> (Juba time).
            {" "}Confirm eligibility in South Sudan and closing dates with each employer.</p>
          {!openings(board).length && <p>No recent listings available. Visit the full board above for current roles.</p>}
          <Board categories={catalog.categories} jobs={openings(board)} /></>;
}

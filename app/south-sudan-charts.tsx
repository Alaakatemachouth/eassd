"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";

// Rounded readings from the supplied Our World in Data charts in public/charts.
// Each comparison uses the same year, except for the two South Sudan poverty surveys.
const indicators = [
  {
    label: "Schooling", file: "schooling", source: "World Bank",
    headline: "2.5 years",
    context: "of schooling per child in South Sudan in 2020, after adjusting expected years in school for learning outcomes.",
    question: "Which changes would help children learn more for every year they spend in school?",
    max: 9, unit: "",
    rows: [["South Sudan", 2.5], ["Rwanda", 3.9], ["Tanzania", 4.5], ["Burundi", 5.2], ["Kenya", 8.5]],
  },
  {
    label: "Poverty", file: "poverty", source: "World Bank",
    headline: "3 in 4",
    context: "people in South Sudan lived below the $3 a day extreme poverty line in 2016, adjusted for living costs.",
    question: "Which ways of raising incomes reach the poorest households and keep working over time?",
    max: 100, unit: "%",
    rows: [["2016", 76.5], ["2009", 45]],
  },
  {
    label: "Literacy", file: "literacy", source: "UNESCO",
    headline: "27%",
    context: "of people aged 15 or older in South Sudan could read and write a simple sentence in 2008.",
    question: "How many adults can read and write today, and which programmes help those still left out?",
    max: 100, unit: "%",
    rows: [["South Sudan", 27], ["Burundi", 48]],
  },
  {
    label: "Health", file: "life-expectancy", source: "UN WPP",
    headline: "57.6 years",
    context: "was life expectancy at birth in South Sudan in 2023, about six years below the African average.",
    question: "Where could the same health budget prevent the most early deaths?",
    max: 70, unit: " yrs",
    rows: [["South Sudan", 57.6], ["Africa", 63.8]],
  },
] as const;

export function SouthSudanCharts() {
  const [index, select] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!motion.matches);
    const stop = () => { if (motion.matches) setPlaying(false); };
    motion.addEventListener("change", stop);
    return () => motion.removeEventListener("change", stop);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) select(current => (current + 1) % indicators.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [playing]);
  const control = playing ? "Pause chart rotation" : "Start chart rotation";
  return (
    <aside className="evidence" aria-label="South Sudan in numbers">
      <div className="indicators" role="group" aria-label="Choose a measure">
        {indicators.map(({label}, i) => (
          <button type="button" key={label} aria-pressed={index === i}
            onFocus={() => setPlaying(false)}
            onClick={() => { select(i); setPlaying(false); }}>{label}</button>
        ))}
        <button type="button" className="chart-toggle" title={control} aria-label={control}
          onClick={() => setPlaying(value => !value)}>
          {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
        </button>
      </div>
      <div className="chart-stack" aria-live={playing ? "off" : "polite"} aria-atomic="true">
        {indicators.map((chart, i) => (
          <figure key={chart.file} aria-hidden={i !== index}>
            <figcaption>
              <strong>{chart.headline}</strong>
              <span>{chart.context}</span>
            </figcaption>
            <ul className="comparisons">
              {chart.rows.map(([name, value]) => (
                <li key={name}>
                  <span>{name}</span>
                  <div aria-hidden="true"><div style={{width: (100 * value / chart.max) + "%"}} /></div>
                  <span>{value}{chart.unit}</span>
                </li>
              ))}
            </ul>
            <p>{chart.question}</p>
            <div className="chart-source">
              <span>{chart.source} via Our World in Data · Rounded</span>
              <a href={"/charts/" + chart.file + ".png"} target="_blank" rel="noopener"
                onFocus={() => setPlaying(false)}
                aria-label={"Open full " + chart.label.toLowerCase() + " chart and sources in a new tab"}>
                Full chart <ArrowUpRight size={15} aria-hidden />
              </a>
            </div>
          </figure>
        ))}
      </div>
    </aside>
  );
}

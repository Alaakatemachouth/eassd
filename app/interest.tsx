"use client";

import { useState, useRef } from "react";
import { Users, HandHeart, BriefcaseBusiness, MessagesSquare, GraduationCap, UserPlus, Lightbulb, CheckCircle2, Mail } from "lucide-react";

const routes = [
  ["join", "Join the community", "Membership, discussions and news", Users],
  ["volunteer", "Volunteer", "Offer your time and skills", HandHeart],
  ["work", "Find paid work", "Share your skills and the job you want", BriefcaseBusiness],
  ["advice", "Request one-to-one advice", "Careers, giving, decisions or starting an organisation", MessagesSquare],
  ["advisor", "Become a career advisor", "Guide others in your field", GraduationCap],
  ["nominate", "Recommend an advisor", "Nominate someone for an advisory role", UserPlus],
  ["connect", "Make an introduction", "Connect EASSD with a person or organisation", Users],
  ["suggest", "Share a recommendation", "Suggest an idea or improvement for EASSD", Lightbulb],
] as const;
type Route = (typeof routes)[number][0];
const topics = {
  "Career advice": "What career options are you considering, and what matters most to you?",
  "Choosing effective charities": "Which causes or places would you like your donation to support?",
  "Making a decision": "What are you deciding, and which options are you weighing?",
  "Starting an effective organisation": "Who would you like to help, and what would you like to work out before starting?",
};
const questions: Record<Route, string> = {
  join: "What would you like to get involved in? (optional)",
  volunteer: "What would you like to help with?",
  work: "What kind of paid work are you looking for?",
  advice: "What would you like to discuss?",
  advisor: "Who could you advise, and what experience would you draw on?",
  nominate: "Which advisory role would suit them, and why?",
  connect: "How could working together help people in South Sudan?",
  suggest: "What would you recommend, and how would it help?",
};

function localDay() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function Interest() {
  const [route, choose] = useState<Route>("join");
  const [topic, setTopic] = useState<keyof typeof topics>("Career advice");
  const [meeting, setMeeting] = useState(false);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const title = routes.find(([id]) => id === route)![1];
  const advice = route === "advice";
  const introduction = route === "nominate" || route === "connect";
  const question = advice ? topics[topic] : questions[route];

  function focusPanel() {
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "nearest" });
      if (panel.current && panel.current.getBoundingClientRect().top < 0)
        panel.current.scrollIntoView({ block: "start" });
    });
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    for (const [key, value] of data) {
      const text = String(value).trim();
      const input = form.elements.namedItem(key);
      if ((input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) && input.required && !text) {
        input.focus();
        input.setCustomValidity("Please enter a response.");
        form.reportValidity();
        return;
      }
    }
    setStatus("");
    setPending(true);
    try {
      const response = await fetch("/api/interest", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({kind:title, ...Object.fromEntries(data)}),
      });
      const receipt = await response.json();
      let delivered = response.ok && receipt.ok;
      if (response.ok && receipt.payload) {
        // Public FormSubmit form identifier, intended for use in the form action.
        const delivery = await fetch("https://formsubmit.co/ajax/a4715683c331c0817ef1fa325dce1df1", {
          method:"POST", headers:{"Content-Type":"application/json",Accept:"application/json"},
          body:JSON.stringify(receipt.payload), signal:AbortSignal.timeout(115000),
        });
        const result = await delivery.json();
        delivered = delivery.ok && (result.success === true || result.success === "true") &&
          !/activat|confirm your email/i.test(result.message || "");
      }
      if (delivered) {
        setSent(true);
        focusPanel();
      } else if (response.status === 429) {
        setStatus("Please wait 30 seconds before submitting another request.");
      } else if (response.status === 503) {
        setStatus("Email delivery is awaiting setup. Please try again later.");
      } else {
        setStatus("We couldn’t confirm delivery. Your details are still here. Please try again later.");
      }
    } catch {
      setStatus("We couldn’t confirm delivery. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return <div className="involvement">
    <div className="involve-options" role="group" aria-label="Choose how to get involved">
      {routes.map(([id, label, description, Icon]) =>
        <button type="button" disabled={pending} key={id} aria-pressed={route === id} aria-controls="interest-form"
          onClick={() => {
            if (route !== id || sent) { choose(id); setMeeting(false); setSent(false); setStatus(""); }
            focusPanel();
          }}>
          <Icon size={22} aria-hidden />
          <span>{label}<small>{description}</small></span>
          {route === id && <CheckCircle2 size={19} aria-hidden />}
        </button>
      )}
    </div>
    <div id="interest-form" ref={panel} tabIndex={-1} className="interest-panel">
      <h2>{sent ? "Request submitted" : title}</h2>
      {sent ? <div className="interest-fields" role="status">
        <p>Thank you. Your request has been submitted to EASSD.</p>
        {(advice || meeting) && <p>We’ll reply by email to agree on a meeting time. Your appointment is still pending.</p>}
        <button type="button" className="btn" onClick={()=>{setSent(false); setMeeting(false); focusPanel()}}>Make another request</button>
      </div> : <form method="dialog" onSubmit={submit} onInput={event => {
        const field = event.target;
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.setCustomValidity("");
      }}>
        <fieldset disabled={pending} className="interest-fields">
        <input name="website" className="hidden" hidden tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <div className="interest-pair">
          <label>Your name<input name="Name" autoComplete="name" maxLength={80} required /></label>
          <label>Your email<input type="email" name="Reply email" autoComplete="email" maxLength={160} required /></label>
        </div>
        <div className="interest-fields" key={route}>
          {route === "join" && <label>What interests you most?
            <select name="Interest">
              {["Community membership", "Newsletter subscription", "Research discussions", "Mentorship", "Contributing an article", "Institutional collaboration"].map(s => <option key={s}>{s}</option>)}
            </select>
          </label>}
          {advice && <label>What do you need advice on?
            <select name="Advice topic" value={topic} onChange={e=>setTopic(e.target.value as keyof typeof topics)}>
              {Object.keys(topics).map(t => <option key={t}>{t}</option>)}
            </select>
          </label>}
          {["work","volunteer","advisor"].includes(route) && <>
            <label>Skills and experience<textarea rows={3} name="Skills and experience" maxLength={500} placeholder="Include skills from study, paid work or community projects." required /></label>
            <label>Availability and location<input name="Availability and location" maxLength={130} placeholder="Days, hours, location or remote work" required /></label>
          </>}
          {route === "work" && <>
            <label className="interest-check"><input type="checkbox" name="Open to volunteering" value="Yes" />I’m also open to volunteering.</label>
            <p>We can consider your interests when opportunities arise. You can also <a href="/opportunities" target="_blank" rel="noreferrer">browse current openings</a> and apply directly.</p>
          </>}
          {introduction && <>
            <label>Who would you like us to meet?<input name="Suggested contact" required maxLength={140} placeholder="Name, role or organisation" /></label>
            <label>Public profile or work website (optional)<input type="url" name="Public link" maxLength={250} placeholder="https://" /></label>
            <label>How can we connect?
              <select name="Introduction">
                <option>I can introduce you by email</option>
                <option>Contact me to discuss the introduction</option>
                <option>Use the public contact information on their website</option>
              </select>
            </label>
            <p>Ask permission before sharing someone’s name. Leave private phone numbers and personal email addresses out of this request.</p>
          </>}
          <label>{question}<textarea name="Message" rows={4} maxLength={900} required={route !== "join"} /></label>
        </div>
        {!advice && <label className="interest-check"><input type="checkbox" checked={meeting} onChange={e=>setMeeting(e.target.checked)} />I’d like a one-to-one conversation about this.</label>}
        {(advice || meeting) && <fieldset className="interest-time">
          <legend>Request a one-to-one meeting</legend>
          <p>Suggest a time in your time zone. Your booking is confirmed when EASSD replies and agrees on a time.</p>
          <input type="hidden" name="One-to-one meeting" value="Requested" />
          <div className="interest-pair">
            <label>Preferred date<input type="date" name="Preferred date" min={localDay()} required /></label>
            <label>Preferred time<input type="time" name="Preferred time" required /></label>
          </div>
          <label>Time zone or city<input name="Time zone or city" required maxLength={70} placeholder="Juba, Nairobi, London…" /></label>
          <label>Alternative availability (optional)<input name="Other times" maxLength={150} /></label>
        </fieldset>}
        <label className="interest-check" key={"consent-" + (advice ? topic : route)}><input type="checkbox" name="Consent to follow up" required value="Yes" />I agree that EASSD may use these details to respond to my request.</label>
        <p><a href="https://formsubmit.co/documentation" target="_blank" rel="noreferrer">FormSubmit</a> forwards this request to EASSD by email and keeps a copy for 30 days. Leave out sensitive information.</p>
        <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Submit request"} <Mail size={17} aria-hidden /></button>
        </fieldset>
        {status && <p role="alert">{status}</p>}
      </form>}
    </div>
  </div>;
}

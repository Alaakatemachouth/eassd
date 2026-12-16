const requests = new Map<string, number>();
const kinds = ["Join the community", "Volunteer", "Find paid work", "Request one-to-one advice",
  "Become a career advisor", "Recommend an advisor", "Make an introduction", "Share a recommendation"];
const fields = ["Name", "Reply email", "Interest", "Advice topic", "Skills and experience",
  "Availability and location", "Open to volunteering", "Suggested contact", "Public link",
  "Introduction", "Message", "One-to-one meeting", "Preferred date", "Preferred time",
  "Time zone or city", "Other times", "Consent to follow up"];

export async function submitInterest(request: Request, base: string, inbox?: string, browserDelivery = false) {
  const fail = (status: number) => Response.json({ok:false}, {status});
  const origin = new URL(base).origin;
  if (request.headers.get("origin") !== origin) return fail(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail(415);
  if (Number(request.headers.get("content-length")) > 16384) return fail(413);
  const data = await request.json().catch(()=>null);
  if (!data || !kinds.includes(data.kind) || data.website || data["Consent to follow up"] !== "Yes") return fail(400);
  const values: Record<string,string> = {};
  for (const key of fields) {
    const value = data[key] ?? "";
    if (typeof value !== "string" || value.length > 1000) return fail(400);
    if (value.trim()) values[key] = value.trim();
  }
  const email = values["Reply email"];
  if (!values.Name || values.Name.length > 80 || !email || email.length > 160 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || /[\r\n]/.test(values.Name)) return fail(400);
  if (data.kind !== "Join the community" && !values.Message) return fail(400);
  if (data.kind === "Request one-to-one advice" && !values["Advice topic"]) return fail(400);
  if ((data.kind === "Request one-to-one advice" || values["One-to-one meeting"]) &&
      (!values["Preferred date"] || !values["Preferred time"] || !values["Time zone or city"])) return fail(400);
  const now = Date.now();
  for (const [key, expiry] of requests) if (expiry <= now) requests.delete(key);
  const key = email.toLowerCase();
  if (requests.has(key) || requests.size >= 40) return fail(429);
  requests.set(key, now + 30000);
  if (!inbox) return fail(503);
  const source = new URL("/get-involved", origin).href;
  const payload = {
        _subject:"EASSD • " + data.kind, _url:source, _template:"table",
        name:values.Name, email, Request:data.kind,
        Details:Object.entries(values).slice(2).map(([k,v])=>k+" — "+v).join("\n"),
      };
  if (browserDelivery) return Response.json({ok:false,payload}, {headers:{"Cache-Control":"no-store"}});
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),95000);
  try {
    const result = await fetch("https://formsubmit.co/ajax/" + inbox.trim(), {
      method:"POST", signal:controller.signal,
      headers:{"Content-Type":"application/json", Accept:"application/json", Referer:source, Origin:origin},
      body:JSON.stringify(payload),
    });
    const reply = await result.json().catch(()=>null);
    if (!reply) return Response.json({ok:false, providerStatus:result.status},{status:502});
    if (result.ok && (reply.success === true || reply.success === "true") &&
        !/activat|confirm your email/i.test(reply.message || "")) return Response.json({ok:true});
    if (/activat|confirm your email/i.test(reply.message || "")) return fail(503);
    const message = String(reply.message || "");
    const reason = /captcha|spam|bot/i.test(message) ? "verification" :
      /domain|origin|url|originating|referer/i.test(message) ? "origin" :
      /email|address/i.test(message) ? "address" :
      /limit|frequen|wait|too many/i.test(message) ? "busy" : "declined";
    return Response.json({ok:false,providerStatus:result.status,reason},{status:502});
  } catch (error) {
    const reason = controller.signal.aborted ? "timeout" : error instanceof TypeError ? "network" : "unavailable";
    return Response.json({ok:false,reason},{status:controller.signal.aborted ? 504 : 502});
  } finally {
    clearTimeout(timer);
  }
}

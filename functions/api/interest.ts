import { submitInterest } from "../../lib/interest";

export function onRequestPost({request, env}: {request: Request; env: { EASSD_INBOX?: string }}) {
  return submitInterest(request, request.url, env.EASSD_INBOX, true);
}

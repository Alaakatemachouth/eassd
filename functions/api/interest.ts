import { submitInterest } from "../../lib/interest";

export function onRequestPost({request}: {request: Request}) {
  return submitInterest(request, request.url, true);
}

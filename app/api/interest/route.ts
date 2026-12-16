import { base } from "../../data";
import { submitInterest } from "../../../lib/interest";

export function POST(request: Request) {
  return submitInterest(request, base, process.env.EASSD_INBOX);
}

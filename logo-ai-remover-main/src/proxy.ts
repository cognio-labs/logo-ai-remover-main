import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { trackAICrawlerRequest } from "@datafast/ai-crawl";

const DEFAULT_DATAFAST_WEBSITE_ID = "dfid_pGdC3bDrY2YwsvCNsARs5";

/**
 * Records known AI, search, and training crawler requests with DataFast.
 *
 * Placed inside src/ so Next.js 16 runs it alongside src/app/.
 * DataFast uses event.waitUntil internally, so this stays non-awaited.
 */
export function proxy(request: NextRequest, event: NextFetchEvent) {
  const websiteId = process.env.DATAFAST_WEBSITE_ID || DEFAULT_DATAFAST_WEBSITE_ID;
  const authToken = process.env.DATAFAST_BOT_TOKEN;

  trackAICrawlerRequest(request, event, {
    websiteId,
    ...(authToken ? { authToken } : {}),
  });

  return NextResponse.next();
}

export const config = {
  // Keep crawler-discovery files such as robots.txt, llms.txt, and sitemaps
  // trackable while avoiding proxy invocation for API and Next static requests.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};

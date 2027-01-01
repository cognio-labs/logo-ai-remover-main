import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { trackAICrawlerRequest } from "@datafast/ai-crawl";
import { crawlerReporting } from "@/lib/server/bot-tracking";

/**
 * Records known AI, search, and training crawler requests with DataFast.
 * Setup guide: https://datafa.st/docs/bot-traffic-tracking
 *
 * Placed inside src/ so Next.js 16 runs it alongside src/app/.
 */
export function proxy(request: NextRequest, event: NextFetchEvent) {
  // Do not await this: DataFast finishes in the background through event.waitUntil.
  trackAICrawlerRequest(request, event, {
    websiteId: process.env.DATAFAST_WEBSITE_ID?.trim() || "dfid_V7j5JzvHOdmUgfGYd8ynv",
    authToken: process.env.DATAFAST_BOT_TOKEN?.trim(),
    ...crawlerReporting,
  });

  return NextResponse.next();
}

export const config = {
  // Keep crawler-discovery files such as robots.txt, llms.txt, and sitemaps
  // trackable while avoiding proxy invocation for API and Next static requests.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};

import type { DataFastCrawlerTrackingConfig } from "@datafast/ai-crawl";

// Query strings can hold sign-in codes or unsubscribe tokens, so they are never reported.
const withoutQuery = (url: string) => url.split(/[?#]/)[0];

/**
 * Extra options for DataFast's `trackAICrawlerRequest`, used in src/proxy.ts.
 *
 * DataFast answers HTTP 200 even when it drops an event (`{"success":true,"tracked":false}`),
 * and the package ignores the reply. The reply is read here so that a dropped event shows up
 * in the Vercel logs as `[bot-traffic]` instead of looking like "no bots came".
 */
export const crawlerReporting = {
  // DataFast matches this IP against each crawler's published ranges. Vercel sets these
  // headers itself; the package would trust a visitor-supplied cf-connecting-ip first.
  getIp: ({ headers }) => headers.get("x-real-ip") || headers.get("x-vercel-forwarded-for"),
  // Runs after the response is sent, so a slower DataFast reply costs the visitor nothing.
  timeoutMs: 3000,
  fetch: async (input, init) => {
    const report = JSON.parse(String(init?.body));
    report.href = withoutQuery(report.href);
    if (report.referrer) report.referrer = withoutQuery(report.referrer);
    const visit = `[bot-traffic] ${report.ai.agent} ${new URL(report.href).pathname}`;

    let response: Response;
    try {
      response = await fetch(input, { ...init, body: JSON.stringify(report) });
    } catch (error) {
      console.warn(`${visit} not recorded: could not reach DataFast`, error);
      throw error;
    }

    const reply = await response
      .clone()
      .json()
      .catch(() => null);
    if (!response.ok) {
      console.warn(`${visit} not recorded: ${response.status} ${reply?.error || "no details"}`);
    } else if (reply?.reason === "unverified_crawler") {
      // Expected for anyone faking a crawler user agent.
      console.info(`${visit} ignored: IP is not a published crawler address`);
    } else if (reply?.tracked === false) {
      console.warn(`${visit} not recorded: ${reply.reason || "no reason given"}`);
    }
    return response;
  },
} satisfies Partial<DataFastCrawlerTrackingConfig>;

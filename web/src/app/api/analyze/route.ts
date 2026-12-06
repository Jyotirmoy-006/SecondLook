import { createGeminiAnalyzer } from "@/lib/analysis/ai";
import { createLinkNetwork } from "@/lib/analysis/net";
import { getConfig } from "@/lib/server/config";
import { createAnalyzeHandler } from "@/lib/server/handler";
import { createRateLimiter } from "@/lib/server/rate-limit";

export const maxDuration = 60;

let handler: ReturnType<typeof createAnalyzeHandler> | undefined;

function getHandler() {
  if (handler) return handler;
  const config = getConfig();
  handler = createAnalyzeHandler({
    ai: config.GEMINI_API_KEY
      ? createGeminiAnalyzer({
          apiKey: config.GEMINI_API_KEY,
          models: [config.GEMINI_MODEL, ...config.GEMINI_FALLBACK_MODEL.split(",")],
          timeoutMs: config.GEMINI_TIMEOUT_MS,
          thinking: config.GEMINI_THINKING,
        })
      : undefined,
    net: createLinkNetwork(config.SAFE_BROWSING_API_KEY),
    limiter: createRateLimiter({ perMinute: config.RATE_LIMIT_PER_MINUTE, perDay: config.RATE_LIMIT_PER_DAY }),
    log: (event, data) => console.info(JSON.stringify({ event, ...data })),
  });
  return handler;
}

export async function POST(request: Request): Promise<Response> {
  return getHandler()(request);
}

import "server-only";
import type { AiAnalyzer } from "../analysis/ai";
import { analyzeContent } from "../analysis/engine";
import type { LinkNetwork } from "../analysis/net";
import { AnalyzeRequestSchema } from "../analysis/schema";
import { imageMatchesType } from "./image";
import { clientKey, type RateLimiter } from "./rate-limit";

export const MAX_BODY_BYTES = 4_400_000;

export interface HandlerDeps {
  ai?: AiAnalyzer;
  net: LinkNetwork;
  limiter: RateLimiter;
  log?: (event: string, data: Record<string, unknown>) => void;
}

const NO_STORE = { "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };

function error(status: number, code: string, message: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ error: { code, message } }), { status, headers: { ...NO_STORE, ...extra } });
}

/**
 * POST /api/analyze. Validates and rate-limits, then runs the engine.
 * Message content is never logged; only sizes, kinds and timings.
 */
export function createAnalyzeHandler(deps: HandlerDeps) {
  return async function handle(request: Request): Promise<Response> {
    const started = Date.now();
    const type = request.headers.get("content-type") ?? "";
    if (!type.toLowerCase().startsWith("application/json")) {
      return error(415, "unsupported_media_type", "Send JSON.");
    }
    const declared = Number(request.headers.get("content-length") ?? "0");
    if (declared > MAX_BODY_BYTES) return error(413, "too_large", "That is too large to check. Try a smaller screenshot.");

    const limit = deps.limiter.check(clientKey(request.headers));
    if (!limit.ok) {
      return error(429, "rate_limited", "Too many checks in a short time. Please wait a moment.", {
        "retry-after": String(limit.retryAfterSec),
      });
    }

    let raw: string;
    try {
      raw = await request.text();
    } catch {
      return error(400, "bad_request", "Could not read the request.");
    }
    if (raw.length > MAX_BODY_BYTES) return error(413, "too_large", "That is too large to check. Try a smaller screenshot.");

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return error(400, "bad_json", "The request was not valid JSON.");
    }

    const parsed = AnalyzeRequestSchema.safeParse(json);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return error(400, "invalid_input", first?.message && !first.message.startsWith("Invalid") ? first.message : "Please check what you entered.");
    }
    const req = parsed.data;
    if (req.kind === "image" && !imageMatchesType(req.image.data, req.image.mimeType)) {
      return error(400, "invalid_image", "That file is not a valid JPEG, PNG or WebP image.");
    }

    try {
      const result = await analyzeContent(req, { ai: deps.ai, net: deps.net });
      deps.log?.("analyze", {
        kind: req.kind,
        bytes: raw.length,
        verdict: result.verdict,
        ai: result.ai.used,
        ms: Date.now() - started,
      });
      return new Response(JSON.stringify(result), { status: 200, headers: NO_STORE });
    } catch (err) {
      deps.log?.("analyze_error", { kind: req.kind, name: err instanceof Error ? err.name : "unknown" });
      return error(500, "internal", "Something went wrong while checking. Please try again.");
    }
  };
}

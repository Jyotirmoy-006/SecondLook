import "server-only";
import { z } from "zod";

const ModelName = z.string().trim().regex(/^[\w.-]+$/);

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().trim().min(20).optional(),
  GEMINI_MODEL: ModelName.default("gemini-3.5-flash-lite"),
  /** Comma-separated, tried in order when the primary model is busy or out of quota. */
  GEMINI_FALLBACK_MODEL: z.string().trim().regex(/^[\w.-]+(,[\w.-]+)*$/).default("gemini-3.1-flash-lite,gemini-3-flash-preview"),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(60000).default(12000),
  GEMINI_THINKING: z.enum(["OFF", "MINIMAL", "LOW", "MEDIUM", "HIGH"]).default("LOW"),
  SAFE_BROWSING_API_KEY: z.string().trim().min(20).optional(),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).max(1000).default(12),
  RATE_LIMIT_PER_DAY: z.coerce.number().int().min(1).max(100000).default(300),
});

export type ServerConfig = z.infer<typeof EnvSchema>;

/** Parses env vars. Empty strings count as unset so a blank .env line is harmless. */
export function parseConfig(env: Record<string, string | undefined>): ServerConfig {
  const cleaned = Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined && v.trim() !== ""));
  const result = EnvSchema.safeParse(cleaned);
  if (!result.success) {
    const fields = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid server configuration: ${fields}`);
  }
  return result.data;
}

let cached: ServerConfig | undefined;
export function getConfig(): ServerConfig {
  cached ??= parseConfig(process.env);
  return cached;
}

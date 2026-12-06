import { connection } from "next/server";
import { getConfig } from "@/lib/server/config";

export async function GET(): Promise<Response> {
  await connection();
  const config = getConfig();
  return Response.json(
    { ok: true, ai: Boolean(config.GEMINI_API_KEY), safeBrowsing: Boolean(config.SAFE_BROWSING_API_KEY) },
    { headers: { "cache-control": "no-store" } },
  );
}

import { maskSensitive } from "../analysis/mask";
import type { AnalysisResult, AnalyzeRequest } from "../analysis/schema";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

/** Sends content for analysis. Text is masked in the browser before it leaves the device. */
export async function analyze(req: AnalyzeRequest, signal?: AbortSignal): Promise<AnalysisResult> {
  const body = req.kind === "text" ? { ...req, text: maskSensitive(req.text).text } : req;
  let res: Response;
  try {
    res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    throw new ApiError("Could not reach SecondLook. Check your internet connection.", 0);
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      json && typeof json === "object" && "error" in json
        ? String((json as { error: { message?: string } }).error.message ?? "")
        : "";
    throw new ApiError(message || "Something went wrong. Please try again.", res.status);
  }
  return json as AnalysisResult;
}

import { AiUnavailableError, type AiAnalyzer, type AiOutput } from "./ai";
import { defaultActions, defaultSummary, guessScamType } from "./guidance";
import { analyzeLink } from "./links";
import { maskSensitive } from "./mask";
import type { LinkNetwork } from "./net";
import { runRules } from "./rules";
import type { AnalysisResult, AnalyzeRequest, Highlight, LinkReport, Signal, Span, UpiReport } from "./schema";
import { fuse, verdictFor } from "./score";
import { senderSignals } from "./sender";
import { parseUpiUri, upiSignals } from "./upi";
import { analyzeUrlStatic, extractUrls, normalizeUrl, type FoundUrl } from "./url";

export interface EngineDeps {
  ai?: AiAnalyzer;
  net: LinkNetwork;
}

const AI_NOTES: Record<AiUnavailableError["reason"], string> = {
  no_key: "AI analysis is not configured. Showing SecondLook's rule-based checks.",
  rate_limited: "AI is busy right now. Showing SecondLook's rule-based checks.",
  timeout: "AI took too long. Showing SecondLook's rule-based checks.",
  bad_output: "AI answer could not be verified. Showing SecondLook's rule-based checks.",
  upstream: "AI is unavailable. Showing SecondLook's rule-based checks.",
};

/** Upper bound on all AI attempts together; the route allows 60 s in total. */
const AI_DEADLINE_MS = 30_000;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Finds where an AI quote really occurs. Returns null for invented quotes. */
export function locateQuote(text: string, quote: string): Span | null {
  const q = quote.trim();
  if (q.length < 3) return null;
  const exact = text.indexOf(q);
  if (exact >= 0) return { start: exact, end: exact + q.length };
  const loose = new RegExp(escapeRegex(q).replace(/\s+/g, "\\s+"), "iu").exec(text);
  return loose ? { start: loose.index, end: loose.index + loose[0].length } : null;
}

/** App names reach the prompt outside the untrusted fence, so only plain names pass. */
export function safeAppName(app: string | undefined): string | undefined {
  if (!app) return undefined;
  const clean = app.replace(/\s+/g, " ").replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/ {2,}/g, " ").trim().slice(0, 40);
  return clean.length > 0 ? clean : undefined;
}

function channelOf(req: AnalyzeRequest): string {
  const app = safeAppName(req.source?.app);
  const base = { text: "pasted message", url: "link", qr: "QR code", image: "screenshot" }[req.kind];
  return app ? `${base} from ${app}` : base;
}

function linkHighlights(found: FoundUrl[], reports: LinkReport[]): Highlight[] {
  const out: Highlight[] = [];
  found.forEach((f, i) => {
    const risky = reports[i]?.signals.filter((s) => !s.trust && s.severity !== "info" && s.severity !== "low");
    if (risky && risky.length > 0) {
      out.push({ ...f.span, tactic: "suspicious_link", reason: risky[0].title, source: "link" });
    }
  });
  return out;
}

async function runLinks(found: FoundUrl[], net: LinkNetwork): Promise<LinkReport[]> {
  return Promise.all(found.map((f) => analyzeLink(f.raw, net)));
}

function staticFacts(found: FoundUrl[]): string[] {
  const facts: string[] = [];
  for (const f of found) {
    const url = normalizeUrl(f.raw);
    if (!url) continue;
    const s = analyzeUrlStatic(url);
    const notes = s.signals.filter((x) => x.severity !== "low").map((x) => x.title);
    facts.push(`Link ${s.displayHost}: ${notes.length ? notes.join("; ") : "no static red flags"}`);
  }
  return facts;
}

export async function analyzeContent(req: AnalyzeRequest, deps: EngineDeps): Promise<AnalysisResult> {
  let text = "";
  let maskedItems = 0;
  let upi: UpiReport | undefined;
  const signals: Signal[] = [];

  if (req.kind === "text") {
    const masked = maskSensitive(req.text);
    text = masked.text;
    maskedItems = masked.count;
  } else if (req.kind === "url") {
    text = req.url;
  } else if (req.kind === "qr") {
    text = req.payload;
    upi = parseUpiUri(req.payload) ?? undefined;
  } else {
    text = req.note ? maskSensitive(req.note).text : "";
  }

  // 1. Deterministic checks on whatever text we already have.
  let found: FoundUrl[] =
    req.kind === "url" || (req.kind === "qr" && !upi)
      ? [{ raw: text, span: { start: 0, end: text.length } }]
      : extractUrls(text);
  if (!upi) {
    const inlineUpi = /upi:\/\/pay\?[^\s]+/i.exec(text);
    if (inlineUpi) upi = parseUpiUri(inlineUpi[0]) ?? undefined;
  }

  const ruleOut = req.kind === "url" ? { signals: [], highlights: [] } : runRules(text);
  signals.push(...ruleOut.signals, ...senderSignals(req.source, text));
  if (upi) signals.push(...upiSignals(upi, req.kind === "image" ? (req.note ?? "") : text));
  const highlights: Highlight[] = [...ruleOut.highlights];

  // 2. Network link checks and the AI run in parallel.
  const linkPromise = runLinks(found, deps.net);
  let ai: AiOutput | undefined;
  let aiNote: string | undefined;
  const aiPromise: Promise<void> = deps.ai
    ? deps.ai
        .analyze({
          text: req.kind === "image" ? (text || undefined) : text,
          image: req.kind === "image" ? req.image : undefined,
          language: req.language,
          facts: [
            ...staticFacts(found),
            ...signals.filter((s) => (s.floor ?? 0) >= 70).map((s) => `Rule check: ${s.title}`),
          ],
          channel: channelOf(req),
        }, AbortSignal.timeout(AI_DEADLINE_MS))
        .then((out) => {
          ai = out;
        })
        .catch((err: unknown) => {
          aiNote = err instanceof AiUnavailableError ? AI_NOTES[err.reason] : AI_NOTES.upstream;
        })
    : Promise.resolve().then(() => {
        aiNote = AI_NOTES.no_key;
      });

  let links = await linkPromise;
  await aiPromise;

  // 3. Screenshots: the AI read the text, so run the code checks on it too.
  if (req.kind === "image" && ai?.extractedText) {
    const masked = maskSensitive(ai.extractedText.slice(0, 6000));
    text = req.note ? `${masked.text}\n\n${text}` : masked.text;
    maskedItems += masked.count;
    // Offsets changed, so redo the rule highlights on the combined text.
    const extra = runRules(text);
    highlights.length = 0;
    highlights.push(...extra.highlights);
    for (const s of extra.signals) if (!signals.some((x) => x.id === s.id)) signals.push(s);
    found = extractUrls(text);
    links = await runLinks(found, deps.net);
    if (!upi) {
      const inlineUpi = /upi:\/\/pay\?[^\s]+/i.exec(text);
      if (inlineUpi) {
        upi = parseUpiUri(inlineUpi[0]) ?? undefined;
        if (upi) signals.push(...upiSignals(upi, text));
      }
    }
  }

  for (const report of links) signals.push(...report.signals);
  highlights.push(...linkHighlights(found, links));

  // 4. Keep only AI quotes that really exist in the content.
  let droppedQuotes = 0;
  if (ai) {
    for (const t of ai.tactics) {
      const span = locateQuote(text, t.quote);
      if (!span) {
        droppedQuotes += 1;
        continue;
      }
      highlights.push({ ...span, tactic: t.tactic, reason: t.explanation, source: "ai" });
      signals.push({
        id: `ai-${signals.length}`,
        source: "ai",
        severity: "info",
        tactic: t.tactic,
        title: t.explanation,
        detail: `“${text.slice(span.start, span.end)}”`,
        span,
      });
    }
    if (ai.injectionDetected && !signals.some((s) => s.id === "ai-manipulation")) {
      signals.push({
        id: "ai-injection",
        source: "ai",
        severity: "critical",
        tactic: "ai_manipulation",
        floor: 70,
        title: "Content tries to manipulate AI safety checks",
        detail: "The AI found instructions in this content aimed at fooling scam filters.",
      });
    }
  }

  const fused = fuse({ signals, aiScore: ai?.riskScore });
  const ordered = [...signals].sort((a, b) => (b.floor ?? 0) - (a.floor ?? 0));
  // If code evidence overruled the AI, its wording ("looks safe") would contradict
  // the verdict, so fall back to the evidence-based text.
  const aiAgrees = ai !== undefined && verdictFor(ai.riskScore) === fused.verdict;
  if (ai && !aiAgrees && fused.score > ai.riskScore) {
    aiNote = "SecondLook's code checks found hard evidence the AI missed, so they set the verdict.";
  }
  const useAiText = ai !== undefined && aiAgrees;

  return {
    verdict: fused.verdict,
    score: fused.score,
    scamType:
      fused.verdict === "safe"
        ? (useAiText && ai?.scamType) || "No scam detected"
        : (useAiText && ai?.scamType) || guessScamType(signals),
    summary: (useAiText && ai?.summary) || defaultSummary(fused.verdict, ordered),
    text,
    highlights: highlights
      .filter((h) => h.end > h.start && h.end <= text.length)
      .sort((a, b) => a.start - b.start),
    signals: ordered,
    actions: useAiText && ai?.actions.length ? ai.actions : defaultActions(fused.verdict, signals),
    links,
    upi,
    ai: { used: !!ai, note: aiNote, droppedQuotes: droppedQuotes || undefined },
    language: req.language,
    maskedItems,
  };
}

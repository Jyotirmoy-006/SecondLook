"use client";

import Link from "next/link";
import { TACTIC_LABELS } from "@/lib/analysis/guidance";
import type { AnalysisResult, Signal, Verdict } from "@/lib/analysis/schema";
import { useSpeech } from "@/lib/client/use-speech";
import { AnnotatedText } from "./annotated-text";
import { IconAlert, IconArrow, IconEye, IconShield, IconSpeaker, IconStop } from "./icons";

const VERDICT_UI: Record<Verdict, { stamp: string; tone: string; ring: string; text: string; soft: string; Icon: typeof IconAlert }> = {
  dangerous: { stamp: "Scam", tone: "text-danger", ring: "border-danger", text: "Very likely a scam", soft: "bg-danger-soft", Icon: IconAlert },
  suspicious: { stamp: "Careful", tone: "text-warn", ring: "border-warn", text: "Suspicious. Check before you act", soft: "bg-warn-soft", Icon: IconEye },
  safe: { stamp: "Looks OK", tone: "text-safe", ring: "border-safe", text: "No strong scam signs", soft: "bg-safe-soft", Icon: IconShield },
};

const SEVERITY_DOTS: Record<Signal["severity"], number> = { info: 0, low: 1, medium: 2, high: 3, critical: 4 };

function ScoreRuler({ score }: { score: number }) {
  return (
    <div className="mt-6" aria-hidden="true">
      <div className="relative h-3 overflow-hidden rounded-full bg-paper-3">
        <div className="absolute inset-y-0 left-0 w-[35%] bg-safe/70" />
        <div className="absolute inset-y-0 left-[35%] w-[35%] bg-brass-2/80" />
        <div className="absolute inset-y-0 left-[70%] right-0 bg-danger/80" />
      </div>
      <div className="relative h-4">
        <span
          className="absolute top-1 h-0 w-0 -translate-x-1/2 border-x-[7px] border-b-[10px] border-x-transparent border-b-ink"
          style={{ left: `${score}%`, animation: "needle 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) 200ms both" }}
        />
      </div>
      <div className="flex justify-between font-mono text-[0.68rem] uppercase tracking-wider text-muted">
        <span>Safe</span>
        <span>Suspicious</span>
        <span>Scam</span>
      </div>
    </div>
  );
}

function SignalRow({ s }: { s: Signal }) {
  const dots = SEVERITY_DOTS[s.severity];
  return (
    <li className="flex gap-4 border-b border-ink/10 py-3.5 last:border-0">
      <span className="mt-1.5 flex shrink-0 gap-0.5" aria-label={`Severity: ${s.severity}`} role="img">
        {[1, 2, 3, 4].map((d) => (
          <span key={d} className={`h-2.5 w-1.5 rounded-[1px] ${d <= dots ? (dots >= 3 ? "bg-danger" : "bg-brass") : s.trust ? "bg-safe/40" : "bg-ink/15"}`} />
        ))}
      </span>
      <div className="min-w-0">
        <p className="font-semibold leading-snug">
          {s.title}
          {s.floor ? (
            <span className="ml-2 rounded-sm border border-danger/40 px-1 align-middle font-mono text-[0.62rem] uppercase tracking-wider text-danger">
              hard evidence
            </span>
          ) : null}
        </p>
        <p className="mt-0.5 text-[0.95rem] leading-relaxed text-ink/75">{s.detail}</p>
      </div>
      <span className="ml-auto shrink-0 self-start font-mono text-[0.65rem] uppercase tracking-wider text-muted">
        {s.source === "ai" ? "AI" : s.source === "rules" ? "pattern" : s.source}
      </span>
    </li>
  );
}

export function ResultView({ result, onReset }: { result: AnalysisResult; onReset: () => void }) {
  const ui = VERDICT_UI[result.verdict];
  const { isSupported, speaking, speak, stop } = useSpeech();
  const evidence = result.signals.filter((s) => s.source !== "ai");
  const tacticCounts = new Map<string, number>();
  for (const h of result.highlights) tacticCounts.set(TACTIC_LABELS[h.tactic], (tacticCounts.get(TACTIC_LABELS[h.tactic]) ?? 0) + 1);

  const readAloud = () => {
    if (speaking) return stop();
    speak(`${ui.text}. ${result.summary} ${result.actions.slice(0, 3).join(". ")}`, result.language);
  };

  return (
    <article aria-labelledby="verdict-heading" className="space-y-12">
      {/* Verdict slip */}
      <section className={`relative overflow-hidden rounded-sm border-2 ${ui.ring} bg-[#fffdf8] p-6 shadow-[8px_8px_0_#0f1f1b] sm:p-9`}>
        <div className="kolam-ink-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative grid gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted">SecondLook verdict · {result.scamType}</p>
            <h2 id="verdict-heading" className={`mt-3 flex items-center gap-3 font-display text-3xl font-semibold leading-tight sm:text-[2.6rem] ${ui.tone}`}>
              <ui.Icon width={34} height={34} />
              {ui.text}
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed" lang={result.language}>
              {result.summary}
            </p>
            <ScoreRuler score={result.score} />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {isSupported && (
                <button
                  type="button"
                  onClick={readAloud}
                  className="inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-paper"
                  aria-pressed={speaking}
                >
                  {speaking ? <IconStop /> : <IconSpeaker />}
                  {speaking ? "Stop reading" : "Read aloud"}
                </button>
              )}
              <button type="button" onClick={onReset} className="rounded-full px-4 py-2 text-sm font-semibold underline underline-offset-4">
                Check something else
              </button>
              {result.maskedItems > 0 && (
                <span className="font-mono text-xs text-muted">
                  {result.maskedItems} secret code{result.maskedItems > 1 ? "s" : ""} hidden before checking
                </span>
              )}
            </div>
            {result.ai.note && <p className="mt-3 text-sm text-muted">{result.ai.note}</p>}
          </div>

          <div className="flex flex-col items-center justify-center md:pr-4">
            <div
              className={`animate-stamp grid h-40 w-40 place-items-center rounded-full border-[5px] border-double ${ui.ring} ${ui.tone}`}
              role="img"
              aria-label={`Risk score ${result.score} out of 100`}
            >
              <div className="text-center">
                <div className="font-display text-5xl font-bold leading-none">{result.score}</div>
                <div className="mt-1 font-mono text-[0.7rem] uppercase tracking-[0.2em]">{ui.stamp}</div>
              </div>
            </div>
            <p className="mt-3 font-mono text-[0.68rem] uppercase tracking-wider text-muted">Risk out of 100</p>
          </div>
        </div>
      </section>

      {/* Annotated message */}
      {result.text && (
        <section aria-labelledby="annotated-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="annotated-heading" className="font-display text-2xl font-semibold">
              How it tries to trick you
            </h2>
            {tacticCounts.size > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Tricks found">
                {[...tacticCounts].map(([label, count]) => (
                  <li key={label} className="rounded-full border border-ink/25 px-3 py-1 font-mono text-xs">
                    {label} <span className="text-danger">×{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <AnnotatedText text={result.text} highlights={result.highlights} />
        </section>
      )}

      {/* What to do */}
      <section aria-labelledby="actions-heading" className="relative overflow-hidden rounded-sm bg-ink p-7 text-paper sm:p-10">
        <div className="kolam-bg pointer-events-none absolute inset-0 opacity-15" aria-hidden="true" />
        <div className="relative">
          <h2 id="actions-heading" className="font-display text-2xl font-semibold text-brass-2">
            What to do now
          </h2>
          <ol className="mt-6 grid gap-5 md:grid-cols-2" lang={result.language}>
            {result.actions.map((a, i) => (
              <li key={a} className="flex gap-4">
                <span className="font-display text-3xl font-semibold leading-none text-brass-2/80">{i + 1}</span>
                <p className="pt-1 text-[1.05rem] leading-relaxed">{a}</p>
              </li>
            ))}
          </ol>
          {result.verdict !== "safe" && (
            <Link
              href="/recover"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-danger px-5 py-3 font-semibold text-white hover:bg-[#a92c17]"
            >
              Already clicked, paid or shared a code? Get recovery steps <IconArrow />
            </Link>
          )}
        </div>
      </section>

      {/* Evidence */}
      <section aria-labelledby="evidence-heading" className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 id="evidence-heading" className="font-display text-2xl font-semibold">
            Evidence SecondLook checked
          </h2>
          <p className="mt-1 text-sm text-muted">Hard evidence comes from code checks and cannot be overruled by the AI.</p>
          <ul className="mt-4">
            {evidence.length === 0 ? <li className="py-3 text-muted">No warning signs from code checks.</li> : evidence.map((s) => <SignalRow key={s.id} s={s} />)}
          </ul>
        </div>

        <div className="space-y-6">
          {result.links.map((l) => (
            <div key={l.input} className="rounded-sm border border-ink/20 bg-[#fffdf8] p-5">
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted">Link inspected</p>
              <p className="mt-2 break-all font-mono text-sm">{l.input}</p>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted">Real site</dt>
                <dd className="break-all font-semibold">{l.hostname ?? "Unknown"}</dd>
                <dt className="text-muted">Owner</dt>
                <dd>{l.official ?? "Not a known official site"}</dd>
                <dt className="text-muted">Age</dt>
                <dd>{l.ageDays === undefined ? "Unknown" : l.ageDays < 60 ? `${l.ageDays} days` : `${Math.round(l.ageDays / 365)} yr`}</dd>
                <dt className="text-muted">Redirects</dt>
                <dd>{l.redirects.length}</dd>
              </dl>
            </div>
          ))}
          {result.upi && (
            <div className="rounded-sm border-2 border-dashed border-danger/50 bg-danger-soft/40 p-5">
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-danger">Payment QR decoded</p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted">Pays to</dt>
                <dd className="break-all font-semibold">{result.upi.payeeAddress}</dd>
                <dt className="text-muted">Name shown</dt>
                <dd>{result.upi.payeeName ?? "None"}</dd>
                <dt className="text-muted">Amount</dt>
                <dd>{result.upi.amount ? `₹${result.upi.amount}` : "Any amount"}</dd>
              </dl>
              <p className="mt-3 text-sm font-semibold">Scanning this takes money from you. It can never send money to you.</p>
            </div>
          )}
          <div className="rounded-sm border border-ink/15 p-5 text-sm">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted">How this score was made</p>
            <p className="mt-2 leading-relaxed text-ink/80">
              Pattern rules and link checks run first. {result.ai.used ? "Gemini then read the content as untrusted data and its quotes were checked against the original text" : "AI was not used for this check"}
              {result.ai.droppedQuotes ? ` (${result.ai.droppedQuotes} unverifiable quote${result.ai.droppedQuotes > 1 ? "s" : ""} removed)` : ""}. The final score never drops below the hard evidence.
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}

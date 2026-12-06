import { TACTIC_LABELS } from "@/lib/analysis/guidance";
import type { Highlight } from "@/lib/analysis/schema";
import { buildSegments, markClass } from "@/lib/client/segments";

/** The analysed message with scam phrases marked like a proofreader's notes. */
export function AnnotatedText({ text, highlights }: { text: string; highlights: Highlight[] }) {
  const { segments, notes } = buildSegments(text, highlights);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_1fr]">
      <div className="relative rounded-sm border border-ink/15 bg-[#fffdf8] p-6 shadow-[inset_0_1px_0_#fff]">
        <span className="absolute -top-3 left-5 bg-paper px-2 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted">
          What you received
        </span>
        <p className="whitespace-pre-wrap break-words text-[1.05rem] leading-[1.9]" data-testid="annotated-text">
          {segments.map((s, i) => {
            if (!s.tactic) return <span key={s.start}>{s.text}</span>;
            const markIndex = segments.slice(0, i).filter((x) => x.tactic).length;
            const label = TACTIC_LABELS[s.tactic];
            return (
              <span key={s.start}>
                <mark
                  className={markClass(s.tactic)}
                  style={{ ["--i" as string]: markIndex }}
                  aria-label={`${s.text} (${label})`}
                >
                  {s.text}
                </mark>
                {s.endsNotes.length > 0 && (
                  <sup className="ml-0.5 font-mono text-[0.68rem] font-semibold text-danger" aria-hidden="true">
                    {s.endsNotes.join(",")}
                  </sup>
                )}
              </span>
            );
          })}
        </p>
      </div>

      <div>
        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">Margin notes</h3>
        {notes.length === 0 ? (
          <p className="mt-3 text-muted">No manipulative phrases were found in the text.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {notes.map((n) => (
              <li key={n.n} className="flex gap-3 border-l-2 border-ink/15 pl-3" style={{ animation: `rise 500ms ${200 + n.n * 80}ms both` }}>
                <span className="font-mono text-sm font-semibold text-danger">{n.n}</span>
                <div>
                  <span className="inline-block rounded-sm bg-ink px-1.5 py-0.5 font-mono text-[0.68rem] uppercase tracking-wider text-brass-2">
                    {TACTIC_LABELS[n.tactic]}
                  </span>
                  <p className="mt-1 leading-snug">{n.reason}</p>
                  <p className="mt-0.5 text-sm text-muted">“{n.quote.length > 70 ? `${n.quote.slice(0, 70)}…` : n.quote}”</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

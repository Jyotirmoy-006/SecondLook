import type { Highlight, Tactic } from "../analysis/schema";

export interface Note {
  n: number;
  tactic: Tactic;
  reason: string;
  quote: string;
  source: Highlight["source"];
}

export interface Segment {
  text: string;
  start: number;
  /** Tactic of the most important highlight covering this segment, if any. */
  tactic?: Tactic;
  /** Note numbers whose highlight ends at this segment (rendered as superscripts). */
  endsNotes: number[];
  notes: number[];
}

const PRIORITY: Record<Tactic, number> = {
  ai_manipulation: 9,
  payment_trick: 8,
  credential_theft: 8,
  remote_access: 8,
  suspicious_link: 7,
  fear: 6,
  secrecy: 5,
  greed: 4,
  urgency: 3,
  authority: 2,
};

const MAX_NOTES = 12;

/**
 * Splits text into plain and highlighted runs so overlapping highlights render
 * as flat, non-nested spans. Text is always rendered as text nodes, never HTML.
 */
export function buildSegments(text: string, highlights: Highlight[]): { segments: Segment[]; notes: Note[] } {
  const valid = highlights
    .filter((h) => h.start >= 0 && h.end <= text.length && h.end > h.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  // Number each distinct finding once, in reading order.
  const notes: Note[] = [];
  const noteOf = new Map<Highlight, number>();
  for (const h of valid) {
    const key = `${h.tactic}|${h.reason}`;
    let note = notes.find((n) => `${n.tactic}|${n.reason}` === key);
    if (!note) {
      if (notes.length >= MAX_NOTES) continue;
      note = { n: notes.length + 1, tactic: h.tactic, reason: h.reason, quote: text.slice(h.start, h.end), source: h.source };
      notes.push(note);
    }
    noteOf.set(h, note.n);
  }
  const used = valid.filter((h) => noteOf.has(h));

  const cuts = new Set<number>([0, text.length]);
  for (const h of used) {
    cuts.add(h.start);
    cuts.add(h.end);
  }
  const points = [...cuts].sort((a, b) => a - b);

  const segments: Segment[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i];
    const end = points[i + 1];
    if (end <= start) continue;
    const covering = used.filter((h) => h.start <= start && h.end >= end);
    const top = covering.reduce<Highlight | undefined>(
      (best, h) => (!best || PRIORITY[h.tactic] > PRIORITY[best.tactic] ? h : best),
      undefined,
    );
    const noteNums = [...new Set(covering.map((h) => noteOf.get(h)!))].sort((a, b) => a - b);
    const ending = [...new Set(covering.filter((h) => h.end === end).map((h) => noteOf.get(h)!))].sort((a, b) => a - b);
    segments.push({ text: text.slice(start, end), start, tactic: top?.tactic, notes: noteNums, endsNotes: ending });
  }
  return { segments, notes };
}

export function markClass(tactic: Tactic | undefined): string {
  if (!tactic) return "";
  if (tactic === "suspicious_link") return "mark mark-link";
  if (PRIORITY[tactic] >= 6) return "mark mark-danger";
  return "mark mark-warn";
}

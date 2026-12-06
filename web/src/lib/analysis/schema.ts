import { z } from "zod";

/** Limits shared by the client, the API and the tests. */
export const LIMITS = {
  textChars: 6000,
  urlChars: 2048,
  /** Base64 length of an uploaded image (about 3 MB decoded). */
  imageBase64Chars: 4_200_000,
  maxLinksPerRequest: 5,
} as const;

export const LANGUAGES = ["en", "hi", "te"] as const;
export const LanguageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof LanguageSchema>;

/** The manipulation tactics SecondLook explains to the user. */
export const TACTICS = [
  "urgency",
  "fear",
  "authority",
  "greed",
  "secrecy",
  "credential_theft",
  "payment_trick",
  "remote_access",
  "suspicious_link",
  "ai_manipulation",
] as const;
export const TacticSchema = z.enum(TACTICS);
export type Tactic = z.infer<typeof TacticSchema>;

export const SEVERITIES = ["info", "low", "medium", "high", "critical"] as const;
export const SeveritySchema = z.enum(SEVERITIES);
export type Severity = z.infer<typeof SeveritySchema>;

export const VERDICTS = ["safe", "suspicious", "dangerous"] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface Span {
  start: number;
  end: number;
}

/** One piece of evidence. Produced by rules, link checks or Gemini. */
export interface Signal {
  id: string;
  source: "rules" | "link" | "ai" | "sender" | "payment";
  severity: Severity;
  tactic?: Tactic;
  title: string;
  detail: string;
  span?: Span;
  /** Minimum final score this evidence forces. The AI cannot go below it. */
  floor?: number;
  /** Negative evidence (e.g. official domain) lowers the rule score. */
  trust?: boolean;
}

export interface Highlight extends Span {
  tactic: Tactic;
  reason: string;
  source: Signal["source"];
}

export interface LinkReport {
  input: string;
  finalUrl?: string;
  hostname?: string;
  registrableDomain?: string;
  official?: string;
  ageDays?: number;
  redirects: string[];
  signals: Signal[];
}

export interface UpiReport {
  payeeAddress: string;
  payeeName?: string;
  amount?: string;
  note?: string;
}

export interface AnalysisResult {
  verdict: Verdict;
  score: number;
  scamType: string;
  summary: string;
  /** The (masked) text the highlights refer to. */
  text: string;
  highlights: Highlight[];
  signals: Signal[];
  actions: string[];
  links: LinkReport[];
  upi?: UpiReport;
  ai: { used: boolean; note?: string; droppedQuotes?: number };
  language: Language;
  maskedItems: number;
}

const SourceSchema = z
  .object({
    app: z.string().trim().max(80).optional(),
    sender: z.string().trim().max(120).optional(),
    senderKnown: z.boolean().optional(),
  })
  .strict();

const base = {
  language: LanguageSchema.default("en"),
  source: SourceSchema.optional(),
};

export const AnalyzeRequestSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("text"),
      text: z.string().trim().min(1, "Paste a message to check.").max(LIMITS.textChars),
      ...base,
    })
    .strict(),
  z
    .object({
      kind: z.literal("url"),
      url: z.string().trim().min(3, "Enter a link to check.").max(LIMITS.urlChars),
      ...base,
    })
    .strict(),
  z
    .object({
      kind: z.literal("qr"),
      payload: z.string().trim().min(1).max(LIMITS.urlChars),
      ...base,
    })
    .strict(),
  z
    .object({
      kind: z.literal("image"),
      image: z
        .object({
          mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
          data: z
            .string()
            .min(16)
            .max(LIMITS.imageBase64Chars)
            .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Image must be base64."),
        })
        .strict(),
      note: z.string().trim().max(500).optional(),
      ...base,
    })
    .strict(),
]);
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

/** Points each severity adds, as a probability for noisy-OR scoring. */
export const SEVERITY_WEIGHT: Record<Severity, number> = {
  info: 0,
  low: 0.1,
  medium: 0.2,
  high: 0.35,
  critical: 0.6,
};

export const SEVERITY_RANK: Record<Severity, number> = {
  info: 0,
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

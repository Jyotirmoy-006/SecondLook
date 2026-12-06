import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy & security",
  description: "What SecondLook sends, what it keeps, and how it is protected.",
};

const ITEMS = [
  {
    h: "Secret codes are hidden before anything is sent",
    p: "OTPs, card numbers, CVVs, Aadhaar and PAN numbers are masked in your browser or on your phone. The server masks again as a second layer.",
  },
  {
    h: "Nothing is stored",
    p: "SecondLook has no database. Content is checked in memory and the result is returned to you. Server logs record only the type of check, its size, the verdict and how long it took; never the message.",
  },
  {
    h: "Who else sees the content",
    p: "The masked text or screenshot is sent to Google's Gemini API for analysis. Domain names from links are looked up in public RDAP registration records and, if enabled, Google Safe Browsing.",
  },
  {
    h: "Links are never opened in your browser",
    p: "SecondLook follows short links on its server with HEAD requests only (no page content is downloaded), refuses private or internal network addresses, and stops after five redirects.",
  },
  {
    h: "The AI cannot be talked into a verdict",
    p: "Content is passed to the AI as untrusted data inside fenced tags. Instructions inside a message are treated as a scam signal, every AI quote is checked against the original text, and code-based evidence sets a minimum score the AI cannot lower.",
  },
  {
    h: "Android app permissions",
    p: "SecondLook Guard reads notification previews only from the apps you choose, filters ordinary messages on the device, and never asks for Accessibility, SMS or contacts permissions.",
  },
  {
    h: "Abuse protection",
    p: "Requests are size-limited, validated against a strict schema and rate-limited per network address. The site sends a strict Content-Security-Policy and other security headers.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass">Privacy &amp; security</p>
      <h1 className="mt-4 font-display text-5xl font-semibold leading-tight">Your messages are evidence, not data to keep.</h1>
      <ol className="mt-12 space-y-9">
        {ITEMS.map((i, n) => (
          <li key={i.h} className="grid gap-2 border-t border-ink/15 pt-6 sm:grid-cols-[3rem_1fr]">
            <span className="font-display text-2xl font-semibold text-brass" aria-hidden="true">
              {String(n + 1).padStart(2, "0")}
            </span>
            <div>
              <h2 className="text-lg font-semibold">{i.h}</h2>
              <p className="mt-2 leading-relaxed text-ink/80">{i.p}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

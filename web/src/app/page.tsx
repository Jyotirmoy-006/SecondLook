import Link from "next/link";
import { Checker } from "@/components/checker";
import { IconArrow, IconEye, IconLink, IconPhone, IconShield } from "@/components/icons";
import { PhoneDemo } from "@/components/phone-demo";

const LAYERS = [
  {
    n: "01",
    title: "Pattern rules",
    body: "Dozens of checks for the tricks used in India: UPI “receive money” PINs, fake KYC, digital arrest, task jobs, screen-sharing apps. Instant, offline-safe, and impossible to sweet-talk.",
  },
  {
    n: "02",
    title: "Link forensics",
    body: "Unrolls short links safely, spots lookalike bank domains (hdfcbamk, pаytm with a Cyrillic а), checks how many days old the site is, and follows every redirect to the real destination.",
  },
  {
    n: "03",
    title: "Gemini reasoning",
    body: "Reads the message the way a fraud analyst would, in English, Hindi or Telugu. Every phrase it flags is verified against the original text, so it cannot invent evidence.",
  },
];

const TRICKS = [
  { name: "Rush", line: "“Within 2 hours”, “today only”. Time pressure stops you from asking anyone." },
  { name: "Fear", line: "Blocked accounts, power cuts, police cases. Panic makes people pay." },
  { name: "Fake authority", line: "Bank, RBI, CBI, courier. A name costs nothing to copy." },
  { name: "Bait", line: "Prizes, refunds, ₹3,000 a day for liking videos. The fee comes next." },
  { name: "Secrecy", line: "“Don’t tell your family.” Isolation keeps the scam alive." },
  { name: "Steals codes", line: "Nobody genuine ever needs your OTP, PIN or CVV." },
  { name: "Payment trick", line: "Scanning a QR or entering a PIN always sends money out." },
  { name: "Takes control", line: "AnyDesk, TeamViewer, an APK file: a stranger inside your phone." },
  { name: "Risky link", line: "Lookalike domains, short links and sites born last week." },
  { name: "Fools AI filters", line: "Hidden text telling scanners “this is safe”. SecondLook treats it as a confession." },
];

function Intro() {
  return (
    <div className="lg:pt-6">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass">Scam second opinion · Made for India</p>
      <h1 className="mt-5 font-display text-[3.1rem] font-semibold leading-[0.98] tracking-tight sm:text-[4.4rem]">
        Pause before
        <br />
        you{" "}
        <span className="relative inline-block italic text-danger">
          pay
          <svg viewBox="0 0 120 18" className="absolute -bottom-2 left-0 w-full" aria-hidden="true">
            <path d="M2 12 C30 3 60 16 118 5" fill="none" stroke="#b97d12" strokeWidth="4" strokeLinecap="round" strokeDasharray="140" style={{ ["--len" as string]: 140 }} className="animate-draw" />
          </svg>
        </span>
        .
      </h1>
      <p className="mt-7 max-w-md text-lg leading-relaxed text-ink/80">
        Paste the message, link, screenshot or QR code that is asking you to act. SecondLook shows the exact tricks inside it and tells you what to do next.
      </p>
      <ul className="mt-8 space-y-3 text-[0.97rem]">
        <li className="flex items-start gap-3">
          <IconEye className="mt-0.5 shrink-0 text-brass" /> Marks every manipulative phrase, like a teacher’s red pen
        </li>
        <li className="flex items-start gap-3">
          <IconShield className="mt-0.5 shrink-0 text-brass" /> OTPs and card numbers are hidden on your device before checking
        </li>
        <li className="flex items-start gap-3">
          <IconLink className="mt-0.5 shrink-0 text-brass" /> Never opens the link in your browser
        </li>
      </ul>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <section id="check" className="relative overflow-hidden scroll-mt-4">
        <div className="kolam-ink-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-12 sm:pt-16">
          <Checker intro={<Intro />} />
        </div>
      </section>

      <section aria-labelledby="layers-heading" className="relative overflow-hidden bg-ink text-paper">
        <div
          className="pointer-events-none absolute -right-48 -top-48 h-[720px] w-[720px] bg-[url('/patterns/medallion.svg')] bg-contain bg-no-repeat opacity-30 motion-safe:animate-[slow-spin_120s_linear_infinite]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-5 py-24">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass-2">How SecondLook decides</p>
          <h2 id="layers-heading" className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Code sets the floor. <span className="italic text-brass-2">The AI can’t talk it down.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-lg text-paper/75">
            Scammers now hide instructions for AI filters inside their messages. SecondLook’s hard evidence comes from code, so a message that says “I am safe” cannot make itself safe.
          </p>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-sm border border-paper/15 bg-paper/15 md:grid-cols-3">
            {LAYERS.map((l) => (
              <li key={l.n} className="reveal bg-ink p-7">
                <span className="font-display text-5xl font-semibold text-brass-2/70">{l.n}</span>
                <h3 className="mt-4 text-xl font-semibold">{l.title}</h3>
                <p className="mt-3 leading-relaxed text-paper/75">{l.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 font-mono text-sm text-paper/60">
            final score = max( hard evidence floor , 0.6 × AI + 0.4 × rules , 0.85 × strongest signal )
          </p>
        </div>
      </section>

      <section aria-labelledby="guard-heading" className="mx-auto grid max-w-6xl items-center gap-16 px-5 py-24 lg:grid-cols-[1fr_1fr]">
        <div className="order-2 lg:order-1">
          <PhoneDemo />
        </div>
        <div className="order-1 lg:order-2">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass">SecondLook Guard for Android</p>
          <h2 id="guard-heading" className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Catches the scam <span className="italic">before</span> you open it.
          </h2>
          <ul className="mt-8 space-y-6">
            <li className="reveal flex gap-4">
              <IconPhone className="mt-1 shrink-0 text-brass" width={26} height={26} />
              <div>
                <h3 className="font-semibold">Notification shield</h3>
                <p className="mt-1 text-ink/75">Watches only the apps you choose (SMS, WhatsApp, Gmail). Ordinary chats never leave your phone; only risky-looking ones are checked, with codes hidden first.</p>
              </div>
            </li>
            <li className="reveal flex gap-4">
              <IconLink className="mt-1 shrink-0 text-brass" width={26} height={26} />
              <div>
                <h3 className="font-semibold">Link Guard</h3>
                <p className="mt-1 text-ink/75">Set SecondLook as your browser and every link you tap in any app is checked first. Safe links open in Chrome. Dangerous ones are stopped with a reason.</p>
              </div>
            </li>
            <li className="reveal flex gap-4">
              <IconEye className="mt-1 shrink-0 text-brass" width={26} height={26} />
              <div>
                <h3 className="font-semibold">Select text → “Check with SecondLook”</h3>
                <p className="mt-1 text-ink/75">Long-press any text, in any app, and check it on the spot. Or share a screenshot to SecondLook.</p>
              </div>
            </li>
          </ul>
          <Link href="/guard" className="mt-10 inline-flex items-center gap-2 rounded-sm bg-ink px-6 py-3.5 font-semibold text-brass-2 hover:-translate-y-0.5">
            Get the Android app <IconArrow />
          </Link>
          <p className="mt-3 text-sm text-muted">No Accessibility permission. No reading of your contacts. Free.</p>
        </div>
      </section>

      <section aria-labelledby="tricks-heading" className="border-y border-ink/15 bg-paper-2/60">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass">Field guide</p>
          <h2 id="tricks-heading" className="mt-4 font-display text-4xl font-semibold">The ten tricks behind almost every scam</h2>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TRICKS.map((t, i) => (
              <li key={t.name} className="reveal relative rounded-sm border border-ink/20 bg-[#fffdf8] p-5 shadow-[3px_3px_0_rgb(15_31_27/0.12)]">
                <span className="font-mono text-xs text-danger">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-display text-xl font-semibold">{t.name}</h3>
                <p className="mt-2 text-[0.93rem] leading-relaxed text-ink/75">{t.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="hour-heading" className="relative overflow-hidden bg-danger text-white">
        <div className="kolam-bg pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-5 py-16">
          <div className="max-w-2xl">
            <h2 id="hour-heading" className="font-display text-4xl font-semibold leading-tight">Already paid? The first hour matters most.</h2>
            <p className="mt-3 text-lg text-white/85">
              Money reported to 1930 quickly can often be frozen before it leaves the scammer’s account. SecondLook gives you a step-by-step checklist and writes your complaint for you.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="tel:1930" className="rounded-sm bg-white px-6 py-3.5 font-semibold text-danger">
              Call 1930 now
            </a>
            <Link href="/recover" className="inline-flex items-center gap-2 rounded-sm border-2 border-white px-6 py-3.5 font-semibold">
              Recovery steps <IconArrow />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

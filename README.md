<div align="center">

# SecondLook

### Pause before you pay.

**An AI scam shield that detects, explains and helps prevent digital scams, built for India.**

[![Live demo](https://img.shields.io/badge/Live_demo-secondlook--six.vercel.app-121a2e?style=for-the-badge)](https://secondlook-six.vercel.app)
[![Android APK](https://img.shields.io/badge/Android-Download_APK-e3ad45?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Jyotirmoy-006/SecondLook/releases/latest/download/secondlook-guard.apk)
[![CI](https://github.com/Jyotirmoy-006/SecondLook/actions/workflows/ci.yml/badge.svg)](https://github.com/Jyotirmoy-006/SecondLook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Next.js 16 · TypeScript · Gemini API · Kotlin · Jetpack Compose · Vercel

![SecondLook home](docs/screens/home.png)

</div>

---

> **Try it in 60 seconds:** open [secondlook-six.vercel.app](https://secondlook-six.vercel.app), tap the **Bank KYC alert** or **AI-fooling email** example, and press **Check it**. Then open **I already paid** to see the recovery checklist and complaint draft.

## Contents

1. [The problem](#the-problem)
2. [The solution](#the-solution)
3. [How it works](#how-it-works)
4. [Key features](#key-features)
5. [Why this is different](#why-this-is-different)
6. [Real-world applications](#real-world-applications)
7. [Architecture](#architecture)
8. [Security](#security)
9. [Quality and testing](#quality-and-testing)
10. [Tech stack](#tech-stack)
11. [Getting started](#getting-started)
12. [Deployment](#deployment)
13. [Known limitations](#known-limitations)
14. [Roadmap](#roadmap)
15. [Project structure](#project-structure)
16. [License](#license)

---

## The problem

Scam messages in India are written to look real. They use a bank's name, a deadline and a link: *"Your SBI account will be blocked today. Update KYC now."* Fake KYC updates, UPI "receive money" PIN tricks, electricity disconnection threats, courier and customs scams, "digital arrest" calls, task-job offers and fake investment groups all follow the same playbook. They create pressure, borrow authority, and ask for a payment, an OTP or a tap.

Existing tools mostly give a yes/no answer or a spam label. They rarely explain **why** a message is dangerous, so people don't learn to spot the next one. And they stop at "this is a scam", even though the first hour after a payment is when money can still be recovered.

## The solution

**SecondLook** gives you a second opinion on any message, link, screenshot or QR code before you click, scan or pay.

- **Detect:** a hybrid engine of pattern rules, link forensics and Google Gemini scores the risk from 0 to 100.
- **Explain:** every manipulative phrase is marked inline, like a teacher's red pen, with a margin note naming the tactic and why it works.
- **Prevent:** on Android, SecondLook warns you when a scam notification arrives and checks every link you tap before it opens.
- **Recover:** if you've already paid, it walks you through the first hour and drafts the cyber-crime complaint for you.

It has two parts that share one secure backend:

| | Web app | SecondLook Guard (Android) |
|---|---|---|
| **For** | Anyone, on any device | Android users who want automatic protection |
| **Input** | Paste text or a link, upload a screenshot, scan a QR code | Notifications from apps you choose, tapped links, shared text or screenshots |
| **Output** | Annotated verdict, evidence and next steps in English, Hindi or Telugu, with read-aloud | Instant warning notification; Link Guard stops risky links with the reason |

## How it works

1. **Mask.** OTPs, card numbers, CVVs, Aadhaar and PAN numbers are hidden on the device, and again on the server, before any analysis.
2. **Check with code.** 18 pattern rules tuned to Indian scams, plus sender, UPI and link checks: lookalike domains (including Unicode homographs), brand names on foreign domains, risky TLDs, domain age through RDAP, and redirect unrolling with SSRF protection.
3. **Check with AI.** Gemini reads the content as fenced, untrusted data and returns schema-validated JSON: a score, the tactics with exact quotes, a plain-language summary and actions. Every quote is checked against the original text.
4. **Fuse.** The code evidence sets a hard floor. The AI can raise the score but can never lower it below that floor.
5. **Explain and act.** The verdict, numbered highlights, margin notes, evidence and safe next steps are shown in the chosen language.

<table>
  <tr>
    <td width="50%"><img src="docs/screens/result.png" alt="Annotated verdict with margin notes" /></td>
    <td width="50%"><img src="docs/screens/recover.png" alt="Recovery checklist and complaint draft" /></td>
  </tr>
  <tr>
    <td align="center"><b>Annotated verdict:</b> every trick marked and explained</td>
    <td align="center"><b>Recovery mode:</b> first-hour checklist and complaint draft</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/guard.png" alt="Android Guard page" /></td>
    <td width="50%"><img src="docs/screens/mobile.png" alt="Mobile view" /></td>
  </tr>
  <tr>
    <td align="center"><b>Android Guard:</b> notification shield and Link Guard</td>
    <td align="center"><b>Mobile-first:</b> works on any phone browser</td>
  </tr>
</table>

## Key features

### Web app (`web/`)

- **Four input types:** text, links, screenshots and QR codes. QR codes are decoded in the browser, and UPI QR codes show who really gets paid.
- **Proofreader-style annotation:** numbered highlights with margin notes naming each tactic (Rush, Fear, Fake authority, Steals codes, Risky link, Bait, Fools AI filters).
- **Link forensics:**
  - lookalike and homograph domains (`hdfcbamk`, `pаytm` with a Cyrillic а)
  - brand names inside unrelated domains, risky TLDs, raw IP addresses and `@` tricks
  - domain age through public RDAP
  - short links followed with HEAD requests only, re-checking every hop
- **AI analysis with guard rails:** structured JSON output, untrusted-content fencing, a fallback model chain, and a rules-only mode if the AI is unavailable.
- **Three languages:** English, Hindi (हिन्दी) and Telugu (తెలుగు), with browser read-aloud for people who find reading hard.
- **Recovery wizard:** a time-ordered checklist covering the 1930 helpline, the UPI app, cybercrime.gov.in and the RBI's three-day reporting window. It drafts the complaint, and everything stays on the device.
- **Accessible by design:** keyboard navigation, `aria-live` results, never colour alone, reduced-motion support, and automated axe checks in CI.

### SecondLook Guard for Android (`android/`)

- **Notification shield:** a `NotificationListenerService` that reads only the apps you pick.
  - An on-device pre-filter drops ordinary chats, so they never leave the phone.
  - Duplicates are ignored and a local rate budget caps outgoing checks.
- **Link Guard:** set SecondLook as the default browser.
  - Links are parsed the way browsers parse them, so tricks like `evil.com\@google.com` are caught.
  - Trusted domains open instantly. Redirect pages on trusted sites are still checked.
  - Risky links are stopped with the reason. If the check fails, the user decides, and nothing is blocked silently.
- **Check from anywhere:** "Check with SecondLook" in every app's text-selection menu, plus share-to for text and screenshots.
- **Unknown-sender signal:** a bank-style message from an unsaved personal number raises the risk. Saved contact names never leave the phone.
- **Minimal permissions:** only `INTERNET` and `POST_NOTIFICATIONS`, plus notification access granted in system settings. No Accessibility, SMS or contacts access.

## Why this is different

| Common approach | SecondLook |
|---|---|
| Ask an LLM "is this a scam?" | **Code sets a minimum score the AI cannot lower.** Lookalike domains, UPI PIN tricks and OTP requests are decided by deterministic code. |
| Prompt injection is a weakness | **Prompt injection becomes evidence.** Text telling an AI or filter "this is safe" is itself flagged as a scam signal, with a hard floor of 70. |
| AI explanations can be invented | **Every AI quote is verified** against the original text. Invented quotes are dropped and counted. |
| A score and a paragraph | **Annotated like a proofreader,** so people learn the tactics and spot the next scam themselves. |
| You must remember to check | **Android Guard checks notifications and tapped links automatically.** |
| Ends at "this is a scam" | **"I already paid" mode** covers the first hour, when money can still be recovered. |

## Real-world applications

- **Individuals and families:** a free second opinion for anyone, especially elderly and first-time smartphone users, who are the most targeted.
- **Banks and fintechs:** the same `/api/analyze` endpoint can power in-app "check this message" buttons and support teams triaging fraud reports.
- **Telecom operators:** scoring suspicious SMS templates and links at scale, with explanations that can be shown to customers.
- **Family protection plan:** alerting a trusted family member when an elderly parent receives a high-risk scam.
- **Awareness and training:** the tactic labels and annotated examples work as teaching material for schools, NGOs, police awareness drives and corporate security training.
- **Cyber-crime reporting:** pre-filled complaint drafts lower the effort of reporting, so more incidents reach 1930 and cybercrime.gov.in.

## Architecture

```mermaid
flowchart LR
  subgraph Phone[Android · SecondLook Guard]
    N[Notifications from chosen apps] --> P[On-device pre-filter + masking]
    LG[Link Guard: tapped links] --> SD[Browser-grade URL parsing + trusted list + cache]
    ST[Share / Select text] --> P
  end
  subgraph Web[Next.js on Vercel]
    UI[Web checker] -->|masked| API
    API[/POST /api/analyze<br/>Zod · size limits · rate limit · deadlines/]
    API --> R[Rule engine]
    API --> L[Link forensics<br/>SSRF-safe HEAD · RDAP]
    API --> G[Gemini<br/>structured JSON · fenced input · fallback chain]
    R & L & G --> S[Score fusion<br/>hard floors]
  end
  P --> API
  SD --> API
  S --> V[Verdict · highlights · actions · recovery]
```

**Score fusion** (`web/src/lib/analysis/score.ts`):

```
final = max( hard-evidence floor , 0.6 × AI + 0.4 × rules , 0.85 × strongest signal )
```

- Rule evidence is combined with noisy-OR, so many weak signals add up while the total stays at or below 100.
- The AI can raise a score freely. It can lower soft rule evidence by at most 15%, and never below a hard floor.
- Bands: **Safe** below 35, **Suspicious** from 35, **Very likely a scam** from 70.

## Security

| Threat | Mitigation |
|---|---|
| Prompt injection inside scam content | Content is fenced in `<untrusted_content>` tags; tag variants (spaces, case, attributes) are stripped; app names outside the fence are sanitised; injection phrases are a scam signal with a hard floor of 70. |
| AI hallucinated evidence | Every quote is located in the original text, and unverifiable quotes are dropped. If code evidence overrules the AI, the AI's wording is not shown. |
| SSRF through link checks | HEAD only; ports 80 and 443 only; private, loopback, link-local, metadata and IPv6 transition ranges blocked; the check runs inside the socket's DNS lookup, which defeats DNS rebinding; every redirect is re-checked; hard per-hop and whole-chain time limits. |
| Abuse and quota draining | Strict Zod schemas, a streaming body-size cap, magic-byte image validation, per-IP limits per minute and per day (IPv6 keyed by /64), and an overall AI deadline. On Android: pre-filter, de-duplication and a local budget. |
| XSS | Per-request **nonce-based Content-Security-Policy** with `strict-dynamic`, so injected scripts cannot run. Highlights render as React text nodes, never HTML. Full security headers including HSTS and `frame-ancestors 'none'`. |
| Data exposure | Masking on the device and on the server; no database; logs hold only kind, size, verdict and timing; error messages never echo input. |
| Secrets | `GEMINI_API_KEY` exists only on the server (a `server-only` module with Zod-validated config). The APK contains no secrets. |
| Android attack surface | Browser-grade URL parsing in Link Guard; only `content://` images from other apps accepted; cleartext traffic disabled; backups excluded; immutable `PendingIntent`s; no Accessibility, SMS or contacts permissions. |
| Supply chain | GitHub Actions pinned to commit SHAs; release publishing in a separate job with the only write permission; `npm audit` in CI (0 known vulnerabilities); APKs signed with a fixed release key. |

Details: [SECURITY.md](SECURITY.md) · [Privacy page](https://secondlook-six.vercel.app/privacy)

## Quality and testing

| Suite | Count | What it covers |
|---|---|---|
| Web unit tests (Vitest) | 134 | Masking, rules (true and false positives), URL and lookalike analysis, SSRF guard, UPI parsing, score fusion, prompt-injection handling, invented quotes, AI failure, API handler (415/400/413/429, no input echo), rate-limit keys |
| Web end-to-end (Playwright + axe) | 20 | Scam, safe and lookalike-link flows on desktop and mobile; recovery wizard; CSP nonce and security headers; no serious WCAG A/AA issues on any page |
| Android unit tests (JUnit + MockWebServer) | 30 | Masker, pre-filter, unknown senders, trusted domains, Link Guard bypass cases, API client (parsing, 429, errors, HTTPS only) |

**Accuracy benchmark.** 30 labelled messages in the style of real Indian SMS and WhatsApp texts (16 scams, 14 genuine; `web/src/lib/analysis/benchmark-data.ts`) are checked two ways:

| Mode | Scams flagged | Genuine messages flagged | How to run |
|---|---|---|---|
| Rules only (AI and network off, the worst case) | 16/16 | 0/14 | `npm test`, runs in CI on every push |
| Live deployment with Gemini on | 16/16 (all "Very likely a scam") | 0/14 | `npx tsx scripts/eval-live.ts` |

The live run first flagged a genuine SBI debit alert as a scam, because the AI distrusted its "Not you? Call 1800…" line. SecondLook now recognises the standard bank-alert format (masked account, toll-free 1800/1860 helpline, no link, no request) and stops the AI alone from calling it dangerous, while the same alert with a mobile number is still flagged. Because the bank-alert fix and the task-job rule were added after seeing failures on these 30 messages, these are **development-set** scores, not an unbiased measure.

**Held-out set (unbiased).** 50 further messages (25 scams, 25 genuine, including hard cases such as real bank alerts, delivery links and casual money requests between friends) were written independently, without access to the rules, in `web/src/lib/analysis/heldout-data.ts`. They were run **once** and the rules are not tuned on them:

| Mode | Scams caught | Genuine marked "Very likely a scam" | Genuine marked "Suspicious" |
|---|---|---|---|
| Live, Gemini on | **25/25 (100%)** | 3/25 (12%) | 1/25 |
| Rules only | 20/25 (80%) | 1/25 (4%) | 2/25 |

Missed or mis-flagged cases, reported as found: with the AI on, a real UPI debit alert, a real credit-card transaction alert and an Amazon delivery update were over-flagged, and a casual "send me 500 for pizza" was marked suspicious. Rules alone missed the "money sent by mistake, please return" trick, a sextortion threat, a crypto "mentor" pitch, a fake-iPhone sale and a polite task-job offer. In short, SecondLook leans towards caution: it caught every scam, at the cost of some false alarms on genuine bank and delivery messages, which is the next thing to improve. Reproduce with `npx tsx scripts/eval-heldout.ts` (set `NODE_OPTIONS=--conditions=react-server`).

**CI** (`.github/workflows/ci.yml`) runs on every push: dependency audit, lint, typecheck, unit tests, production build, end-to-end tests, Android lint, Android unit tests and the Android build.

## Tech stack

| Layer | Technology |
|---|---|
| Web framework | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Styling | Tailwind CSS v4, custom kolam-pattern design system |
| Validation | Zod 4 |
| AI | Google Gemini API (`@google/genai`) with a fallback model chain |
| Link analysis | `tldts`, Node `net.BlockList`, public RDAP |
| QR decoding | `jsQR` (in the browser) |
| Android | Kotlin, Jetpack Compose, OkHttp, kotlinx.serialization |
| Testing | Vitest, Playwright, axe-core, JUnit, MockWebServer |
| Hosting and CI | Vercel, GitHub Actions |

## Getting started

**Prerequisites:** Node 22+. For Android: JDK 17 and the Android SDK (command-line tools are enough; Android Studio is optional).

```bash
# Web
cd web
cp .env.example .env.local      # add GEMINI_API_KEY from https://aistudio.google.com/apikey (free)
npm install
npm run dev                     # http://localhost:3000

# Tests
npm test                        # unit tests and accuracy benchmark
npm run build && npm run e2e    # end-to-end and accessibility tests

# Android (uses the deployed API; override with -PsecondlookApiUrl=https://…)
cd ../android
./gradlew testDebugUnitTest assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

Without a Gemini key, SecondLook still works using its rule and link checks, and says so in the result.

### Installing the Android app

1. Download the [APK](https://github.com/Jyotirmoy-006/SecondLook/releases/latest/download/secondlook-guard.apk) on your phone and install it.
2. On Android 13 and later, open **Settings → Apps → SecondLook → ⋮ → Allow restricted settings**.
3. Open SecondLook, turn on notification access, and pick the apps to watch.
4. Tap **Send a test scam warning** to confirm it works.
5. Optional: set SecondLook as the default browser to turn on Link Guard.

## Deployment

1. Import the repo on [Vercel](https://vercel.com) with **Root Directory = `web`**.
2. Set the environment variables: `GEMINI_API_KEY`, and optionally `SAFE_BROWSING_API_KEY` and `NEXT_PUBLIC_REPO_URL`.
3. Deploy.
4. Android releases: add the `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD` secrets, then push a tag like `v1.2.0`. GitHub Actions builds, signs and publishes the APK.

**Scaling path:** Vercel → Cloud Run (the server is stateless); in-memory rate limiter → Upstash or Redis behind the same interface; Google Safe Browsing → Web Risk for commercial use; Play Integrity for the APK.

## Known limitations

- Google Safe Browsing lookups are supported but switched off on the public demo, because they need a separate API key.
- The rate limiter is kept in memory per server instance, so it is not a global limit.
- Notification previews can be shortened by Android or the sending app; pasting the full text on the website gives the complete check.
- iOS does not allow any app to read notifications, so automatic protection is Android only.
- Sideloaded apps on Android 13+ need "Allow restricted settings" before notification access can be enabled.
- RDAP domain age is unavailable for some TLDs; SecondLook shows "Unknown" instead of guessing.
- On the held-out set, about 1 in 8 genuine bank or delivery messages was over-flagged with the AI on. A field evaluation on real reported messages is the next step.
- The public demo runs on the Gemini free tier. Under heavy simultaneous use, results can fall back to rules only; the result says so when that happens.

## Roadmap

- Community scam reports: a shared database of reported numbers and links.
- Scam call warnings with `CallScreeningService`, built on that database.
- On-device Gemini Nano for offline checks on supported phones.
- A family plan that alerts a trusted relative about high-risk messages.
- More languages: Tamil, Kannada, Bengali and Marathi.

## Project structure

```
web/                    Next.js app and API
  src/lib/analysis/     engine: rules, links, net (SSRF guard), ai, score, mask, upi, benchmark
  src/lib/server/       request handler, config, rate limiter, image validation
  src/components/       checker, result view, annotated text, recovery wizard
  src/proxy.ts          per-request nonce CSP
  e2e/                  Playwright and axe tests
android/                SecondLook Guard (Kotlin, Compose, OkHttp)
docs/screens/           screenshots
.github/workflows/      CI and signed APK releases
```

## License

MIT. See [LICENSE](LICENSE).

SecondLook gives guidance, not legal or financial advice. If you have lost money to a scam, call **1930** (National Cyber Crime Helpline) or report it at [cybercrime.gov.in](https://cybercrime.gov.in).

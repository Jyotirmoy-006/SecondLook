# SecondLook: pause before you pay

**SecondLook** gives you a second opinion on a scam message, link, screenshot or QR code before you click, scan or pay. It marks every manipulative phrase, explains the trick behind it, tells you what to do next, and walks victims through the first hour after a fraud.

It comes in two parts that share one backend:

- **Web app.** Paste or upload anything suspicious and get an annotated verdict in English, Hindi or Telugu, with read-aloud.
- **SecondLook Guard for Android.** It warns you when a scam notification arrives in SMS, WhatsApp or Gmail, and checks every link you tap before it opens.

> **Live demo:** https://secondlook-six.vercel.app · **Android APK:** [secondlook-guard.apk](https://github.com/Jyotirmoy-006/s.promptwar/releases/latest/download/secondlook-guard.apk) ([all releases](../../releases/latest)) · **Demo video:** `<YouTube link>` (1:52, rendered from `video/` with Remotion; narration by the open-source Kokoro voice model)

![SecondLook home](docs/screens/home.png)

---

## Why this is different

| Common approach | SecondLook |
|---|---|
| Ask an LLM "is this a scam?" | **Code checks set a minimum score the AI cannot lower.** Lookalike domains, UPI "receive money" PIN tricks and Safe Browsing hits are decided by deterministic code. |
| Prompt injection is a weakness | **Prompt injection becomes evidence.** Text that tells an AI or filter "this is safe" is flagged as a scam signal. |
| AI explanations can be invented | **Every quote the AI highlights is checked against the original text.** Quotes that don't appear are dropped and counted. |
| A score and a paragraph | **Annotated like a proofreader.** Each risky phrase is marked and numbered, with a margin note naming the tactic (Rush, Fear, Fake authority…). |
| You have to remember to check | **Android Guard checks notifications and tapped links automatically**, without the Accessibility permission that banking malware abuses. |
| Ends at "this is a scam" | **"I already paid" mode** gives a time-ordered checklist (1930, UPI app, cybercrime.gov.in, RBI 3-day rule) and writes the complaint for you. |

## Features

**Web** (`web/`)
- Checks text, links, screenshots and QR codes. QR codes are decoded in the browser; UPI QR codes show who really gets paid.
- Before anything is sent, OTP, card, CVV, Aadhaar and PAN numbers are masked in the browser, and masked again on the server.
- Link checks:
  - spots lookalike domains, including Unicode homographs (`pаytm` written with a Cyrillic а)
  - flags brand names inside foreign domains, risky TLDs, raw IP addresses and `@` tricks
  - follows short links using HEAD requests only, with SSRF protection
  - looks up domain age through RDAP
  - optionally checks Google Safe Browsing
- Gemini analysis returns JSON that must match a schema. The content is fenced off as untrusted data. If the main model fails, a fallback model is tried, and if the AI is unavailable the app falls back to rules only.
- Explanations in English, Hindi or Telugu (हिन्दी / తెలుగు), with the browser's built-in read-aloud.
- Recovery wizard and a complaint draft. Everything in the wizard stays on the device.
- Accessibility: keyboard navigation, `aria-live` results, colour never used alone, reduced-motion support, and axe tests in CI.

**Android** (`android/`, Kotlin + Jetpack Compose)
- **Notification shield:** a `NotificationListenerService` that reads notifications only from the apps you pick.
  - An on-device pre-filter drops ordinary chats, so they never leave the phone.
  - Duplicates are ignored, and a local rate budget limits how many checks are sent.
- **Link Guard:** set SecondLook as the default browser.
  - Trusted domains open instantly.
  - Other links are checked first; safe ones open in Chrome Custom Tabs, risky ones are stopped with the reason.
  - If the check fails, the user decides. SecondLook never blocks a link silently.
- **"Check with SecondLook"** appears in the text-selection menu of every app. You can also share text or a screenshot to SecondLook.
- Spots unknown senders: a phone number as the notification title means the sender isn't a saved contact. A bank-style message from a personal number raises the risk.
- Requests only `INTERNET` and `POST_NOTIFICATIONS`, plus notification access, which the user grants in system settings.
- Network traffic is HTTPS only. History is stored only on the phone and excluded from backups.

## Architecture

```mermaid
flowchart LR
  subgraph Phone[Android · SecondLook Guard]
    N[Notifications from chosen apps] --> P[On-device pre-filter + masking]
    LG[Link Guard: tapped links] --> SD[Trusted list + cache]
    ST[Share / Select text] --> P
  end
  subgraph Web[Next.js on Vercel]
    UI[Web checker] -->|masked| API
    API[/POST /api/analyze<br/>Zod · size limit · rate limit/]
    API --> R[Rule engine]
    API --> L[Link forensics<br/>SSRF-safe HEAD · RDAP · Safe Browsing]
    API --> G[Gemini<br/>structured JSON · fenced input]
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

- Rule evidence is combined with noisy-OR, so many weak signals add up but the total stays at or below 100.
- The AI can raise a score freely. It can lower soft rule evidence by at most 15%, and it can never go below a hard floor.

## Security

| Threat | Mitigation |
|---|---|
| Prompt injection inside scam content | Content sits inside `<untrusted_content>` tags (and the tags themselves are stripped from the content); the system prompt states that rules override content; injection phrases are flagged as a scam signal with a hard floor of 70. |
| AI hallucinated evidence | Every quote is located in the original text; unverifiable quotes are dropped. If code evidence overrules the AI, the AI's wording is not shown. |
| SSRF through link unshortening | HEAD only; only ports 80 and 443; private, loopback, link-local and metadata IP ranges blocked (`net.BlockList`); the check runs **inside the socket's DNS lookup**, which defeats DNS rebinding; every redirect is re-checked; at most 5 hops with a 3-second timeout. |
| Abuse / quota draining | Strict Zod schemas (`.strict()`), ~4.4 MB body cap, magic-byte image validation, per-IP rate limits per minute and per day, no CORS. The Android app adds a pre-filter, de-duplication and a local per-minute budget. |
| Data exposure | Masking on the device and again on the server; no database; logs contain only kind, size, verdict and timing; generic error messages that never echo input. |
| XSS | Highlights are rendered from character offsets as React text nodes, never as HTML; strict CSP (`frame-ancestors 'none'`, `object-src 'none'`, `connect-src 'self'`); full set of security headers. |
| Secrets | `GEMINI_API_KEY` exists only on the server (`server-only` module, env config validated by Zod). The APK contains no secrets. |
| Android malware patterns | No Accessibility, SMS or contacts permissions; cleartext traffic disabled; private SharedPreferences excluded from backups; `PendingIntent.FLAG_IMMUTABLE`. |

Details: [SECURITY.md](SECURITY.md) · [Privacy page](web/src/app/privacy/page.tsx)

## Tests

| Suite | What it covers | Command |
|---|---|---|
| Web unit tests (Vitest), about 120 tests | Masking, rule engine (true and false positives), URL and lookalike analysis, SSRF guard, UPI parsing, score fusion, engine (injection, invented quotes, AI failure, screenshots), API handler (415/400/413/429, no input echo), highlight segmentation, recovery checklist | `cd web && npm test` |
| Web end-to-end tests (Playwright + axe), desktop and mobile | Scam, safe-message and lookalike-link flows; empty-input error; recovery wizard; security headers; no serious WCAG A/AA issues on any page | `cd web && npm run build && npm run e2e` |
| Android unit tests (JUnit + MockWebServer) | Masker, pre-filter, unknown-sender detection, trusted domains, TTL cache, rate budget, API client (parsing, 429, errors, garbage responses, HTTPS-only) | `cd android && ./gradlew testDebugUnitTest` |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit and end-to-end tests, the web build, Android lint and the Android build on every push.

## Run it locally

Prerequisites: Node 22+, and for the Android app, Android Studio (or the command-line SDK) with JDK 17.

```bash
# Web
cd web
cp .env.example .env.local      # add GEMINI_API_KEY from https://aistudio.google.com/apikey (free)
npm install
npm run dev                     # http://localhost:3000

# Android (uses the deployed API; override with -PsecondlookApiUrl=https://…)
cd android
./gradlew assembleDebug         # app/build/outputs/apk/debug/app-debug.apk
```

Without a Gemini key, SecondLook still works using its rule and link checks, and it says so in the result.

## Deploy (free)

1. Push this repo to GitHub (public).
2. On [vercel.com](https://vercel.com), import the repo and set **Root Directory = `web`**.
3. Add the environment variables `GEMINI_API_KEY` (and optionally `SAFE_BROWSING_API_KEY`, and `NEXT_PUBLIC_REPO_URL` = your repo URL).
4. Deploy.
5. In GitHub → Settings → Variables, set `SECONDLOOK_API_URL` to your Vercel URL. Then run **Actions → Release Android APK** to publish the APK.

## Video

`video/` is a [Remotion](https://remotion.dev) project that generates the 70-second ad entirely from code:

- animated scenes in the app's design language
- real screenshots of the app
- burned-in captions
- a voiceover (Gemini TTS if a key is set, otherwise the offline Windows voice)
- original procedurally synthesised music, so there are no licensing issues

```bash
cd video && npm install
npm run voice && npm run music
npm run render                  # out/secondlook-ad.mp4
```

## Business model

- **Free for individuals.** The web checker and Android Guard.
- **Family plan.** A family member is alerted when an elderly parent receives a high-risk scam (Firebase Cloud Messaging).
- **B2B API.** Banks, fintechs and telecoms send suspicious messages and links to the same `/api/analyze` endpoint, for customer support and in-app warnings.
- **Training.** A "Scam Dojo" where employees practise against simulated scammers, built on the same tactic labels.

Scaling path:

- Vercel → Cloud Run (the app is a stateless Next.js server).
- In-memory rate limiter → Upstash or Redis (behind the same interface).
- Safe Browsing → Google Web Risk for commercial use.
- Play Integrity for the APK.

## Roadmap

- Community scam reports (Firestore), building a shared database of reported numbers and links.
- Scam call warnings with `CallScreeningService`, once a reported-number database exists.
- On-device Gemini Nano for offline checks on supported phones.
- Full email bodies via the Gmail API (opt-in OAuth).
- More languages (Tamil, Kannada, Bengali, Marathi).

## Known limitations

- Notification previews can be shortened by Android or the app, so very long emails may be cut off. Pasting the text on the website gives the full check.
- iOS does not allow any app to read notifications.
- Sideloaded apps on Android 13+ need **Settings → Apps → SecondLook → ⋮ → Allow restricted settings** before notification access can be enabled. The app explains how.
- RDAP domain age is unavailable for some TLDs; SecondLook shows "Unknown" instead of guessing.
- Vercel's Hobby plan is for non-commercial use. A commercial launch needs a paid plan or Cloud Run.

## Project structure

```
web/        Next.js app + API (TypeScript, Tailwind v4, Zod, Gemini SDK)
  src/lib/analysis/   engine: rules, links, net (SSRF guard), ai, score, mask, upi
  src/lib/server/     handler, config, rate limiter, image validation
  src/components/     checker, result view, annotated text, recovery wizard
  e2e/                Playwright + axe tests
android/    SecondLook Guard (Kotlin, Compose, OkHttp, kotlinx.serialization)
video/      Remotion ad (scenes, voiceover + music generators)
docs/       screenshots, rendered video
```

## Licence

MIT. See [LICENSE](LICENSE). SecondLook gives guidance, not legal or financial advice.

# Security

## Reporting a vulnerability

Please open a private security advisory on GitHub (Security → Advisories → Report a vulnerability) instead of a public issue. We aim to respond within 72 hours.

## Design summary

**Trust boundaries**

1. The browser or phone sends content to `POST /api/analyze`. All content is untrusted.
2. The server calls Gemini, RDAP and Safe Browsing. Their responses are also treated as untrusted and validated.
3. The server returns a JSON result, which the UI renders as text only.

**Controls**

| Area | Control | Code |
|---|---|---|
| Input validation | Zod discriminated union with `.strict()`, length caps, base64 regex, magic-byte image check, 4.4 MB body cap, `application/json` only | `web/src/lib/analysis/schema.ts`, `web/src/lib/server/handler.ts`, `web/src/lib/server/image.ts` |
| Rate limiting | Per-IP fixed windows (per minute and per day), bounded key store | `web/src/lib/server/rate-limit.ts` |
| SSRF | HEAD-only requests; ports 80/443; `BlockList` of private/reserved IPv4 and IPv6 ranges, including IPv4-mapped IPv6; validation runs inside the socket's DNS lookup (no rebinding window); redirect hops re-validated; 5-hop / 3-second limits | `web/src/lib/analysis/net.ts` |
| Prompt injection | Untrusted content fenced inside tags, with the tags stripped from the content; the system instruction states its rules override content; injection phrases are scam evidence with a hard floor; structured output validated by Zod; AI quotes verified against the source; code-based floors cannot be lowered by the AI | `web/src/lib/analysis/ai.ts`, `engine.ts`, `rules.ts`, `score.ts` |
| Output safety | React text nodes only (no `dangerouslySetInnerHTML`); strict CSP; HSTS; `nosniff`; `X-Frame-Options: DENY`; `Permissions-Policy`; `poweredByHeader: false` | `web/next.config.ts` |
| Secrets | Server-only config module; keys never sent to the client or stored in the APK; `.env*` ignored by git | `web/src/lib/server/config.ts`, `.gitignore` |
| Privacy | OTP/card/Aadhaar/PAN masking on the device and on the server; no database; logs contain metadata only | `web/src/lib/analysis/mask.ts`, `android/.../core/Masker.kt` |
| Android | Minimal permissions (no Accessibility, SMS or contacts); cleartext traffic disabled; system CAs only; `allowBackup=false` and data-extraction exclusions; immutable PendingIntents; HTTPS-only API client; trusted-domain matching resistant to suffix and punycode tricks | `android/app/src/main/AndroidManifest.xml`, `res/xml/*`, `net/SecondLookApi.kt`, `core/SafeDomains.kt` |

## Known residual risks

- **Rate limits are per serverless instance.** Use the Upstash adapter pattern for strict global limits.
- **The APK is not attested.** A determined attacker can call the public API directly, so the API is protected by the same limits as the web app. Play Integrity is on the roadmap.
- **Gemini sees masked content.** Users are told this on the privacy page.

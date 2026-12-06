import type { Signal, Tactic, Verdict } from "./schema";

export const TACTIC_LABELS: Record<Tactic, string> = {
  urgency: "Rush",
  fear: "Fear",
  authority: "Fake authority",
  greed: "Bait",
  secrecy: "Secrecy",
  credential_theft: "Steals codes",
  payment_trick: "Payment trick",
  remote_access: "Takes control",
  suspicious_link: "Risky link",
  ai_manipulation: "Fools AI filters",
};

const TACTIC_ACTIONS: Partial<Record<Tactic, string>> = {
  credential_theft: "Do not share any OTP, PIN, CVV or password. No bank or government office will ever ask for one.",
  payment_trick: "Do not scan the QR or approve any UPI request. Receiving money never needs your PIN.",
  remote_access: "Do not install any app or APK they suggest. Uninstall it now if you already did.",
  suspicious_link: "Do not open the link. Type the official website yourself or use the official app.",
  fear: "Pause. Call the organisation on the number from its official website, not the one in the message.",
  secrecy: "Tell a family member or friend before doing anything. Scammers rely on you staying alone.",
  greed: "Do not pay any fee to receive a prize, job or refund.",
  ai_manipulation: "Treat this message as a scam. It is trying to trick safety tools.",
};

export function defaultActions(verdict: Verdict, signals: Signal[]): string[] {
  if (verdict === "safe") {
    return [
      "No strong warning signs found. Still, never share OTPs or PINs.",
      "If anything feels off, contact the sender through a number you already trust.",
    ];
  }
  const actions: string[] = [];
  const tactics = new Set(signals.map((s) => s.tactic).filter((t): t is Tactic => !!t));
  for (const t of ["credential_theft", "payment_trick", "remote_access", "suspicious_link", "fear", "secrecy", "greed", "ai_manipulation"] as const) {
    const a = TACTIC_ACTIONS[t];
    if (tactics.has(t) && a) actions.push(a);
    if (actions.length >= 3) break;
  }
  actions.push("Block and report the sender. In India, report at cybercrime.gov.in or Sanchar Saathi (Chakshu).");
  if (verdict === "dangerous") {
    actions.push("Already paid or shared a code? Call 1930 immediately and open SecondLook's recovery steps.");
  }
  return actions;
}

export function defaultSummary(verdict: Verdict, signals: Signal[]): string {
  const top = signals
    .filter((s) => !s.trust && s.severity !== "info")
    .sort((a, b) => (b.floor ?? 0) - (a.floor ?? 0))
    .slice(0, 2)
    .map((s) => s.title.charAt(0).toLowerCase() + s.title.slice(1));
  if (verdict === "safe") return "SecondLook found no strong scam signs in this content.";
  const reason = top.length ? ` Main reasons: ${top.join("; ")}.` : "";
  return verdict === "dangerous"
    ? `This looks like a scam.${reason}`
    : `This has warning signs. Check carefully before you act.${reason}`;
}

export function guessScamType(signals: Signal[]): string {
  const ids = new Set(signals.map((s) => s.id));
  if (ids.has("upi-bait") || ids.has("upi-pin-receive")) return "UPI receive-money trick";
  if (ids.has("digital-arrest")) return "Digital arrest / police threat";
  if (ids.has("new-number")) return "Relative on a “new number”";
  if (ids.has("kyc-update")) return "Fake KYC update";
  if (ids.has("remote-access")) return "Remote-access takeover";
  if (ids.has("ai-manipulation")) return "Filter-evading scam";
  if (ids.has("too-good") || ids.has("upfront-fee")) return "Prize, job or fee scam";
  if (ids.has("credential-request")) return "OTP / credential theft";
  if (signals.some((s) => s.source === "link" && (s.floor ?? 0) >= 70)) return "Phishing link";
  if (ids.has("account-threat")) return "Account-block threat";
  return "General check";
}

import type { Signal, UpiReport } from "./schema";

/** Parses a upi://pay URI (from a QR code). Returns null for anything else. */
export function parseUpiUri(payload: string): UpiReport | null {
  const trimmed = payload.trim();
  if (!/^upi:\/\/pay\?/i.test(trimmed)) return null;
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(trimmed.slice(trimmed.indexOf("?") + 1));
  } catch {
    return null;
  }
  const pa = params.get("pa")?.trim();
  if (!pa || !/^[\w.-]{2,256}@[\w.-]{2,64}$/.test(pa)) return null;
  const clean = (v: string | null) => (v ? v.trim().slice(0, 120) : undefined);
  return {
    payeeAddress: pa,
    payeeName: clean(params.get("pn")),
    amount: clean(params.get("am")),
    note: clean(params.get("tn")),
  };
}

const BAIT = /\b(?:refund|cashback|prize|reward|lottery|winner|kyc|receive|claim|bonus|gift|government|govt|electricity|customs|police)\b/i;

/** Explains what scanning this UPI QR really does. */
export function upiSignals(upi: UpiReport, context = ""): Signal[] {
  const signals: Signal[] = [
    {
      id: "upi-pay",
      source: "payment",
      severity: "medium",
      tactic: "payment_trick",
      title: `Scanning this QR sends money to ${upi.payeeName ?? upi.payeeAddress}`,
      detail: `This is a payment QR. Approving it takes money from your account${upi.amount ? ` (₹${upi.amount})` : ""} and sends it to ${upi.payeeAddress}. You never scan a QR to receive money.`,
    },
  ];
  const text = `${upi.payeeName ?? ""} ${upi.note ?? ""} ${context}`;
  if (BAIT.test(text)) {
    signals.push({
      id: "upi-bait",
      source: "payment",
      severity: "critical",
      tactic: "payment_trick",
      floor: 85,
      title: "Payment QR disguised as a refund or reward",
      detail: "The QR talks about receiving money, refunds or prizes, but it is set up to take money from you.",
    });
  }
  if (/^\d{10}@/.test(upi.payeeAddress) && /\b(?:bank|govt|government|police|electricity|board|ltd|limited|official)\b/i.test(upi.payeeName ?? "")) {
    signals.push({
      id: "upi-personal",
      source: "payment",
      severity: "high",
      tactic: "authority",
      title: "Organisation name on a personal UPI ID",
      detail: `“${upi.payeeName}” is paid through a personal mobile-number UPI ID. Real organisations use registered merchant accounts.`,
    });
  }
  return signals;
}

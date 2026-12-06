import type { Signal } from "./schema";

const PHONE = /^\+?[\d\s()-]{8,18}$/;
const MENTIONS_ORG =
  /\b(?:bank|sbi|hdfc|icici|axis|kotak|rbi|kyc|electricity|income tax|customs|police|courier|fedex|dhl|aadhaa?r|pan)\b/i;

export interface SenderInfo {
  app?: string;
  sender?: string;
  senderKnown?: boolean;
}

/**
 * Signals about who sent a message, supplied by the Android app from the
 * notification. A phone number as the title means the sender is not a saved contact.
 */
export function senderSignals(info: SenderInfo | undefined, text: string): Signal[] {
  if (!info?.sender) return [];
  const sender = info.sender.trim();
  const isNumber = PHONE.test(sender);
  const signals: Signal[] = [];

  if (isNumber && info.senderKnown !== true) {
    signals.push({
      id: "sender-unknown",
      source: "sender",
      severity: "low",
      title: "Sender is not in your contacts",
      detail: `This came from ${sender}, a number you have not saved.`,
    });
    if (MENTIONS_ORG.test(text)) {
      signals.push({
        id: "sender-org-from-mobile",
        source: "sender",
        severity: "high",
        tactic: "authority",
        floor: 65,
        title: "Organisation message from a personal number",
        detail:
          "Banks and government offices send SMS from registered sender IDs (letters, like AX-SBIBNK), not from a personal mobile number.",
      });
    }
  }
  return signals;
}

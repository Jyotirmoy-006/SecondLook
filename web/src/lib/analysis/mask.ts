/**
 * Masks secrets (OTPs, card numbers, Aadhaar, PAN, CVV) before text leaves the
 * device or reaches the AI. Masking keeps the string length unchanged so that
 * highlight offsets computed on the masked text stay valid.
 *
 * This module has no dependencies and runs in the browser and on the server.
 */

const MASK = "•";

export interface MaskResult {
  text: string;
  count: number;
}

function maskDigits(value: string, keepLast = 0): string {
  let digitsSeen = 0;
  const totalDigits = value.replace(/\D/g, "").length;
  return value.replace(/\d/g, (d) => {
    digitsSeen += 1;
    return digitsSeen > totalDigits - keepLast ? d : MASK;
  });
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

interface Rule {
  pattern: RegExp;
  replace: (match: string, ...groups: string[]) => string | null;
}

const RULES: Rule[] = [
  // Card numbers: 13–19 digits, optionally grouped, Luhn-valid.
  {
    pattern: /\b(?:\d[ -]?){12,18}\d\b/g,
    replace: (m) => {
      const digits = m.replace(/\D/g, "");
      if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) return null;
      return maskDigits(m, 4);
    },
  },
  // Aadhaar: grouped 4-4-4 (first digit 2–9), or 12 digits after the keyword.
  // Ungrouped 12-digit runs are left alone so phone numbers with +91 survive.
  {
    pattern: /\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b/g,
    replace: (m) => maskDigits(m, 4),
  },
  {
    pattern: /\b(aadhaa?r|uid)(\D{0,15})([2-9]\d{11})\b/gi,
    replace: (_m, keyword: string, gap: string, id: string) =>
      `${keyword}${gap}${maskDigits(id, 4)}`,
  },
  // PAN: AAAAA9999A
  {
    pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
    replace: (m) => m.slice(0, 2) + MASK.repeat(m.length - 3) + m.slice(-1),
  },
  // OTP / PIN / CVV codes that follow or precede a keyword.
  {
    pattern:
      /\b(otp|one[- ]time (?:password|code)|verification code|security code|passcode|m?pin|cvv|code)\b([^\d\n]{0,25})(\d{3,8})\b/gi,
    replace: (_m, keyword: string, gap: string, code: string) =>
      `${keyword}${gap}${MASK.repeat(code.length)}`,
  },
  {
    pattern: /\b(\d{4,8})(\s+is\s+(?:your|the)\s+(?:otp|one[- ]time|verification|login|security)\b)/gi,
    replace: (_m, code: string, rest: string) => `${MASK.repeat(code.length)}${rest}`,
  },
];

export function maskSensitive(input: string): MaskResult {
  let text = input;
  let count = 0;
  for (const rule of RULES) {
    text = text.replace(rule.pattern, (match: string, ...args: unknown[]) => {
      // replace() passes capture groups, then the offset (a number), then the input.
      const offsetIndex = args.findIndex((a) => typeof a === "number");
      const groups = args.slice(0, offsetIndex).map((g) => (typeof g === "string" ? g : ""));
      const replaced = rule.replace(match, ...groups);
      if (replaced === null || replaced === match) return match;
      count += 1;
      return replaced;
    });
  }
  return { text, count };
}

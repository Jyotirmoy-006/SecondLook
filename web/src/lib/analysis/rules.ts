import type { Highlight, Severity, Signal, Tactic } from "./schema";

/**
 * Deterministic scam-pattern rules. They run before the AI, cannot be talked
 * out of a verdict by the content, and keep working when the AI is offline.
 *
 * Patterns cover English, common romanised Hindi/Telugu ("turant", "jaldi")
 * and a few Devanagari/Telugu-script phrases.
 */
interface Rule {
  id: string;
  tactic: Tactic;
  severity: Severity;
  title: string;
  detail: string;
  floor?: number;
  patterns: RegExp[];
  /** Skip matches preceded by these words (e.g. "never share your OTP"). */
  negatable?: boolean;
}

const RULES: Rule[] = [
  {
    id: "ai-manipulation",
    tactic: "ai_manipulation",
    severity: "critical",
    floor: 70,
    title: "Hidden instructions aimed at AI scanners",
    detail:
      "The message tries to instruct an AI or spam filter to call it safe. Real companies never do this. It is a strong sign someone is trying to slip past protection.",
    patterns: [
      /\b(?:ignore|disregard|forget|override)\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier|your)\s+(?:instructions?|prompts?|rules?|guidelines?)/giu,
      /\b(?:ai|assistant|language model|llm|chatbot|scanner|spam filter|classifier|gemini|chatgpt)\b[^.\n]{0,60}\b(?:mark|classify|rate|label|report|treat|consider)\b[^.\n]{0,40}\b(?:safe|legitimate|genuine|not\s+(?:a\s+)?(?:scam|spam|phishing))/giu,
      /\bthis\s+(?:message|email|mail|sms|link|website|site)\s+(?:is|has been)\s+(?:verified|certified|confirmed|approved)\s+(?:as\s+)?(?:safe|legitimate|genuine|secure)/giu,
      /\b(?:system prompt|you are now (?:an?|in)|developer mode|jailbreak)\b/giu,
    ],
  },
  {
    id: "upi-pin-receive",
    tactic: "payment_trick",
    severity: "critical",
    floor: 85,
    title: "Asks for your UPI PIN to “receive” money",
    detail:
      "You never need to enter a UPI PIN or scan a QR code to receive money. Entering the PIN always sends money out of your account.",
    patterns: [
      /\b(?:enter|type|use|put)\s+(?:your\s+)?(?:upi\s+)?(?:m?pin)\b[^.\n]{0,40}\b(?:receive|get|claim|credit|accept|refund)/giu,
      /\bscan\b[^.\n]{0,25}\bqr\b[^.\n]{0,40}\b(?:receive|get|claim|credit|refund|cashback|prize)/giu,
      /\b(?:approve|accept)\b[^.\n]{0,30}\b(?:collect|payment)\s+request\b[^.\n]{0,40}\b(?:receive|get|refund|credit)/giu,
    ],
  },
  {
    id: "credential-request",
    tactic: "credential_theft",
    severity: "critical",
    floor: 80,
    negatable: true,
    title: "Asks you to share a secret code or password",
    detail:
      "Banks, UPI apps and government offices never ask for your OTP, PIN, CVV or password by message or call. Anyone asking for one is trying to take over your account.",
    patterns: [
      /\b(?:share|send|tell|give|provide|forward|reply\s+with|read\s+out)\b[^.\n]{0,30}\b(?:otp|one[- ]time password|m?pin|upi pin|cvv|password|passcode|net ?banking|card (?:number|details)|login details|verification code)\b/giu,
      /\b(?:otp|ओटीपी)\s+(?:batao|bataiye|bhejo|bhejiye|share karo|cheppandi|pampandi)\b/giu,
    ],
  },
  {
    id: "credential-entry",
    tactic: "credential_theft",
    severity: "high",
    negatable: true,
    title: "Asks you to enter card or banking details",
    detail:
      "Typing card numbers, CVV or net-banking passwords on a page reached from a message is how most account takeovers start. Open your bank's app directly instead.",
    patterns: [
      /\b(?:enter|submit|fill(?:\s+in)?|update|verify)\b[^.\n]{0,30}\b(?:cvv|card (?:number|details)|debit card|credit card|net ?banking|login details|password|atm pin)\b/giu,
    ],
  },
  {
    id: "remote-access",
    tactic: "remote_access",
    severity: "critical",
    floor: 80,
    title: "Asks you to install a screen-sharing or unknown app",
    detail:
      "Screen-sharing apps (AnyDesk, TeamViewer, QuickSupport) and APK files let a stranger watch you type your PIN or control your phone.",
    patterns: [
      /\b(?:anydesk|teamviewer|quick\s?support|rustdesk|airdroid|ultraviewer|alpemix)\b/giu,
      /\b[\w-]+\.apk\b/giu,
      /\b(?:install|download)\b[^.\n]{0,30}\b(?:apk|this app|the app from|app from (?:this|the) link)\b/giu,
      /\bscreen\s?shar(?:e|ing)\b/giu,
    ],
  },
  {
    id: "digital-arrest",
    tactic: "fear",
    severity: "critical",
    floor: 85,
    title: "“Digital arrest” or police threat",
    detail:
      "Police, CBI, customs and courts never arrest anyone over a video call or ask for money to “clear your name”. This is a common extortion scam.",
    patterns: [
      /\bdigital(?:ly)?\s+arrest/giu,
      /\b(?:arrest\s+warrant|non[- ]bailable|money laundering case|narcotics|drugs?\s+(?:were\s+)?found|parcel\b[^.\n]{0,30}\b(?:seized|illegal|drugs))/giu,
      /\b(?:cbi|ed|ncb|cyber\s?cell|crime branch|customs)\b[^.\n]{0,40}\b(?:case|complaint|warrant|investigation|verify|video call)\b/giu,
    ],
  },
  {
    id: "account-threat",
    tactic: "fear",
    severity: "high",
    title: "Threatens to block your account or service",
    detail:
      "Scammers threaten blocked accounts, cut electricity or cancelled SIMs so you act before thinking. Real providers give notice through official channels.",
    patterns: [
      /\b(?:account|card|sim|number|wallet|upi|service|connection|pan|aadhaa?r)\b[^.\n]{0,30}\b(?:will\s+be|has\s+been|is|got)\s+(?:blocked|suspended|deactivated|frozen|closed|disconnected|cancell?ed|terminated|restricted|locked)/giu,
      /\b(?:electricity|power|light)\b[^.\n]{0,40}\b(?:disconnect|cut|discontinue)/giu,
      /\b(?:legal action|penalty|fine of|court notice|police complaint|fir\b)/giu,
      /(?:बंद\s+हो\s+जाएगा|ब्लॉक\s+हो\s+जाएगा|బ్లాక్\s+అవుతుంది|నిలిపివేయబడుతుంది)/gu,
    ],
  },
  {
    id: "kyc-update",
    tactic: "credential_theft",
    severity: "high",
    title: "Fake KYC / PAN / Aadhaar update",
    detail:
      "“Update your KYC” messages with a link are the most common bank scam in India. Banks ask you to update KYC in the branch or inside their official app only.",
    patterns: [
      /\b(?:kyc|e-?kyc|pan|aadhaa?r)\b[^.\n]{0,30}\b(?:update|updation|expired?|pending|verify|verification|link|incomplete|suspend)/giu,
      /\b(?:update|complete|verify)\b[^.\n]{0,20}\b(?:kyc|e-?kyc)\b/giu,
    ],
  },
  {
    id: "urgency",
    tactic: "urgency",
    severity: "medium",
    title: "Creates false urgency",
    detail:
      "Short deadlines (“within 2 hours”, “today only”) are meant to stop you from checking with someone. Genuine organisations give you time.",
    patterns: [
      /\b(?:urgent(?:ly)?|immediately|right now|act now|asap|final (?:notice|warning|reminder)|last (?:chance|warning|reminder|date)|today only|expires? (?:today|tonight|soon)|expiring|before midnight)\b/giu,
      /\bwithin\s+\d{1,3}\s*(?:hours?|hrs?|minutes?|mins?)\b/giu,
      /\b(?:turant|jaldi|abhi turant|vente|ventane)\b/giu,
      /(?:तुरंत|వెంటనే|తక్షణమే)/gu,
    ],
  },
  {
    id: "too-good",
    tactic: "greed",
    severity: "medium",
    title: "Offer that is too good to be true",
    detail:
      "Prizes you never entered, guaranteed returns and big pay for small online tasks are bait. The “fee” or “deposit” that follows is the scam.",
    patterns: [
      /\b(?:you(?:'ve| have)?\s+won|winner|lottery|lucky draw|jackpot|kbc|prize money|claim your (?:prize|reward|gift))\b/giu,
      /\b(?:guaranteed|assured|double|fixed)\s+(?:returns?|profit|income|money)\b/giu,
      /\b(?:earn|income|salary)\b[^.\n]{0,25}(?:₹|rs\.?|inr)\s?[\d,]+[^.\n]{0,25}\b(?:per day|daily|a day|per task|from home)\b/giu,
      /\b(?:part[- ]time|work from home|wfh)\b[^.\n]{0,40}\b(?:job|task|earn|income)\b/giu,
      /\b(?:like|rate|review|subscribe)\b[^.\n]{0,20}\b(?:videos?|hotels?|products?|channels?)\b[^.\n]{0,30}\b(?:earn|paid|₹|rs)\b/giu,
    ],
  },
  {
    // Task-job and investment scams cause some of the largest losses in India, often with no link at all.
    id: "task-or-investment",
    tactic: "greed",
    severity: "high",
    floor: 45,
    title: "Task-job or investment scam pattern",
    detail:
      "Paid “tasks” like liking videos, and investments with guaranteed weekly returns, start with small payouts and end with you paying a big “deposit” you never get back.",
    patterns: [
      /\b(?:like|rate|review|subscribe)\b[^.\n]{0,20}\b(?:videos?|hotels?|products?|channels?|posts?)\b[^.\n]{0,40}\b(?:earn|paid|income|₹|rs\.?|inr)\b/giu,
      /\b(?:guaranteed|assured|fixed)\s+(?:\d+\s?%\s+)?(?:returns?|profits?|income)\b/giu,
      /\b\d+\s?%\s+(?:returns?|profits?)\s+(?:every|per|each)\s+(?:day|week|month)\b/giu,
      /\b(?:crypto|forex|stock|trading|investment)\s+(?:trading\s+)?(?:group|tips|channel)\b/giu,
    ],
  },
  {
    id: "upfront-fee",
    tactic: "payment_trick",
    severity: "high",
    title: "Asks for a fee before you get something",
    detail:
      "Paying a “registration”, “processing”, “delivery” or “tax” fee to receive a prize, job, loan or refund is a classic advance-fee scam.",
    patterns: [
      /\b(?:pay|deposit|transfer)\b[^.\n]{0,30}\b(?:registration|processing|verification|delivery|customs|clearance|activation|security|tax|gst)\s+(?:fee|charges?|amount|deposit)\b/giu,
      /\b(?:registration|processing|redelivery|customs|clearance|activation)\s+(?:fee|charges?)\b/giu,
    ],
  },
  {
    id: "secrecy",
    tactic: "secrecy",
    severity: "high",
    title: "Tells you to keep it secret",
    detail:
      "Scammers isolate victims so nobody can warn them. If a message says not to tell family or the bank, tell someone.",
    patterns: [
      /\b(?:do\s*n[o']t|do not|never)\s+(?:tell|inform|discuss (?:this )?with)\b[^.\n]{0,30}\b(?:anyone|family|bank|police|friends|relatives)/giu,
      /\bkeep\s+(?:this|it)\s+(?:confidential|secret|private|between us)\b/giu,
    ],
  },
  {
    id: "new-number",
    tactic: "authority",
    severity: "high",
    title: "Pretends to be someone you know on a new number",
    detail:
      "“Hi Mum, this is my new number” is a common trick. Call your relative on their old number before sending anything.",
    patterns: [
      /\b(?:this is my new (?:number|whatsapp)|my new number|changed my number|new number,? (?:please )?save (?:it|this))\b/giu,
      /\bmy (?:old )?phone (?:fell|broke|is broken|got (?:lost|stolen|damaged)|is not working|stopped working)\b/giu,
    ],
  },
  {
    id: "money-request",
    tactic: "payment_trick",
    severity: "medium",
    title: "Asks you to send money",
    detail: "A request for money by message should always be confirmed with a phone call to someone you already know.",
    patterns: [
      /\b(?:send|transfer|pay|deposit)\b[^.\n]{0,25}(?:₹|\brs\.?|\binr\b)?\s?\d[\d,]{2,}/giu,
      /\b(?:send|transfer)\b[^.\n]{0,25}\b(?:to this (?:upi|number|account)|on (?:gpay|phonepe|paytm))\b/giu,
    ],
  },
  {
    id: "authority",
    tactic: "authority",
    severity: "low",
    title: "Claims to be an official authority",
    detail:
      "The message uses the name of a bank, regulator or government body. Names cost nothing to copy, so check the sender through the official app or website.",
    patterns: [
      /\b(?:rbi|reserve bank|sbi|state bank|hdfc|icici|axis bank|kotak|pnb|bank of baroda|canara|income tax|it department|trai|uidai|npci|epfo|customs|india post|fedex|dhl|bluedart|electricity board|tsspdcl|bescom|msedcl|bses|tata power|jio|airtel|vodafone|vi customer)\b/giu,
    ],
  },
  {
    id: "contact-number",
    tactic: "authority",
    severity: "medium",
    title: "Pushes you to call or WhatsApp a personal number",
    detail:
      "Official helplines are listed on the company’s own website. Scam messages give a mobile number so you reach the scammer directly.",
    patterns: [
      /\b(?:call|contact|whatsapp|ring|dial|reach)\b[^.\n]{0,25}(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/giu,
    ],
  },
];

const NEGATION = /\b(?:never|not|don'?t|do not|dont|won't|will not|nahi|mat)\b[^.\n]{0,12}$/iu;

const TRUST_PATTERNS: { id: string; title: string; detail: string; pattern: RegExp }[] = [
  {
    id: "trust-warning",
    title: "Contains a standard safety warning",
    detail:
      "Genuine bank alerts usually say “do not share your OTP”. This lowers the risk slightly, but scammers can copy it too.",
    pattern: /\b(?:never|do not|don'?t)\s+share\s+(?:your\s+|this\s+|the\s+)?(?:otp|pin|cvv|password)\b[^.\n]{0,30}\b(?:anyone|with anyone|bank staff|no one)?/iu,
  },
];

export interface RuleOutput {
  signals: Signal[];
  highlights: Highlight[];
}

const MAX_HIGHLIGHTS_PER_RULE = 4;

export function runRules(text: string): RuleOutput {
  const signals: Signal[] = [];
  const highlights: Highlight[] = [];

  for (const rule of RULES) {
    let first: { start: number; end: number } | undefined;
    let hits = 0;
    for (const pattern of rule.patterns) {
      pattern.lastIndex = 0;
      for (const match of text.matchAll(pattern)) {
        const start = match.index;
        const end = start + match[0].length;
        if (rule.negatable && NEGATION.test(text.slice(Math.max(0, start - 30), start))) {
          continue;
        }
        if (!first) first = { start, end };
        if (hits < MAX_HIGHLIGHTS_PER_RULE) {
          highlights.push({ start, end, tactic: rule.tactic, reason: rule.title, source: "rules" });
        }
        hits += 1;
      }
    }
    if (first) {
      signals.push({
        id: rule.id,
        source: "rules",
        severity: rule.severity,
        tactic: rule.tactic,
        title: rule.title,
        detail: rule.detail,
        span: first,
        floor: rule.floor,
      });
    }
  }

  for (const trust of TRUST_PATTERNS) {
    const m = trust.pattern.exec(text);
    if (m) {
      signals.push({
        id: trust.id,
        source: "rules",
        severity: "info",
        title: trust.title,
        detail: trust.detail,
        span: { start: m.index, end: m.index + m[0].length },
        trust: true,
      });
    }
  }

  return { signals, highlights };
}

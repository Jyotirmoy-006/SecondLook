/** Recovery checklists for scam victims in India. Pure data + functions, no network. */

export const LOSS_TYPES = ["paid", "card", "otp", "app", "info", "clicked"] as const;
export type LossType = (typeof LOSS_TYPES)[number];

export const LOSS_LABELS: Record<LossType, string> = {
  paid: "I sent money (UPI, bank transfer, wallet)",
  card: "I gave card details, CVV or a card OTP",
  otp: "I shared an OTP, PIN or net-banking password",
  app: "I installed an app or shared my screen",
  info: "I shared Aadhaar, PAN, photos or personal details",
  clicked: "I only opened the link",
};

export type When = "now" | "today" | "week";

export interface Step {
  id: string;
  when: When;
  title: string;
  detail: string;
  href?: string;
}

const STEPS: Record<string, Step> = {
  call1930: {
    id: "call1930",
    when: "now",
    title: "Call 1930 (National Cyber Crime Helpline)",
    detail: "Give the transaction ID / UTR, amount, time and the scammer's UPI ID or account. Fast reports can get the money frozen in the scammer's account.",
    href: "tel:1930",
  },
  bankBlock: {
    id: "bankBlock",
    when: "now",
    title: "Call your bank and block what was exposed",
    detail: "Use the number on the back of your card or inside the bank's official app. Ask them to block the card / UPI / net banking and raise a fraud dispute.",
  },
  upiBlock: {
    id: "upiBlock",
    when: "now",
    title: "Report the transaction inside your UPI app",
    detail: "In GPay, PhonePe, Paytm or BHIM open the payment → Help / Report a problem → Fraud. This creates a record with NPCI.",
  },
  cardBlock: {
    id: "cardBlock",
    when: "now",
    title: "Block the card in your bank app",
    detail: "Most bank apps have “Block card” or “Hotlist card”. Turn off online and international use for any other cards.",
  },
  changePasswords: {
    id: "changePasswords",
    when: "now",
    title: "Change net-banking, UPI PIN and email passwords",
    detail: "Do this from a different, safe device if you installed anything. Log out of all other sessions.",
  },
  airplane: {
    id: "airplane",
    when: "now",
    title: "Turn on airplane mode and uninstall the app",
    detail: "Cut the stranger's access first. Then uninstall the app they asked for (AnyDesk, TeamViewer or the APK). If unsure, back up photos and factory-reset the phone.",
  },
  portal: {
    id: "portal",
    when: "today",
    title: "File a complaint on cybercrime.gov.in",
    detail: "Choose “Report other cyber crime” → “Financial fraud”. Attach screenshots. Note the acknowledgement number.",
    href: "https://cybercrime.gov.in",
  },
  evidence: {
    id: "evidence",
    when: "today",
    title: "Save the evidence. Do not delete the chat",
    detail: "Screenshot the messages, the scammer's number / profile, the payment receipt, and the website address.",
  },
  chakshu: {
    id: "chakshu",
    when: "today",
    title: "Report the number on Sanchar Saathi (Chakshu)",
    detail: "Helps the telecom department disconnect numbers used for fraud.",
    href: "https://sancharsaathi.gov.in",
  },
  aadhaarLock: {
    id: "aadhaarLock",
    when: "today",
    title: "Lock your Aadhaar biometrics",
    detail: "Use the mAadhaar app or myaadhaar.uidai.gov.in → Lock/Unlock Biometrics, so nobody can use your fingerprint for payments.",
    href: "https://myaadhaar.uidai.gov.in",
  },
  creditWatch: {
    id: "creditWatch",
    when: "week",
    title: "Watch for loans taken in your name",
    detail: "Check your free credit report (CIBIL, Experian) for unknown loans or cards for the next few months.",
  },
  rbi: {
    id: "rbi",
    when: "week",
    title: "Write to your bank within 3 days to limit your liability",
    detail: "RBI rules limit your loss for unauthorised transactions reported quickly. Get the bank's complaint number in writing; escalate to the RBI Ombudsman (cms.rbi.org.in) if there is no reply in 30 days.",
    href: "https://cms.rbi.org.in",
  },
  family: {
    id: "family",
    when: "week",
    title: "Tell family and friends",
    detail: "Scammers often target relatives next using the same story or your hacked WhatsApp.",
  },
  watch: {
    id: "watch",
    when: "today",
    title: "Watch your accounts for 48 hours",
    detail: "If you typed nothing on the page you are probably fine. Change the password of any account you logged into from that link.",
  },
};

const PLAN: Record<LossType, string[]> = {
  paid: ["call1930", "upiBlock", "bankBlock", "portal", "evidence", "chakshu", "rbi", "family"],
  card: ["cardBlock", "bankBlock", "call1930", "portal", "evidence", "rbi", "creditWatch"],
  otp: ["bankBlock", "changePasswords", "call1930", "portal", "evidence", "rbi"],
  app: ["airplane", "bankBlock", "changePasswords", "call1930", "portal", "evidence", "family"],
  info: ["aadhaarLock", "portal", "evidence", "chakshu", "creditWatch", "family"],
  clicked: ["watch", "chakshu", "family"],
};

const ORDER: Record<When, number> = { now: 0, today: 1, week: 2 };

/** Ordered, de-duplicated checklist for the losses the user selected. */
export function buildChecklist(losses: LossType[]): Step[] {
  const ids = new Set<string>();
  for (const loss of LOSS_TYPES) {
    if (!losses.includes(loss)) continue;
    for (const id of PLAN[loss]) ids.add(id);
  }
  // Only clicking is not urgent; any real loss makes "watch" redundant.
  if (losses.some((l) => l !== "clicked")) ids.delete("watch");
  const position = (id: string) => losses.flatMap((l) => PLAN[l]).indexOf(id);
  return [...ids]
    .map((id) => STEPS[id])
    .sort((a, b) => ORDER[a.when] - ORDER[b.when] || position(a.id) - position(b.id));
}

export interface ComplaintInput {
  name: string;
  losses: LossType[];
  amount: string;
  when: string;
  reference: string;
  scammer: string;
  story: string;
}

const clean = (s: string, max = 600) => s.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

/** Plain-text complaint the user can paste into cybercrime.gov.in or an email to the bank. */
export function draftComplaint(input: ComplaintInput): string {
  const what = input.losses.length ? input.losses.map((l) => LOSS_LABELS[l].replace(/^I /, "")).join("; ") : "was targeted by a scam";
  const lines = [
    "Subject: Complaint regarding online financial fraud",
    "",
    "Respected Sir/Madam,",
    "",
    `I, ${clean(input.name, 80) || "[your full name]"}, wish to report a cyber fraud. I ${what}.`,
    "",
    "Details:",
    `- Date and time: ${clean(input.when, 80) || "[date and time]"}`,
    `- Amount lost: ${clean(input.amount, 40) ? `Rs ${clean(input.amount, 40)}` : "[amount, if any]"}`,
    `- Transaction ID / UTR: ${clean(input.reference, 80) || "[transaction ID / UTR]"}`,
    `- Scammer's phone / UPI ID / website: ${clean(input.scammer, 160) || "[number, UPI ID or link]"}`,
    "",
    "What happened:",
    clean(input.story, 1500) || "[describe in your own words how they contacted you and what they asked you to do]",
    "",
    "I request you to kindly freeze the beneficiary account, help recover my money and take action against the persons responsible. Screenshots of the messages and payment are attached.",
    "",
    "Thank you,",
    clean(input.name, 80) || "[your name]",
    "[your mobile number]",
  ];
  return lines.join("\n");
}

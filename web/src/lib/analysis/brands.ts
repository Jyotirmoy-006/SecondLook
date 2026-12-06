/**
 * Brands that Indian scams impersonate most, with their official registrable
 * domains. Used to spot lookalike domains and brand names in fake hostnames.
 */
export interface Brand {
  name: string;
  /** Registrable domains the brand really owns. */
  domains: string[];
  /** Lowercase tokens that, when found in a foreign hostname, suggest impersonation. */
  keywords: string[];
}

export const BRANDS: Brand[] = [
  { name: "State Bank of India", domains: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank.in", "sbicard.com", "yonosbi.com"], keywords: ["sbi", "onlinesbi", "yonosbi", "yono"] },
  { name: "HDFC Bank", domains: ["hdfcbank.com", "hdfc.com", "hdfcbank.net", "hdfc.bank.in"], keywords: ["hdfc"] },
  { name: "ICICI Bank", domains: ["icicibank.com", "icici.com", "icicidirect.com", "icici.bank.in"], keywords: ["icici"] },
  { name: "Axis Bank", domains: ["axisbank.com", "axis.bank.in"], keywords: ["axisbank"] },
  { name: "Kotak Mahindra Bank", domains: ["kotak.com", "kotak811.com"], keywords: ["kotak"] },
  { name: "Punjab National Bank", domains: ["pnbindia.in", "netpnb.com"], keywords: ["pnbindia", "netpnb"] },
  { name: "Bank of Baroda", domains: ["bankofbaroda.in", "bobibanking.com"], keywords: ["bankofbaroda", "bobibanking"] },
  { name: "Canara Bank", domains: ["canarabank.com", "canarabank.in"], keywords: ["canarabank"] },
  { name: "Union Bank of India", domains: ["unionbankofindia.co.in"], keywords: ["unionbank"] },
  { name: "IndusInd Bank", domains: ["indusind.com"], keywords: ["indusind"] },
  { name: "Yes Bank", domains: ["yesbank.in"], keywords: ["yesbank"] },
  { name: "Paytm", domains: ["paytm.com", "paytm.in", "paytmbank.com"], keywords: ["paytm"] },
  { name: "PhonePe", domains: ["phonepe.com"], keywords: ["phonepe"] },
  { name: "Google Pay", domains: ["google.com", "pay.google.com", "gpay.app.goo.gl"], keywords: ["gpay", "googlepay"] },
  { name: "BHIM / NPCI", domains: ["npci.org.in", "bhimupi.org.in"], keywords: ["npci", "bhimupi"] },
  { name: "Reserve Bank of India", domains: ["rbi.org.in"], keywords: ["rbi"] },
  { name: "Income Tax Department", domains: ["incometax.gov.in", "incometaxindia.gov.in"], keywords: ["incometax"] },
  { name: "UIDAI (Aadhaar)", domains: ["uidai.gov.in", "myaadhaar.uidai.gov.in"], keywords: ["uidai", "aadhaar", "aadhar"] },
  { name: "EPFO", domains: ["epfindia.gov.in"], keywords: ["epfo", "epfindia"] },
  { name: "India Post", domains: ["indiapost.gov.in"], keywords: ["indiapost"] },
  { name: "Indian Railways / IRCTC", domains: ["irctc.co.in", "indianrail.gov.in"], keywords: ["irctc"] },
  { name: "Amazon", domains: ["amazon.in", "amazon.com", "amazonpay.in"], keywords: ["amazon", "amzn"] },
  { name: "Flipkart", domains: ["flipkart.com"], keywords: ["flipkart"] },
  { name: "Myntra", domains: ["myntra.com"], keywords: ["myntra"] },
  { name: "WhatsApp", domains: ["whatsapp.com", "whatsapp.net", "wa.me"], keywords: ["whatsapp"] },
  { name: "Google", domains: ["google.com", "google.co.in", "youtube.com", "youtu.be", "goo.gl", "g.co"], keywords: ["google"] },
  { name: "Microsoft", domains: ["microsoft.com", "live.com", "outlook.com", "office.com"], keywords: ["microsoft", "outlook", "office365"] },
  { name: "Apple", domains: ["apple.com", "icloud.com"], keywords: ["icloud", "appleid"] },
  { name: "Netflix", domains: ["netflix.com"], keywords: ["netflix"] },
  { name: "Jio", domains: ["jio.com", "ril.com"], keywords: ["jio"] },
  { name: "Airtel", domains: ["airtel.in", "airtel.com"], keywords: ["airtel"] },
  { name: "Vi (Vodafone Idea)", domains: ["myvi.in", "vodafoneidea.com"], keywords: ["vodafone", "myvi"] },
  { name: "FedEx", domains: ["fedex.com"], keywords: ["fedex"] },
  { name: "DHL", domains: ["dhl.com", "dhl.co.in"], keywords: ["dhl"] },
  { name: "Blue Dart", domains: ["bluedart.com"], keywords: ["bluedart"] },
  { name: "Delhivery", domains: ["delhivery.com"], keywords: ["delhivery"] },
  { name: "FASTag / NHAI", domains: ["ihmcl.co.in", "nhai.gov.in", "npci.org.in"], keywords: ["fastag"] },
  { name: "Telangana electricity (TSSPDCL)", domains: ["tssouthernpower.com", "tgsouthernpower.org"], keywords: ["tsspdcl", "tgspdcl"] },
  { name: "Government of India", domains: ["gov.in", "nic.in", "india.gov.in"], keywords: ["govt", "government"] },
];

/**
 * Hosts we trust enough to skip deep checks. Exact registrable-domain match only.
 */
export const OFFICIAL_DOMAINS: ReadonlyMap<string, string> = new Map(
  BRANDS.flatMap((b) => b.domains.map((d) => [d, b.name] as const)),
);

export const URL_SHORTENERS: ReadonlySet<string> = new Set([
  "bit.ly", "tinyurl.com", "t.co", "cutt.ly", "is.gd", "rb.gy", "shorturl.at", "tiny.cc",
  "ow.ly", "goo.su", "rebrand.ly", "s.id", "t.ly", "bit.do", "v.gd", "shorte.st", "rb.gy",
  "tinu.be", "short.gy", "surl.li", "u.to", "clck.ru", "qr.ae", "lnkd.in", "bitly.ws",
]);

/** TLDs that are cheap and heavily abused for phishing (Spamhaus / Interisle reports). */
export const RISKY_TLDS: ReadonlySet<string> = new Set([
  "xyz", "top", "click", "live", "shop", "buzz", "icu", "loan", "work", "rest", "cfd", "sbs",
  "lol", "vip", "cyou", "monster", "zip", "mov", "online", "site", "fun", "store", "support",
  "help", "info", "cc", "tk", "ml", "ga", "cf", "gq", "pw", "win", "bond", "autos", "beauty",
  "hair", "quest", "today", "life", "world", "link",
]);

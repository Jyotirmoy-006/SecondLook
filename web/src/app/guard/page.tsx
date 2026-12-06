import type { Metadata } from "next";
import { IconArrow } from "@/components/icons";
import { PhoneDemo } from "@/components/phone-demo";
import { APK_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "SecondLook Guard for Android",
  description: "Scam warnings on your notifications, a link checker for every tap, and “Check with SecondLook” in any app.",
};

const SETUP = [
  { title: "Download and install the APK", body: "Open the download on your phone. Android will ask to allow installs from your browser. Allow it once." },
  {
    title: "Allow restricted settings (Android 13 and newer)",
    body: "Settings → Apps → SecondLook → ⋮ (top right) → Allow restricted settings. Android asks this for every app installed outside the Play Store that wants notification access.",
  },
  { title: "Turn on notification access", body: "Open SecondLook and tap “Turn on protection”. Choose SecondLook in the list and allow it." },
  { title: "Pick the apps to watch", body: "Messages, WhatsApp and Gmail are chosen for you. Add or remove any app." },
  { title: "Optional: make SecondLook your Link Guard", body: "Settings → Apps → Default apps → Browser app → SecondLook. Every link you tap is checked, then opened in Chrome." },
];

const PERMISSIONS = [
  { name: "Notification access", why: "Reads the title and preview of notifications, only from the apps you pick.", used: true },
  { name: "Show notifications", why: "To warn you when a scam arrives.", used: true },
  { name: "Internet", why: "To send risky-looking messages (with codes hidden) to SecondLook for checking.", used: true },
  { name: "Accessibility service", why: "Can read and control your whole screen. Banking malware abuses it, so SecondLook never asks for it.", used: false },
  { name: "Read SMS / contacts", why: "Not needed. Unknown senders are spotted from the notification title.", used: false },
];

export default function GuardPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="kolam-bg pointer-events-none absolute inset-0 opacity-15" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass-2">SecondLook Guard · Android 8+</p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[1.02] sm:text-6xl">
              A guard at the door of <span className="italic text-brass-2">every</span> message.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-paper/80">
              Most scams reach people as a notification. SecondLook Guard reads previews from the apps you choose, ignores ordinary chats on the phone itself, and warns you about the risky ones within seconds.
            </p>
            <a href={APK_URL} className="mt-9 inline-flex items-center gap-2 rounded-sm bg-brass-2 px-6 py-3.5 font-semibold text-ink hover:-translate-y-0.5" rel="noopener noreferrer">
              Download the APK (free) <IconArrow />
            </a>
            <p className="mt-3 text-sm text-paper/60">Built from source by GitHub Actions. Not on the Play Store yet.</p>
          </div>
          <PhoneDemo />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-16 px-5 py-20 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl font-semibold">Set up in two minutes</h2>
          <ol className="mt-8 space-y-6">
            {SETUP.map((s, i) => (
              <li key={s.title} className="flex gap-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-ink font-display text-lg font-semibold">{i + 1}</span>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 leading-relaxed text-ink/75">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="font-display text-3xl font-semibold">What it can and can’t see</h2>
          <ul className="mt-8 divide-y divide-ink/10 rounded-sm border border-ink/20 bg-[#fffdf8]">
            {PERMISSIONS.map((p) => (
              <li key={p.name} className="flex gap-4 p-4">
                <span
                  className={`mt-0.5 h-fit shrink-0 rounded-sm px-2 py-0.5 font-mono text-[0.68rem] uppercase tracking-wider ${p.used ? "bg-ink text-brass-2" : "border border-danger/40 text-danger"}`}
                >
                  {p.used ? "Uses" : "Never"}
                </span>
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-[0.95rem] text-ink/75">{p.why}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted">
            Notification previews are short, so very long emails may be cut off. Paste the full text on the website for a deeper check. iPhones do not allow any app to read notifications.
          </p>
        </div>
      </section>
    </>
  );
}

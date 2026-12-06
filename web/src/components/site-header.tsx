import Link from "next/link";
import { Wordmark } from "./logo";

const NAV = [
  { href: "/#check", label: "Check" },
  { href: "/guard", label: "Android Guard" },
  { href: "/recover", label: "I already paid" },
  { href: "/privacy", label: "Privacy" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-ink/15 bg-paper/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
        <Link href="/" aria-label="SecondLook home">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="order-3 w-full sm:order-2 sm:w-auto">
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[0.95rem] font-medium">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="underline-offset-[6px] decoration-brass decoration-2 hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href="tel:1930"
          className="order-2 flex items-center gap-2 rounded-full border border-danger/40 bg-danger-soft/60 px-3.5 py-1.5 text-sm font-semibold text-danger sm:order-3"
        >
          <span className="h-2 w-2 rounded-full bg-danger" style={{ animation: "pulse-ring 1.8s infinite" }} aria-hidden="true" />
          Cyber fraud helpline 1930
        </a>
      </div>
    </header>
  );
}

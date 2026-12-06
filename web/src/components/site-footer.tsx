import Link from "next/link";
import { Wordmark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      <div className="kolam-bg absolute inset-0 opacity-[0.12]" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-sm text-paper/70">
            A second opinion before you click, scan or pay. Built for the way scams actually reach people in India.
          </p>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-brass-2">Report a scam</h2>
          <ul className="mt-4 space-y-2 text-paper/85">
            <li>
              Call <a className="font-semibold underline" href="tel:1930">1930</a> (National Cyber Crime Helpline)
            </li>
            <li>
              <a className="underline" href="https://cybercrime.gov.in" rel="noopener noreferrer" target="_blank">
                cybercrime.gov.in
              </a>
            </li>
            <li>
              <a className="underline" href="https://sancharsaathi.gov.in" rel="noopener noreferrer" target="_blank">
                Sanchar Saathi (Chakshu)
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-brass-2">SecondLook</h2>
          <ul className="mt-4 space-y-2 text-paper/85">
            <li><Link className="hover:underline" href="/guard">Android Guard app</Link></li>
            <li><Link className="hover:underline" href="/recover">Recovery steps</Link></li>
            <li><Link className="hover:underline" href="/privacy">Privacy &amp; security</Link></li>
          </ul>
        </div>
      </div>
      <p className="relative border-t border-paper/10 px-5 py-5 text-center text-xs text-paper/50">
        SecondLook gives guidance, not legal or financial advice. Always confirm with your bank through its official app or number.
      </p>
    </footer>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-28 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.24em] text-brass">404</p>
      <h1 className="mt-4 font-display text-4xl font-semibold">This page doesn’t exist.</h1>
      <p className="mt-3 text-ink/75">If someone sent you this link, be careful: scam links often lead to pages that look broken.</p>
      <Link href="/" className="mt-8 inline-block rounded-sm bg-ink px-6 py-3 font-semibold text-brass-2">
        Go to SecondLook
      </Link>
    </div>
  );
}

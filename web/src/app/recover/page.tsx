import type { Metadata } from "next";
import { RecoveryWizard } from "@/components/recovery-wizard";

export const metadata: Metadata = {
  title: "I already paid or shared a code",
  description: "Step-by-step recovery checklist for scam victims in India, with a ready-to-file complaint.",
};

export default function RecoverPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-danger text-white">
        <div className="kolam-bg pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-5 py-14">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-white/80">Recovery mode</p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">It happens to careful people too.</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/90">
            Act quickly and calmly. If money left your account, call <a href="tel:1930" className="font-bold underline">1930</a> first. Then follow the checklist below.
          </p>
          <a href="tel:1930" className="mt-7 inline-block rounded-sm bg-white px-6 py-3.5 font-semibold text-danger">
            Call 1930 now
          </a>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 py-16">
        <RecoveryWizard />
      </div>
    </>
  );
}

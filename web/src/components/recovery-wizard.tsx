"use client";

import { useState } from "react";
import { buildChecklist, draftComplaint, LOSS_LABELS, LOSS_TYPES, type ComplaintInput, type LossType, type When } from "@/lib/recovery";
import { IconCopy } from "./icons";

const WHEN_LABEL: Record<When, string> = { now: "Right now", today: "Today", week: "This week" };

export function RecoveryWizard() {
  const [losses, setLosses] = useState<LossType[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<Omit<ComplaintInput, "losses">>({ name: "", amount: "", when: "", reference: "", scammer: "", story: "" });
  const [copied, setCopied] = useState(false);

  const steps = buildChecklist(losses);
  const complaint = draftComplaint({ ...form, losses });
  const groups = (["now", "today", "week"] as When[]).map((w) => ({ when: w, steps: steps.filter((s) => s.when === w) })).filter((g) => g.steps.length);

  const toggleLoss = (l: LossType) => setLosses((cur) => (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l]));
  const toggleDone = (id: string) =>
    setDone((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(complaint);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const field = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <input
        {...props}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className="mt-1 w-full rounded-sm border border-ink/25 bg-white px-3 py-2 focus:border-ink focus:outline-none"
      />
    </label>
  );

  return (
    <div className="space-y-16">
      <fieldset>
        <legend className="font-display text-2xl font-semibold">1. What happened?</legend>
        <p className="mt-1 text-muted">Choose everything that applies. Nothing you enter on this page leaves your device.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {LOSS_TYPES.map((l) => {
            const on = losses.includes(l);
            return (
              <label
                key={l}
                className={`flex cursor-pointer items-center gap-3 rounded-sm border-2 px-4 py-3.5 transition-colors ${on ? "border-ink bg-ink text-paper" : "border-ink/20 bg-[#fffdf8] hover:border-ink"}`}
              >
                <input type="checkbox" checked={on} onChange={() => toggleLoss(l)} className="h-5 w-5 accent-[#b97d12]" />
                <span className="font-medium">{LOSS_LABELS[l]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {groups.length > 0 && (
        <section aria-labelledby="steps-heading" className="animate-rise">
          <h2 id="steps-heading" className="font-display text-2xl font-semibold">
            2. Do these, in this order
          </h2>
          <p className="mt-1 text-muted">
            {done.size} of {steps.length} done
          </p>
          <div className="mt-6 space-y-10">
            {groups.map((g) => (
              <div key={g.when}>
                <h3 className={`font-mono text-xs uppercase tracking-[0.22em] ${g.when === "now" ? "text-danger" : "text-muted"}`}>{WHEN_LABEL[g.when]}</h3>
                <ol className="mt-3 space-y-3">
                  {g.steps.map((s) => {
                    const checked = done.has(s.id);
                    return (
                      <li key={s.id} className={`flex gap-4 rounded-sm border bg-[#fffdf8] p-4 ${g.when === "now" ? "border-danger/50" : "border-ink/15"}`}>
                        <input
                          type="checkbox"
                          id={`step-${s.id}`}
                          checked={checked}
                          onChange={() => toggleDone(s.id)}
                          className="mt-1 h-5 w-5 shrink-0 accent-[#2459a8]"
                        />
                        <div className={checked ? "opacity-55" : ""}>
                          <label htmlFor={`step-${s.id}`} className={`cursor-pointer font-semibold ${checked ? "line-through" : ""}`}>
                            {s.title}
                          </label>
                          <p className="mt-1 text-[0.95rem] leading-relaxed text-ink/75">{s.detail}</p>
                          {s.href && (
                            <a
                              href={s.href}
                              {...(s.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                              className="mt-2 inline-block font-semibold text-danger underline underline-offset-4"
                            >
                              {s.href.startsWith("tel:") ? "Call now" : `Open ${new URL(s.href).hostname}`}
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="complaint-heading" className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 id="complaint-heading" className="font-display text-2xl font-semibold">
            3. Your complaint, written for you
          </h2>
          <p className="mt-1 text-muted">Fill what you know. Paste the result into cybercrime.gov.in or an email to your bank.</p>
          <div className="mt-5 space-y-4">
            {field("name", "Your name", { autoComplete: "name", maxLength: 80 })}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("amount", "Amount lost (₹)", { inputMode: "decimal", maxLength: 20 })}
              {field("when", "Date and time", { placeholder: "5 Dec, 7:30 pm", maxLength: 60 })}
            </div>
            {field("reference", "Transaction ID / UTR", { maxLength: 60 })}
            {field("scammer", "Scammer's number, UPI ID or website", { maxLength: 160 })}
            <label className="block">
              <span className="text-sm font-semibold">What happened, in your words</span>
              <textarea
                value={form.story}
                onChange={(e) => setForm((f) => ({ ...f, story: e.target.value }))}
                rows={4}
                maxLength={1500}
                className="mt-1 w-full rounded-sm border border-ink/25 bg-white px-3 py-2 focus:border-ink focus:outline-none"
              />
            </label>
          </div>
        </div>
        <div className="relative">
          <pre className="h-full min-h-80 whitespace-pre-wrap rounded-sm border-2 border-ink bg-[#fffdf8] p-6 font-mono text-[0.85rem] leading-relaxed shadow-[6px_6px_0_#121a2e]" aria-label="Complaint draft">
            {complaint}
          </pre>
          <button
            type="button"
            onClick={copy}
            className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-sm bg-ink px-3 py-2 text-sm font-semibold text-brass-2"
          >
            <IconCopy /> {copied ? "Copied" : "Copy"}
          </button>
          <span className="sr-only" role="status" aria-live="polite">
            {copied ? "Complaint copied to clipboard" : ""}
          </span>
        </div>
      </section>
    </div>
  );
}

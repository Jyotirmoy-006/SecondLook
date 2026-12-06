"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LIMITS, type AnalysisResult, type AnalyzeRequest, type Language } from "@/lib/analysis/schema";
import { analyze, ApiError } from "@/lib/client/api";
import { prepareImage, type PreparedImage } from "@/lib/client/image";
import { SAMPLES } from "@/lib/client/samples";
import { IconArrow, IconLink, IconMessage, IconQr, IconUpload } from "./icons";
import { ResultView } from "./result-view";

type Mode = "text" | "url" | "image";

const MODES: { id: Mode; label: string; Icon: typeof IconMessage }[] = [
  { id: "text", label: "Message", Icon: IconMessage },
  { id: "url", label: "Link", Icon: IconLink },
  { id: "image", label: "Screenshot / QR", Icon: IconQr },
];

const LANGS: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी" },
  { id: "te", label: "తెలుగు" },
];

const STEPS = ["Hiding secret codes", "Reading patterns", "Inspecting links", "Asking Gemini", "Weighing evidence"];

/** The main checking form. `intro` is shown beside the form; results appear full-width below. */
export function Checker({ intro }: { intro: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [language, setLanguage] = useState<Language>("en");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const ids = { panel: useId(), lang: useId(), file: useId(), error: useId() };

  // Pre-fill from links like /?text=... (used by the Android app's "open on web").
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedText = params.get("text")?.slice(0, LIMITS.textChars);
    const sharedUrl = params.get("url")?.slice(0, LIMITS.urlChars);
    // Reading the query string once on mount is a deliberate sync from an external source.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (sharedText) setText(sharedText);
    else if (sharedUrl) {
      setMode("url");
      setUrl(sharedUrl);
    }
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const buildRequest = (): AnalyzeRequest | string => {
    if (mode === "text") return text.trim() ? { kind: "text", text: text.trim(), language } : "Paste the message you received.";
    if (mode === "url") return url.trim() ? { kind: "url", url: url.trim(), language } : "Paste the link you want to check.";
    if (!image) return "Choose a screenshot or QR code image.";
    if (image.qr) return { kind: "qr", payload: image.qr.slice(0, LIMITS.urlChars), language };
    return { kind: "image", image: { mimeType: image.mimeType, data: image.data }, language };
  };

  const run = async (req: AnalyzeRequest) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setResult(null);
    setStep(0);
    setLoading(true);
    try {
      const r = await analyze(req, controller.signal);
      setResult(r);
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        resultRef.current?.focus({ preventScroll: true });
      });
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const req = buildRequest();
    if (typeof req === "string") return setError(req);
    void run(req);
  };

  const onFile = async (file: File | undefined) => {
    setError(null);
    setImage(null);
    if (!file) return;
    try {
      setImage(await prepareImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    document.getElementById("check")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
      {intro}
      <div>
      <form
        onSubmit={submit}
        className="relative rounded-sm border-2 border-ink bg-[#fffdf8] shadow-[8px_8px_0_#121a2e]"
        aria-describedby={error ? ids.error : undefined}
      >
        <div role="tablist" aria-label="What do you want to check?" className="flex border-b-2 border-ink">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              id={`${ids.panel}-${m.id}`}
              aria-selected={mode === m.id}
              aria-controls={ids.panel}
              onClick={() => {
                setMode(m.id);
                setError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 px-3 py-3.5 text-sm font-semibold transition-colors sm:text-[0.95rem] ${
                mode === m.id ? "bg-ink text-brass-2" : "hover:bg-paper-2"
              } border-r-2 border-ink last:border-r-0`}
            >
              <m.Icon />
              {m.label}
            </button>
          ))}
        </div>

        <div id={ids.panel} role="tabpanel" aria-labelledby={`${ids.panel}-${mode}`} className="p-5 sm:p-6">
          {mode === "text" && (
            <>
              <label htmlFor="msg" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                Paste the SMS, WhatsApp message or email
              </label>
              <textarea
                id="msg"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={LIMITS.textChars}
                rows={6}
                placeholder="e.g. Your account will be blocked today. Update KYC at…"
                className="mt-2 w-full resize-y rounded-sm border border-ink/25 bg-[repeating-linear-gradient(transparent,transparent_31px,rgb(15_31_27/0.07)_32px)] bg-local px-3 py-[6px] text-[1.02rem] leading-8 placeholder:text-ink/35 focus:border-ink focus:outline-none"
              />
              <p className="mt-1 text-right font-mono text-[0.7rem] text-muted">
                {text.length}/{LIMITS.textChars} · OTPs and card numbers are hidden before sending
              </p>
            </>
          )}

          {mode === "url" && (
            <>
              <label htmlFor="url" className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                Paste the link. SecondLook never opens it in your browser
              </label>
              <input
                id="url"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                maxLength={LIMITS.urlChars}
                placeholder="bit.ly/… or https://…"
                className="mt-2 w-full rounded-sm border border-ink/25 bg-white px-3 py-3 font-mono text-[0.95rem] placeholder:text-ink/35 focus:border-ink focus:outline-none"
              />
            </>
          )}

          {mode === "image" && (
            <div>
              <label
                htmlFor={ids.file}
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-ink/30 bg-paper/50 px-4 py-8 text-center hover:border-ink"
              >
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local data: URL preview
                  <img src={image.previewUrl} alt="Selected screenshot preview" className="max-h-44 rounded-sm border border-ink/20" />
                ) : (
                  <IconUpload width={30} height={30} />
                )}
                <span className="font-semibold">{image ? "Choose a different image" : "Choose a screenshot or QR code"}</span>
                <span className="text-sm text-muted">
                  {image?.qr ? "QR code found. SecondLook will decode where it really leads." : "JPEG, PNG or WebP. It is shrunk on your device first."}
                </span>
              </label>
              <input
                id={ids.file}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor={ids.lang} className="text-sm text-muted">
                Explain in
              </label>
              <select
                id={ids.lang}
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="rounded-sm border border-ink/30 bg-white px-2 py-1.5 text-sm font-semibold"
              >
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="group inline-flex items-center gap-3 rounded-sm bg-ink px-6 py-3.5 font-semibold text-brass-2 transition-transform hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-80"
            >
              {loading ? STEPS[step] + "…" : "Check it"}
              <IconArrow className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {loading && (
            <div className="relative mt-4 h-1 overflow-hidden rounded bg-paper-3" aria-hidden="true">
              <div className="absolute inset-y-0 left-0 bg-brass transition-[width] duration-700" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
          )}

          <p className="sr-only" role="status" aria-live="polite">
            {loading ? "Checking…" : result ? `Result: ${result.verdict}, risk ${result.score} out of 100.` : ""}
          </p>

          {error && (
            <p id={ids.error} role="alert" className="mt-4 rounded-sm border-l-4 border-danger bg-danger-soft/60 px-3 py-2 text-sm font-medium">
              {error}
            </p>
          )}
        </div>
      </form>

      <div className="mt-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">Try a real-world example</p>
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setMode(s.kind);
                  if (s.kind === "text") setText(s.value);
                  else setUrl(s.value);
                  void run(s.kind === "text" ? { kind: "text", text: s.value, language } : { kind: "url", url: s.value, language });
                }}
                className="rounded-full border border-ink/30 bg-paper/70 px-3.5 py-1.5 text-sm hover:border-ink hover:bg-white"
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      </div>
      </div>

      <div ref={resultRef} tabIndex={-1} className="scroll-mt-6 outline-none" id="result">
        {result && (
          <div className="mt-16 animate-rise">
            <ResultView result={result} onReset={reset} />
          </div>
        )}
      </div>
    </>
  );
}

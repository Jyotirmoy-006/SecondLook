"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Language } from "../analysis/schema";

const BCP47: Record<Language, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN" };

const subscribe = () => () => {};
const supported = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Reads text aloud with the browser's built-in voices (free, on-device). */
export function useSpeech() {
  const isSupported = useSyncExternalStore(subscribe, supported, () => false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => {
    if (supported()) window.speechSynthesis.cancel();
  }, []);

  const stop = useCallback(() => {
    if (!supported()) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string, language: Language) => {
    if (!supported()) return false;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const lang = BCP47[language];
    utter.lang = lang;
    const voice = synth.getVoices().find((v) => v.lang === lang) ?? synth.getVoices().find((v) => v.lang.startsWith(language));
    if (voice) utter.voice = voice;
    utter.rate = 0.92;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utter);
    return Boolean(voice) || language === "en";
  }, []);

  return { isSupported, speaking, speak, stop };
}

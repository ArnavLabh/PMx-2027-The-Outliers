"use client";
import { useEffect, useRef, useState } from "react";
import { Microphone, Stop } from "@phosphor-icons/react";

// Speech-to-text with the browser's built-in recogniser (Chrome, Edge, Android, iOS Safari).
// Hidden where the browser has no recogniser.
export function VoiceInput({ lang = "en", onText, onFinal, onError }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef(null);
  const latest = useRef("");

  useEffect(() => {
    setSupported(typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    return () => rec.current?.abort?.();
  }, []);

  const start = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR();
    r.lang = lang === "hi" ? "hi-IN" : "en-IN";
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    latest.current = "";
    r.onresult = (e) => {
      const text = Array.from(e.results).map((x) => x[0].transcript).join(" ").trim();
      latest.current = text;
      onText?.(text);
    };
    r.onerror = (e) => {
      setListening(false);
      onError?.(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Allow microphone access in your browser to speak your goal." : e.error === "no-speech" ? "Didn't catch that. Try again." : "Voice input stopped. Try again.");
    };
    r.onend = () => {
      setListening(false);
      if (latest.current) onFinal?.(latest.current);
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
      onError?.(null);
    } catch {
      setListening(false);
    }
  };

  const stop = () => rec.current?.stop();

  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={listening ? stop : start}
      aria-label={listening ? "Stop listening" : "Speak your goal"}
      aria-pressed={listening}
      className={`press relative grid size-11 shrink-0 place-items-center rounded-full ${listening ? "bg-accent text-white" : "bg-accent-wash text-accent-strong hover:bg-accent-wash-2"}`}
    >
      {listening && <span className="absolute inset-0 animate-ping rounded-full bg-accent/30 motion-reduce:animate-none" aria-hidden />}
      {listening ? <Stop size={18} weight="fill" /> : <Microphone size={20} weight="fill" />}
    </button>
  );
}

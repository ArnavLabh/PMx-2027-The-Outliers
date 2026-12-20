"use client";
import { useEffect, useRef, useState } from "react";
import { Microphone, Stop } from "@phosphor-icons/react";

const RATE = 16000;
const MAX_SECONDS = 15;

// 16 kHz mono 16-bit WAV, small enough to send in one request.
function toWav(chunks, inRate) {
  const len = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(len);
  let o = 0;
  for (const c of chunks) { all.set(c, o); o += c.length; }
  const ratio = inRate / RATE;
  const out = new Int16Array(Math.floor(len / ratio));
  for (let i = 0; i < out.length; i++) {
    const s = Math.max(-1, Math.min(1, all[Math.floor(i * ratio)]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const buf = new ArrayBuffer(44 + out.length * 2);
  const v = new DataView(buf);
  const w = (p, s) => [...s].forEach((ch, i) => v.setUint8(p + i, ch.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + out.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, out.length * 2, true);
  new Int16Array(buf, 44).set(out);
  return buf;
}

const toBase64 = (buf) => {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

// Tap to talk, tap again to stop. The recording is transcribed on the server.
export function VoiceInput({ lang = "en", onFinal, onError }) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState("idle"); // idle | listening | working
  const [secs, setSecs] = useState(0);
  const rec = useRef(null);
  const finishRef = useRef(null);

  const stopAll = () => {
    const r = rec.current;
    if (!r) return null;
    clearInterval(r.timer);
    r.node.disconnect(); r.src.disconnect();
    r.stream.getTracks().forEach((t) => t.stop());
    r.ctx.close();
    rec.current = null;
    return r;
  };

  useEffect(() => {
    setSupported(typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && !!(window.AudioContext || window.webkitAudioContext));
    return () => { stopAll(); };
  }, []);

  const finish = async () => {
    const r = stopAll();
    if (!r) return;
    if (Date.now() - r.started < 700 || !r.chunks.length) { setState("idle"); onError?.("Speak for a moment longer, then tap stop."); return; }
    setState("working");
    try {
      const audio = toBase64(toWav(r.chunks, r.ctx.sampleRate));
      const res = await fetch("/api/transcribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ audio, lang }) });
      const data = await res.json();
      if (data.text) onFinal?.(data.text);
      else onError?.("Didn't catch that. Try again, or type your goal.");
    } catch {
      onError?.("Voice isn't available right now. Type your goal instead.");
    } finally {
      setState("idle");
    }
  };
  finishRef.current = finish;

  const start = async () => {
    onError?.(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      if (ctx.state === "suspended") await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const node = ctx.createScriptProcessor(4096, 1, 1);
      const chunks = [];
      node.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      src.connect(node); node.connect(ctx.destination);
      const started = Date.now();
      const timer = setInterval(() => {
        const s = Math.floor((Date.now() - started) / 1000);
        setSecs(s);
        if (s >= MAX_SECONDS) finishRef.current?.();
      }, 250);
      rec.current = { stream, ctx, src, node, chunks, timer, started };
      setSecs(0);
      setState("listening");
    } catch (e) {
      onError?.(e?.name === "NotAllowedError" ? "Allow microphone access in your browser to speak your goal." : "Couldn't reach a microphone on this device.");
    }
  };

  if (!supported) return null;
  const listening = state === "listening";
  return (
    <div className="flex items-center gap-2">
      {listening && <span className="num text-[12px] font-medium text-accent-strong" aria-live="polite">0:{String(secs).padStart(2, "0")}</span>}
      {state === "working" && <span className="text-[12px] text-mute" aria-live="polite">Listening back…</span>}
      <button
        type="button"
        onClick={listening ? finish : start}
        disabled={state === "working"}
        aria-label={listening ? "Stop and use what I said" : "Speak your goal"}
        aria-pressed={listening}
        className={`press relative grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-60 ${listening ? "bg-accent text-white" : "bg-accent-wash text-accent-strong hover:bg-accent-wash-2"}`}
      >
        {listening && <span className="absolute inset-0 animate-ping rounded-full bg-accent/30 motion-reduce:animate-none" aria-hidden />}
        {state === "working" ? <span className="size-4 animate-spin rounded-full border-2 border-accent-strong border-t-transparent" aria-hidden /> : listening ? <Stop size={18} weight="fill" /> : <Microphone size={20} weight="fill" />}
      </button>
    </div>
  );
}

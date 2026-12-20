"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "@phosphor-icons/react";

export function Button({ variant = "primary", className = "", loading = false, children, ...rest }) {
  const base = "press inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] px-5 text-[16px] font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40";
  const tone = {
    primary: "bg-accent text-white hover:bg-accent-hover",
    secondary: "bg-surface text-ink border border-line hover:border-line-2",
    tonal: "bg-accent-wash text-accent-strong hover:bg-accent-wash-2",
    ghost: "text-accent-strong hover:bg-accent-wash",
  }[variant];
  return (
    <button aria-busy={loading || undefined} className={`${base} ${tone} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Badge({ tone = "neutral", children, className = "" }) {
  const t = {
    neutral: "bg-paper-2 text-ink-2",
    good: "bg-accent-wash text-accent-strong",
    warn: "bg-warn-wash text-warn",
    blue: "bg-blue-wash text-blue-strong",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${t} ${className}`}>{children}</span>;
}

export function Field({ id, label, help, error, children, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[14px] text-mute">{label}</label>
      {children}
      {error ? <p role="alert" className="text-[12px] text-neg-strong">{error}</p> : help ? <p className="text-[12px] text-mute">{help}</p> : null}
    </div>
  );
}

export const inputCls =
  "h-12 w-full min-w-0 rounded-[var(--radius-control)] border border-line bg-surface px-3.5 text-[16px] font-medium text-ink outline-none transition-[border-color] duration-150 placeholder:font-normal placeholder:text-faint hover:border-line-2 focus-visible:border-accent focus-visible:outline-none aria-[invalid=true]:border-neg";

export function Toggle({ id, label, checked, onChange }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4">
      <label htmlFor={id} className="text-[16px] text-ink">{label}</label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`press relative h-6 w-11 shrink-0 rounded-full ${checked ? "bg-accent" : "bg-line-2"}`}
      >
        <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-[0_1px_2px_rgba(18,18,18,0.2)] transition-transform duration-200 ease-[var(--ease-out)] ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

export function Sheet({ open, onClose, title, children, labelledBy = "sheet-title" }) {
  const reduce = useReducedMotion();
  const panel = useRef(null);
  const prev = useRef(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const hidden = reduce ? { opacity: 0 } : wide ? { opacity: 0, transform: "scale(0.96)" } : { transform: "translateY(100%)" };
  const shown = reduce ? { opacity: 1 } : wide ? { opacity: 1, transform: "scale(1)" } : { transform: "translateY(0%)" };
  useEffect(() => {
    if (!open) return;
    prev.current = document.activeElement;
    const t = setTimeout(() => panel.current?.focus({ preventScroll: true }), 40);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; prev.current?.focus?.({ preventScroll: true }); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-40 flex items-end justify-center lg:items-center lg:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }}>
          <button aria-label="Close" className="absolute inset-0 bg-scrim" onClick={onClose} tabIndex={-1} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            tabIndex={-1}
            className="relative outline-none max-h-[90dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[24px] bg-surface px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:max-w-[520px] lg:rounded-[16px] lg:px-7 lg:pt-6 lg:pb-7"
            initial={hidden}
            animate={shown}
            exit={{ ...hidden, transition: { duration: wide ? 0.15 : 0.22, ease: [0.23, 1, 0.32, 1] } }}
            transition={{ duration: wide ? 0.22 : 0.36, ease: wide ? [0.23, 1, 0.32, 1] : [0.32, 0.72, 0, 1] }}
          >
            <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line-2 lg:hidden" aria-hidden />
            <div className="mb-3 flex items-start justify-between gap-3">
              {title ? <h2 id={labelledBy} className="text-[20px] leading-tight font-medium text-ink">{title}</h2> : <span />}
              <button onClick={onClose} aria-label="Close" className="press -mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-paper-2">
                <X size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast({ toast, onUndo, onDone }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 4200);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 mx-auto flex max-w-[480px] justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="pointer-events-auto flex w-full items-center justify-between gap-4 rounded-[var(--radius-control)] bg-ink px-4 py-3 text-[14px] text-white"
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: "translateY(16px)" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
          >
            <span>{toast.text}</span>
            {toast.undo && (
              <button onClick={onUndo} className="press -my-1 min-h-10 rounded px-2 font-medium text-accent-soft uppercase">
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Animated rupee count-up for headline numbers
export function CountUp({ value, format, duration = 0.9, className = "" }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) { el.textContent = format(value); from.current = value; return; }
    const start = performance.now(), a = from.current, b = value;
    let raf;
    const tick = (t) => {
      const k = Math.min(1, (t - start) / (duration * 1000));
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = format(a + (b - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, format, duration, reduce]);
  return <span ref={ref} className={`num ${className}`}>{format(value)}</span>;
}

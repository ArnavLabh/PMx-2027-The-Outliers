"use client";
import { memo, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Motorcycle, WarningCircle, CheckCircle, TrendDown } from "@phosphor-icons/react";

const STATES = [
  { tone: "warn", label: "₹9,622 short on ₹3,000 a month", fill: 0.93 },
  { tone: "good", label: "On track with ₹3,400 a month", fill: 1 },
];

const EVENTS = [
  { k: "Month 18 · Markets fell 15%", v: "Hold. No top-up needed" },
  { k: "Month 12 · Bike up 10%", v: "Save ₹3,900 from month 13" },
  { k: "Month 9 · GST cut on bikes", v: "Move to debt, save ₹2,500" },
];

function GoalPreviewInner() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [e, setE] = useState(0);
  useEffect(() => {
    if (reduce) { setI(1); return; }
    const a = setInterval(() => setI((x) => (x + 1) % 2), 3200);
    const b = setInterval(() => setE((x) => (x + 1) % EVENTS.length), 2600);
    return () => { clearInterval(a); clearInterval(b); };
  }, [reduce]);
  const s = STATES[i];
  return (
    <div className="relative mx-auto w-full max-w-[360px]" aria-hidden>
      <motion.div
        className="rounded-[16px] border border-line bg-surface p-5 shadow-[0_24px_48px_-24px_rgba(18,18,18,0.18)]"
        initial={{ opacity: 0, transform: "translateY(16px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-accent-wash text-accent-strong"><Motorcycle size={22} /></span>
          <div className="flex flex-col">
            <span className="text-[16px] font-medium text-ink">Bike</span>
            <span className="text-[12px] text-mute">in 24 months</span>
          </div>
          <span className="num ml-auto text-[18px] font-medium text-ink">₹1,32,300</span>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-paper-3">
          <motion.div
            className={`h-full w-full rounded-full ${s.tone === "good" ? "bg-accent" : "bg-warn-fill"}`}
            style={{ transformOrigin: "left" }}
            animate={{ transform: `scaleX(${s.fill})` }}
            transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[12px] text-mute"><span>Today ₹40,000</span><span>Month 24</span></div>
        <div className="mt-4 h-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={i}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium ${s.tone === "good" ? "bg-accent-wash text-accent-strong" : "bg-warn-wash text-warn"}`}
              initial={{ opacity: 0, transform: "translateY(6px)", filter: "blur(2px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-6px)", filter: "blur(2px)" }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            >
              {s.tone === "good" ? <CheckCircle size={15} weight="fill" /> : <WarningCircle size={15} weight="fill" />}
              {s.label}
            </motion.span>
          </AnimatePresence>
        </div>
      </motion.div>

      <motion.div
        className="absolute -right-2 -bottom-10 w-[250px] rounded-[12px] border border-line bg-surface p-3.5 shadow-[0_16px_32px_-16px_rgba(18,18,18,0.2)] sm:-right-10"
        initial={{ opacity: 0, transform: "translateY(12px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ duration: 0.6, delay: 0.25, ease: [0.23, 1, 0.32, 1] }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={e} className="flex items-start gap-2.5"
            initial={{ opacity: 0, transform: "translateY(6px)" }} animate={{ opacity: 1, transform: "translateY(0px)" }} exit={{ opacity: 0, transform: "translateY(-6px)" }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-wash text-blue"><TrendDown size={16} /></span>
            <span className="flex flex-col">
              <span className="text-[12px] text-mute">{EVENTS[e].k}</span>
              <span className="text-[14px] font-medium text-ink">{EVENTS[e].v}</span>
            </span>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export const GoalPreview = memo(GoalPreviewInner);

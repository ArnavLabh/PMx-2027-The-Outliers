"use client";
import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { inr } from "@/lib/format";

const TONE = { accent: "#04b488", muted: "#babbbc", blue: "#5367ff", neg: "#ed5533" };

// Balance-by-month chart with a drawn line and soft area, Groww style.
export function PathChart({ series, start, target, height = 176, label, lang = "en" }) {
  const L = lang === "hi" ? { t: "लक्ष्य", now: "आज", m: "महीना" } : { t: "Target", now: "Today", m: "Month" };
  const reduce = useReducedMotion();
  const gid = useId().replace(/:/g, "");
  const W = 340, H = height, padL = 4, padR = 4, padT = 28, padB = 24;
  const all = series.flatMap((s) => s.values).concat([start, target]);
  const lo = Math.min(...all) * 0.9, hi = Math.max(...all) * 1.03;
  const n = series[0].values.length;
  const x = (i) => padL + (i / n) * (W - padL - padR);
  const y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const pts = (vals) => [start, ...vals].map((v, i) => [x(i), y(v)]);
  const line = (vals) => pts(vals).map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
  const area = (vals) => `${line(vals)} L${x(n).toFixed(1)},${H - padB} L${x(0).toFixed(1)},${H - padB} Z`;
  const main = series[series.length - 1];
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={label}>
        <defs>
          <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={TONE[main.tone]} stopOpacity="0.22" />
            <stop offset="100%" stopColor={TONE[main.tone]} stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} stroke="#e7e8e9" />
        <motion.path
          key={"a" + main.values[n - 1]}
          d={area(main.values)}
          fill={`url(#g${gid})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.35 }}
        />
        <line x1={padL} x2={W - padR} y1={y(target)} y2={y(target)} stroke="#353839" strokeWidth="1" strokeDasharray="3 4" />
        <text x={W - padR} y={y(target) - 8} textAnchor="end" fontSize="11" fill="#626465" fontWeight="535">
          {L.t} {inr(target)}
        </text>
        {series.map((s, i) => (
          <motion.path
            key={i + ":" + s.values[n - 1]}
            d={line(s.values)}
            fill="none"
            stroke={TONE[s.tone]}
            strokeWidth={i === series.length - 1 ? 2.5 : 2}
            strokeDasharray={s.dashed ? "5 5" : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1], delay: i * 0.15 }}
          />
        ))}
        {series.map((s, i) => (
          <motion.circle
            key={"e" + i + s.values[n - 1]}
            cx={x(n)}
            cy={y(s.values[n - 1])}
            r="4"
            fill="#fff"
            stroke={TONE[s.tone]}
            strokeWidth="2.5"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 + i * 0.15, duration: 0.25 }}
          />
        ))}
        <text x={padL} y={H - 6} fontSize="11" fill="#7f8283">{L.now}</text>
        <text x={W - padR} y={H - 6} fontSize="11" fill="#7f8283" textAnchor="end">{L.m} {n}</text>
      </svg>
      {series.length > 1 && (
        <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
          {series.map((s, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded-full" style={{ background: TONE[s.tone] }} />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}

// Each month's split between debt fund and equity, revealed left to right.
export function GlideBars({ rows, label, lang = "en" }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="flex h-16 items-end gap-[3px]" role="img" aria-label={label}>
        {rows.map((r, i) => (
          <motion.div
            key={r.m}
            className="relative h-full flex-1 overflow-hidden rounded-[3px] bg-accent"
            initial={{ transform: "scaleY(0.2)", opacity: 0 }}
            animate={{ transform: "scaleY(1)", opacity: 1 }}
            style={{ transformOrigin: "bottom" }}
            transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1], delay: i * 0.025 }}
          >
            <div className="absolute inset-x-0 top-0 bg-blue" style={{ height: `${r.w * 100}%` }} />
          </motion.div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-mute">
        <span>{lang === "hi" ? "महीना 1" : "Month 1"}</span>
        <span>{lang === "hi" ? `महीना ${rows.length}` : `Month ${rows.length}`}</span>
      </div>
    </div>
  );
}

// Where each option lands against the target: bars grow to balance / target.
export function GapBars({ rows, target, lang = "en" }) {
  const reduce = useReducedMotion();
  const max = Math.max(target, ...rows.map((r) => r.value)) * 1.02;
  return (
    <div className="flex flex-col gap-4" role="list">
      {rows.map((r, i) => {
        const w = r.value / max;
        const ok = r.value >= target;
        return (
          <div key={r.label} role="listitem" className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="text-ink-2">{r.label}</span>
              <span className={`num font-medium ${ok ? "text-accent-strong" : "text-ink"}`}>{inr(r.value)}</span>
            </div>
            <div className="relative h-2.5 rounded-full bg-paper-3">
              <motion.div
                className={`absolute inset-y-0 left-0 w-full rounded-full ${ok ? "bg-accent" : r.tone === "neg" ? "bg-neg" : "bg-faint"}`}
                style={{ transformOrigin: "left" }}
                initial={{ transform: "scaleX(0)" }}
                animate={{ transform: `scaleX(${w})` }}
                transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1], delay: 0.1 + i * 0.08 }}
              />
              <span className="absolute -top-1 bottom-[-4px] w-0.5 rounded-full bg-ink" style={{ left: `${(target / max) * 100}%` }} aria-hidden />
            </div>
          </div>
        );
      })}
      <p className="flex items-center gap-2 text-[12px] text-mute"><span className="inline-block h-3 w-0.5 rounded-full bg-ink" />{lang === "hi" ? "लक्ष्य" : "Target"} {inr(target)}</p>
    </div>
  );
}

// Circular progress ring for saved vs target.
export function ProgressRing({ value, size = 112, stroke = 10, children }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eff0f1" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#04b488" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, value)) }}
          transition={{ duration: 1, ease: [0.23, 1, 0.32, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

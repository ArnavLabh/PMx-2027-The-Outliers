"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  CheckCircle, WarningCircle, TrendUp, TrendDown, Tag, Bank, Receipt, Briefcase, Coins,
  CaretRight, ShieldCheck, Clock, Scissors, PlusCircle, CreditCard, ArrowUp, ArrowUpRight } from "@phosphor-icons/react";
import { Button, Badge, Field, inputCls, Toggle, CountUp } from "./ui";
import { PathChart, GlideBars, GapBars, ProgressRing } from "./PathChart";
import { inr, pct, priceTrend } from "@/lib/format";
import { momentLabel, momentWhen, describeGlide } from "@/lib/copy";
import { MOMENT_KEYS } from "@/lib/engine";
import { VoiceInput } from "./VoiceInput";

const ICON = { rally: TrendUp, dip: TrendDown, inflation: Tag, rateCut: Bank, gst: Receipt, jobLoss: Briefcase, raise: Coins };

function Reveal({ children, i = 0, className = "", as = "div" }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={{ opacity: 0, transform: "translateY(10px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1], delay: i * 0.06 }}
    >
      {children}
    </M>
  );
}

function H2({ children }) {
  return <h2 className="text-[24px] leading-[1.25] font-medium text-ink">{children}</h2>;
}
function SubHead({ children }) {
  return <h3 className="text-[18px] leading-snug font-medium text-ink">{children}</h3>;
}

/* ---------------- Price change ---------------- */
function PriceChange({ p, setP, error }) {
  const usual = p.usualInflation ?? 0.05;
  const derived = p.inflation === 0 ? "same" : p.inflation === usual ? "usual" : "own";
  const [mode, setMode] = useState(derived);
  useEffect(() => { if (derived !== "own") setMode(derived); }, [derived]);
  const pick = (m) => {
    setMode(m);
    if (m === "same") setP({ ...p, inflation: 0 });
    if (m === "usual") setP({ ...p, inflation: usual });
  };
  const opts = [["same", "Same price"], ["usual", `Usual rise · ${Math.round(usual * 1000) / 10}%`], ["own", "My own"]];
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[13px] text-ink-2">Will it cost more by then?</legend>
      <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-paper-2 p-1">
        {opts.map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => pick(k)}
            className={`press min-h-10 rounded-[6px] px-2 text-[13px] font-medium ${mode === k ? "bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-ink-2 hover:text-ink"}`}>{l}</button>
        ))}
      </div>
      {mode === "own" && (
        <Field id="infl" label="Change a year (%)" error={error}>
          <input id="infl" inputMode="decimal" type="number" step="0.5" min={-10} max={15} className={`${inputCls} num`} autoFocus
            value={p.inflation === "" ? "" : Math.round(p.inflation * 1000) / 10}
            onChange={(e) => setP({ ...p, inflation: e.target.value === "" || e.target.value === "-" ? "" : Number(e.target.value) / 100 })} />
        </Field>
      )}
      <p className="text-[12px] leading-relaxed text-mute">
        {mode === "same" ? "We'll plan for today's price." : mode === "usual" ? `What ${String(p.item || "this").toLowerCase()} prices usually do in a year. You can change it.` : "Use a minus if you expect the price to fall."}
      </p>
    </fieldset>
  );
}

/* ---------------- 1 · Goal ---------------- */
export function GoalStep({ p, setP, goalText, setGoalText, onRead, reading, readSource, errors, lang }) {
  const [voiceErr, setVoiceErr] = useState(null);
  const num = (k) => (e) => setP({ ...p, [k]: e.target.value === "" ? "" : Number(e.target.value) });
  return (
    <div className="flex flex-col gap-8">
      <Reveal className="flex flex-col gap-2">
        <H2>What are you saving for?</H2>
        <p className="text-[16px] leading-relaxed text-mute">Say it the way you'd tell a friend, in English or Hindi.</p>
      </Reveal>
      <Reveal i={1} className="flex flex-col gap-3">
        <label htmlFor="goal-text" className="sr-only">Your goal in your own words</label>
        <div className="relative">
          <textarea
            id="goal-text"
            rows={3}
            value={goalText}
            onChange={(e) => setGoalText(e.target.value)}
            className={`${inputCls} h-auto resize-none py-3 pr-16 leading-relaxed`}
            placeholder="A laptop for about ₹70,000 by December 2027"
          />
          <div className="absolute right-2 bottom-2">
            <VoiceInput lang={lang} onFinal={(t) => { setGoalText(t); onRead(t); }} onError={setVoiceErr} />
          </div>
        </div>
        {voiceErr && <p role="alert" className="text-[12px] text-neg-strong">{voiceErr}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="tonal" onClick={() => onRead()} disabled={reading || !goalText.trim()} loading={reading}>
            {reading ? "Reading…" : "Read my goal"}
          </Button>
          {readSource && !reading && <Badge tone={errors.priceToday || errors.months ? "warn" : "good"}><CheckCircle size={14} weight="fill" />{errors.priceToday || errors.months ? "Add what's missing below" : "Filled below, check it"}</Badge>}
        </div>
      </Reveal>

      <Reveal i={2} className="flex flex-col gap-4">
        <SubHead>Your goal</SubHead>
        {reading ? (
          <div className="grid grid-cols-2 gap-4" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2"><div className="skeleton h-4 w-20 rounded" /><div className="skeleton h-12 rounded-[var(--radius-control)]" /></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            <Field id="item" label="Goal" className="col-span-2">
              <input id="item" className={inputCls} value={p.item} onChange={(e) => setP({ ...p, item: e.target.value })} />
            </Field>
            <Field id="price" label="Price today (₹)" error={errors.priceToday}>
              <input id="price" inputMode="numeric" type="number" className={`${inputCls} num`} value={p.priceToday} onChange={num("priceToday")} aria-invalid={!!errors.priceToday} />
            </Field>
            <Field id="months" label="Months away" error={errors.months}>
              <input id="months" inputMode="numeric" type="number" min={6} max={36} className={`${inputCls} num`} value={p.months} onChange={num("months")} aria-invalid={!!errors.months} />
            </Field>
          </div>
        )}
        {!reading && <PriceChange p={p} setP={setP} error={errors.inflation} />}
      </Reveal>

      <Reveal i={3} className="flex flex-col gap-4">
        <SubHead>Your money</SubHead>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <Field id="sav" label="Saved for this (₹)" error={errors.savings}>
            <input id="sav" inputMode="numeric" type="number" className={`${inputCls} num`} value={p.savings} onChange={num("savings")} />
          </Field>
          <Field id="cap" label="Can save monthly (₹)" error={errors.capacity}>
            <input id="cap" inputMode="numeric" type="number" className={`${inputCls} num`} value={p.capacity} onChange={num("capacity")} />
          </Field>
          <Field id="inc" label="Monthly take-home (₹)" error={errors.income}>
            <input id="inc" inputMode="numeric" type="number" className={`${inputCls} num`} value={p.income} onChange={num("income")} />
          </Field>
        </div>
        <div className="divide-y divide-line">
          <Toggle id="ef" label="I have a separate emergency fund" checked={p.hasEmergencyFund} onChange={(v) => setP({ ...p, hasEmergencyFund: v })} />
          <Toggle id="vi" label="My pay changes month to month" checked={p.variableIncome} onChange={(v) => setP({ ...p, variableIncome: v })} />
        </div>
      </Reveal>
    </div>
  );
}

/* ---------------- 2 · Reality check ---------------- */
function Option({ checked, onSelect, disabled, title, tag, sub, reason }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={`press w-full rounded-[var(--radius-card)] border p-4 text-left transition-colors ${checked ? "border-accent bg-accent-wash" : "border-line bg-surface hover:border-line-2"} disabled:opacity-50`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${checked ? "border-accent" : "border-line-2"}`} aria-hidden>
          {checked && <motion.span layoutId="radio-dot" className="size-2.5 rounded-full bg-accent" />}
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-[16px] font-medium text-ink">{title}{tag}</span>
          <span className="text-[14px] leading-relaxed text-ink-2">{sub}</span>
          {disabled && reason && <span className="text-[12px] text-neg-strong">{reason}</span>}
        </span>
      </div>
    </button>
  );
}

function Lever({ icon: Icon, title, sub }) {
  return (
    <li className="flex items-start gap-3 py-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper-2 text-ink-2"><Icon size={18} /></span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[16px] font-medium text-ink">{title}</span>
        <span className="text-[14px] leading-relaxed text-mute">{sub}</span>
      </span>
    </li>
  );
}

export function CheckStep({ p, sp, choice, setChoice }) {
  const short = !sp.reachableWithoutEquity;
  const extra = sp.safeC - p.capacity;
  const emi = sp.emi[1];
  const bars = [
    { label: `Savings account at ${inr(p.capacity)}`, value: sp.savingsOnly.end },
    { label: `Debt fund at ${inr(p.capacity)}`, value: sp.debtOnly.end },
    { label: `All equity at ${inr(p.capacity)}, good years`, value: sp.friend.end },
    { label: "All equity, with one bad dip", value: sp.friendDip.end, tone: "neg" },
    { label: `Debt fund at ${inr(sp.safeC)}`, value: sp.safe.end },
  ];
  return (
    <div className="flex flex-col gap-8">
      <Reveal className="flex flex-col gap-1">
        <p className="text-[14px] text-mute">Your {String(p.item).toLowerCase()} will cost</p>
        <CountUp value={sp.target} format={inr} className="text-[36px] leading-tight font-medium text-ink" />
        <p className="text-[14px] text-mute">in {p.months} months · {inr(p.priceToday)} today, {priceTrend(p.inflation)}</p>
      </Reveal>

      <Reveal i={1}>
        <div className={`flex gap-3 rounded-[var(--radius-card)] p-4 ${short ? "bg-warn-wash" : "bg-accent-wash"}`}>
          {short ? <WarningCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-warn-fill" /> : <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-accent" />}
          <div className="flex flex-col gap-1">
            <p className="text-[16px] font-medium text-ink">{short ? `Not on ${inr(p.capacity)} a month in safe options` : "Yes, safe options get you there"}</p>
            <p className="text-[14px] leading-relaxed text-ink-2">
              {short
                ? `You'd reach ${inr(sp.debtOnly.end)}, ${inr(sp.debtOnly.gap)} short. To make it on ${inr(p.capacity)} you'd need ${(sp.requiredReturn * 100).toFixed(1)}% a year, more than equity's long-run 12.4%.`
                : `A debt fund gets you to ${inr(sp.debtOnly.end)}, ${inr(-sp.debtOnly.gap)} to spare.`}
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal i={2} className="flex flex-col gap-4">
        <SubHead>Where each choice lands in {p.months} months</SubHead>
        <GapBars rows={bars} target={sp.target} />
      </Reveal>

      <Reveal i={3} className="flex flex-col gap-3">
        <SubHead>Pick your plan</SubHead>
        <div role="radiogroup" aria-label="Choose a plan" className="flex flex-col gap-3">
          <Option
            checked={choice === "safe"}
            onSelect={() => setChoice("safe")}
            title={`${inr(sp.safeC)} a month`}
            tag={<Badge tone="good"><ShieldCheck size={13} weight="fill" />Recommended</Badge>}
            sub={`${extra > 0 ? `${inr(extra)} more than now · ` : ""}All in a debt fund, no market risk. You end at ${inr(sp.safe.end)}.`}
          />
          <Option
            checked={choice === "balanced"}
            onSelect={() => setChoice("balanced")}
            disabled={!sp.equityAllowed}
            reason={!p.hasEmergencyFund ? "Needs a separate emergency fund first." : sp.balanced.rows[0].w === 0 ? "Your date is too close for any equity." : "A bad year would cost more than you could top up."}
            title={`${inr(sp.balC)} a month, with some equity`}
            tag={<Badge tone="blue">Balanced</Badge>}
            sub={`Up to ${Math.round(sp.balanced.rows[0].w * 100)}% in equity, down to none in the last 6 months. ${sp.safeC - sp.balC >= 100 ? `Saves you ${inr(sp.safeC - sp.balC)} a month` : "Saves you nothing at this date"}, but a bad year could leave you ${inr(sp.badGap)} short.`}
          />
        </div>
      </Reveal>

      <Reveal i={4}>
        <SubHead>Other ways to close the gap</SubHead>
        <ul className="mt-1 divide-y divide-line">
          {sp.levers.month && sp.levers.month > p.months && <Lever icon={Clock} title={`Wait ${sp.levers.month - p.months} more months`} sub={`You'd get there by month ${sp.levers.month} on ${inr(p.capacity)} a month.`} />}
          {short && <Lever icon={Scissors} title={`Pick one up to ${inr(sp.levers.maxPrice)}`} sub="Same date, same monthly amount." />}
          {short && <Lever icon={PlusCircle} title={`Add ${inr(sp.levers.topUpNow)} once`} sub="Then keep saving what you save today." />}
          <Lever icon={CreditCard} title="Buy now on EMI" sub={`About ${inr(emi.emi)} a month at 17%. You'd pay ${inr(emi.extra)} more, but get it ${p.months} months sooner.`} />
        </ul>
      </Reveal>
    </div>
  );
}

/* ---------------- 3 · Plan ---------------- */
export function PlanStep({ p, sp, plan, monthly }) {
  const sim = plan === "balanced" ? sp.balanced : sp.safe;
  const share = p.savings / sp.target;
  const eqNow = sim.rows[0].w;
  return (
    <div className="flex flex-col gap-8">
      <Reveal className="flex items-center gap-5">
        <ProgressRing value={share}>
          <span className="flex flex-col items-center leading-none">
            <span className="num text-[22px] font-medium text-ink">{Math.round(share * 100)}%</span>
            <span className="mt-1 text-[11px] text-mute">saved</span>
          </span>
        </ProgressRing>
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-[14px] text-mute">{p.item} · {plan === "balanced" ? "Balanced" : "Safe"} plan</p>
          <p className="num text-[22px] leading-tight font-medium text-ink">{inr(p.savings)}<span className="text-[15px] text-mute"> of {inr(sp.target)}</span></p>
          <Badge tone="good" className="w-fit"><CheckCircle size={13} weight="fill" />On track</Badge>
        </div>
      </Reveal>

      <Reveal i={1} className="grid grid-cols-2 divide-x divide-line rounded-[var(--radius-card)] border border-line">
        <div className="flex flex-col gap-0.5 p-4">
          <span className="text-[12px] text-mute">Every month</span>
          <span className="num text-[18px] font-medium text-ink">{inr(monthly)}</span>
        </div>
        <div className="flex flex-col gap-0.5 p-4">
          <span className="text-[12px] text-mute">You end at</span>
          <span className="num text-[18px] font-medium text-accent-strong">{inr(sim.end)}</span>
        </div>
      </Reveal>

      <Reveal i={2} className="flex flex-col gap-3">
        <SubHead>Your path to the goal</SubHead>
        <PathChart series={[{ values: sim.rows.map((r) => r.bal), tone: "accent", label: "Your plan" }]} start={p.savings} target={sp.target}
          label={`Projected balance rises from ${inr(p.savings)} to ${inr(sim.end)} by month ${p.months}, target ${inr(sp.target)}.`} />
      </Reveal>

      <Reveal i={3} className="flex flex-col gap-4">
        <SubHead>Where your money sits</SubHead>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col items-start gap-1.5 rounded-[var(--radius-card)] bg-accent-wash p-4">
            <img src="/groww/mutual-funds.webp" alt="" className="mb-1 h-14 w-auto" />
            <span className="text-[14px] text-ink-2">Debt fund</span>
            <span className="num text-[20px] font-medium text-ink">{Math.round((1 - eqNow) * 100)}%</span>
          </div>
          <div className="flex flex-col items-start gap-1.5 rounded-[var(--radius-card)] bg-blue-wash p-4">
            <img src="/groww/stocks.webp" alt="" className="mb-1 h-14 w-auto" />
            <span className="text-[14px] text-ink-2">Equity</span>
            <span className="num text-[20px] font-medium text-ink">{Math.round(eqNow * 100)}%</span>
          </div>
        </div>
        <GlideBars rows={sim.rows} label={describeGlide(sim.rows)} />
        <div className="flex flex-wrap gap-4 text-[12px] text-ink-2">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" />Debt fund</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-blue" />Equity</span>
        </div>
        <p className="text-[14px] leading-relaxed text-mute">
          {describeGlide(sim.rows)}
        </p>
      </Reveal>
    </div>
  );
}

/* ---------------- 4 · Moments ---------------- */
export function MomentsStep({ p, lang, done, onOpen, history, onUndo, askProps, monthly, plan }) {
  return (
    <div className="flex flex-col gap-8">
      <Reveal className="flex flex-col gap-2">
        <H2>When life tests the plan</H2>
        <p className="text-[16px] leading-relaxed text-mute">Pick an event. We'll show what changes and ask before anything moves.</p>
      </Reveal>
      {(
        <ul className="flex flex-col">
          {MOMENT_KEYS.map((k, i) => {
            const Icon = ICON[k];
            return (
              <Reveal as="li" key={k} i={i + 1} className="border-b border-line">
                <button onClick={() => onOpen(k)} className="press flex min-h-16 w-full items-center gap-4 py-3 text-left">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-wash text-accent-strong"><Icon size={20} /></span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span lang={lang} className="text-[16px] font-medium text-ink">{momentLabel(k, p.item, lang)}</span>
                    <span className="text-[12px] text-mute">{momentWhen(k, p.months, lang)}</span>
                  </span>
                  {done[k] && <Badge tone="good"><CheckCircle size={13} weight="fill" />{done[k]}</Badge>}
                  <CaretRight size={18} className="shrink-0 text-faint" />
                </button>
              </Reveal>
            );
          })}
        </ul>
      )}

      {history.length > 0 && (
        <div className="flex flex-col gap-2">
          <SubHead>You approved</SubHead>
          <ul className="flex flex-col divide-y divide-line">
            {history.map((h, i) => (
              <li key={h.id} className="flex min-h-12 items-center justify-between gap-3 text-[14px]">
                <span className="text-ink-2"><span lang={lang}>{h.label}</span> · <span className="num font-medium text-ink">{h.text}</span></span>
                {i === 0 && <button onClick={onUndo} className="press min-h-10 rounded px-2 text-[14px] font-medium text-accent-strong">Undo</button>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <AskBox {...askProps} lang={lang} item={p.item} />

      <StartOnGroww monthly={monthly} plan={plan} item={p.item} lang={lang} />
    </div>
  );
}

export const GROWW_SIGNUP = "https://groww.in/login";
export const GROWW_DEBT_FUNDS = "https://groww.in/mutual-funds/category/best-debt-mutual-funds";

export function StartOnGroww({ monthly, item, lang }) {
  const H = lang === "hi";
  return (
    <section id="start-on-groww" aria-labelledby="start-h" className="flex flex-col gap-5 overflow-hidden rounded-[var(--radius-card)] bg-accent-wash p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <img src="/groww/mutual-funds.webp" alt="" className="size-14 shrink-0" />
        <div className="flex flex-col gap-1">
          <h3 id="start-h" lang={lang} className="text-[20px] leading-tight font-medium text-ink">{H ? "इस प्लान को Groww पर शुरू करें" : "Start this plan on Groww"}</h3>
          <p lang={lang} className="text-[14px] leading-relaxed text-ink-2">
            {H ? `${inr(monthly)} महीने की SIP से आपका ${item} लक्ष्य शुरू होता है। खाता खोलना मुफ़्त और पेपरलेस है।` : `Your ${String(item).toLowerCase()} starts with a ${inr(monthly)} monthly SIP. Opening an account is free and paperless.`}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <a href={GROWW_SIGNUP} target="_blank" rel="noopener noreferrer" className="press inline-flex h-12 items-center sm:flex-1 justify-center gap-2 rounded-[var(--radius-control)] bg-accent px-5 text-[16px] font-medium text-white hover:bg-accent-hover">
          {H ? "मुफ़्त खाता खोलें" : "Open a free account"}<ArrowUpRight size={18} />
        </a>
        <a href={GROWW_DEBT_FUNDS} target="_blank" rel="noopener noreferrer" className="press inline-flex h-12 items-center sm:flex-1 justify-center gap-2 rounded-[var(--radius-control)] border border-accent/40 bg-surface px-5 text-[16px] font-medium text-accent-strong hover:border-accent">
          {H ? "Groww पर हूँ, SIP शुरू करें" : "I use Groww, start SIP"}<ArrowUpRight size={18} />
        </a>
      </div>
    </section>
  );
}

export function AskBox({ lang, onAsk, answer, asking, item = "goal" }) {
  const [q, setQ] = useState("");
  const chips = lang === "hi"
    ? ["सारा पैसा इक्विटी में डाल दूँ?", `${item} अभी ले लूँ?`, "बाज़ार गिरा तो?"]
    : ["Move everything to equity?", `Buy the ${String(item).toLowerCase()} now instead?`, "What if markets crash?"];
  const send = (text) => { const t = (text ?? q).trim(); if (t) { onAsk(t); setQ(""); } };
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-card)] bg-paper-2 p-4" aria-labelledby="ask-h">
      <h3 id="ask-h" className="text-[18px] font-medium">Ask about your plan</h3>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button key={c} lang={lang} onClick={() => send(c)} disabled={asking} className="press min-h-9 rounded-full border border-line bg-surface px-3.5 text-[14px] text-ink hover:border-accent disabled:opacity-50">{c}</button>
        ))}
      </div>
      <form className="relative" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label htmlFor="ask" className="sr-only">Your question</label>
        <input id="ask" value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === "hi" ? "अपना सवाल लिखें" : "Type your question"} className={`${inputCls} pr-14`} maxLength={280} />
        <button type="submit" disabled={asking || !q.trim()} aria-label="Ask" className="press absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-[6px] bg-accent text-white disabled:opacity-40">
          <ArrowUp size={18} weight="bold" />
        </button>
      </form>
      {asking && <div className="flex flex-col gap-2" aria-hidden><div className="skeleton h-4 w-full rounded" /><div className="skeleton h-4 w-4/5 rounded" /></div>}
      {answer && !asking && (
        <Reveal className="flex flex-col gap-2">
          <p className="text-[12px] text-mute">{answer.q}</p>
          <p lang={answer.lang} aria-live="polite" className="text-[16px] leading-relaxed text-ink">{answer.text}</p>
        </Reveal>
      )}
    </section>
  );
}

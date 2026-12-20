"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { DEFAULTS, startingPlan, runMoment, MOMENT_KEYS } from "@/lib/engine";
import { parseGoalRules } from "@/lib/parseGoal";
import { MOMENT_META } from "@/lib/copy";
import { inr } from "@/lib/format";
import { Button, Sheet, Toast } from "@/components/ui";
import { GoalStep, CheckStep, PlanStep, MomentsStep } from "@/components/Steps";
import { MomentSheet } from "@/components/MomentSheet";

const STEPS = ["goal", "check", "plan", "moments"];
const TITLES = ["Your goal", "Will you make it?", "Your plan", "Stay on track"];
const DEFAULT_TEXT = "I want a bike that costs about ₹1.2 lakh, in 2 years";

function validate(p) {
  const e = {};
  if (!(p.priceToday >= 1000)) e.priceToday = "Enter at least ₹1,000";
  if (!(p.months >= 6 && p.months <= 36)) e.months = "Between 6 and 36";
  if (!(p.savings >= 0)) e.savings = "Enter 0 if none yet";
  if (!(p.capacity >= 0)) e.capacity = "Enter an amount";
  if (!(p.income > 0)) e.income = "Enter your pay";
  if (!(p.inflation >= 0 && p.inflation <= 0.15)) e.inflation = "0% to 15%";
  return e;
}

export default function PlanFlow() {
  const reduce = useReducedMotion();
  const [p, setP] = useState(DEFAULTS);
  const [goalText, setGoalText] = useState(DEFAULT_TEXT);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [choice, setChoice] = useState("safe");
  const [plan, setPlan] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [lang, setLang] = useState("en");
  const [momentKey, setMomentKey] = useState(null);
  const [done, setDone] = useState({});
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);
  const [reading, setReading] = useState(false);
  const [readSource, setReadSource] = useState(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [asking, setAsking] = useState(false);
  const top = useRef(null);
  const inited = useRef(false);
  const [ready, setReady] = useState(false);

  const errors = useMemo(() => validate(p), [p]);
  const valid = Object.keys(errors).length === 0;
  const sp = useMemo(() => (valid ? startingPlan(p) : null), [p, valid]);
  const moment = useMemo(() => (momentKey && sp && plan ? runMoment(p, plan, momentKey) : null), [momentKey, p, plan, sp]);

  const go = (i) => { setDir(i >= step ? 1 : -1); setStep(i); };

  useEffect(() => {
    if (inited.current) return;
    inited.current = true;
    const q = new URLSearchParams(window.location.search);
    const s = STEPS.indexOf(q.get("step") || "");
    const pl = q.get("plan");
    if (q.get("lang") === "hi") setLang("hi");
    if (pl === "safe" || pl === "balanced") {
      const base = startingPlan(DEFAULTS);
      setChoice(pl); setPlan(pl); setMonthly(pl === "balanced" ? base.balC : base.safeC);
    }
    if (s >= 0) setStep(pl || s < 2 ? s : 1);
    const m = q.get("moment");
    if (m && MOMENT_KEYS.includes(m) && (pl === "safe" || pl === "balanced")) { setStep(3); setMomentKey(m); }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    q.set("step", STEPS[step]);
    if (plan) q.set("plan", plan);
    if (momentKey) q.set("moment", momentKey);
    if (lang === "hi") q.set("lang", "hi");
    window.history.replaceState(null, "", "?" + q.toString());
  }, [ready, step, plan, momentKey, lang]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);

  const readGoal = async () => {
    setReading(true);
    let g;
    try {
      const r = await fetch("/api/parse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: goalText }) });
      g = (await r.json()).goal;
    } catch {
      g = parseGoalRules(goalText);
    }
    setP((prev) => ({ ...prev, item: g.item || prev.item, priceToday: g.priceToday ?? prev.priceToday, months: g.months ?? prev.months, inflation: g.inflation ?? prev.inflation }));
    setReadSource(true);
    setReading(false);
    setPlan(null); setMonthly(null); setHistory([]); setDone({});
  };

  const approvePlan = () => {
    const m = choice === "balanced" ? sp.balC : sp.safeC;
    setPlan(choice); setMonthly(m); setApproveOpen(false); go(2);
    setHistory([]); setDone({});
    setToast({ id: Date.now(), text: `SIP of ${inr(m)} set for the 1st of every month` });
  };

  const approveMoment = (r, c) => {
    const label = MOMENT_META[r.key][lang];
    const changedAmt = c.newMonthly !== r.C;
    setHistory((h) => [{ id: Date.now(), key: r.key, label, text: changedAmt ? `${inr(c.newMonthly)} a month` : (lang === "hi" ? "मंज़ूर" : "Done"), prevMonthly: monthly }, ...h]);
    setDone((d) => ({ ...d, [r.key]: lang === "hi" ? "मंज़ूर" : "Done" }));
    if (c.newMonthly) setMonthly(c.newMonthly);
    setMomentKey(null);
    setToast({ id: Date.now(), text: changedAmt ? `Updated to ${inr(c.newMonthly)} a month` : "Plan updated", undo: true });
  };

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const [last, ...rest] = h;
      setMonthly(last.prevMonthly);
      setDone((d) => { const n = { ...d }; delete n[last.key]; return n; });
      return rest;
    });
    setToast(null);
  }, []);

  const ask = async (question) => {
    setAsking(true);
    const context = {
      item: p.item, target: Math.round(sp.target), months: p.months, monthly: monthly ?? sp.safeC, safeC: sp.safeC, capacity: p.capacity,
      friendDipEnd: Math.round(sp.friendDip.end), friendGap: Math.round(sp.target - sp.friendDip.end), equitySaving: Math.round(sp.equitySaving),
      emiMid: Math.round(sp.emi[1].emi), emiExtraMid: Math.round(sp.emi[1].extra), plan,
    };
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, context, lang }) });
      const j = await r.json();
      setAnswer({ q: question, text: j.text, lang });
    } catch {
      setAnswer({ q: question, text: lang === "hi" ? "अभी जवाब नहीं मिल पाया। थोड़ी देर में फिर कोशिश करें।" : "Couldn't get an answer right now. Try again in a moment.", lang });
    } finally {
      setAsking(false);
    }
  };

  const cta = [
    { label: "Check if I'll make it", go: () => valid && go(1), disabled: !valid },
    { label: choice === "balanced" ? "Continue with Balanced" : "Continue with Safe plan", go: () => setApproveOpen(true), disabled: !sp },
    { label: "See what happens when life changes", go: () => go(3), disabled: !plan },
    null,
  ][step];
  const canVisit = (i) => i === 0 || (i === 1 && valid) || (i >= 2 && plan);

  const variants = {
    enter: (d) => (reduce ? { opacity: 0 } : { opacity: 0, transform: `translateX(${d * 28}px)` }),
    center: { opacity: 1, transform: "translateX(0px)" },
    exit: (d) => (reduce ? { opacity: 0 } : { opacity: 0, transform: `translateX(${d * -28}px)` }),
  };

  return (
    <div className="min-h-[100dvh] bg-paper sm:bg-paper-2">
      <div ref={top} className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col bg-surface sm:border-x sm:border-line">
        <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-2 px-2">
            <div className="flex min-w-0 items-center gap-1">
              {step > 0 ? (
                <button onClick={() => go(step - 1)} aria-label="Back" className="press grid size-11 place-items-center rounded-full text-ink hover:bg-paper-2">
                  <ArrowLeft size={22} />
                </button>
              ) : (
                <Link href="/" aria-label="Back to start" className="press grid size-11 place-items-center rounded-full text-ink hover:bg-paper-2">
                  <ArrowLeft size={22} />
                </Link>
              )}
              <h1 className="truncate text-[18px] font-medium text-ink">{TITLES[step]}</h1>
            </div>
            <div role="group" aria-label="Language" className="mr-2 flex rounded-full border border-line p-0.5">
              {[["en", "EN"], ["hi", "हिं"]].map(([k, l]) => (
                <button key={k} lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}
                  className={`press min-h-8 min-w-10 rounded-full px-2.5 text-[13px] font-medium ${lang === k ? "bg-accent text-white" : "text-ink-2"}`}>{l}</button>
              ))}
            </div>
          </div>
          <nav aria-label="Progress" className="px-4 pb-3">
            <ol className="grid grid-cols-4 gap-1.5">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <button disabled={!canVisit(i)} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${TITLES[i]}`} aria-current={i === step ? "step" : undefined}
                    className="flex h-4 w-full items-center disabled:cursor-not-allowed">
                    <span className="relative h-1 w-full overflow-hidden rounded-full bg-paper-3">
                      <motion.span className="absolute inset-0 rounded-full bg-accent" style={{ transformOrigin: "left" }}
                        initial={false} animate={{ transform: `scaleX(${i <= step ? 1 : 0})` }} transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }} />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </header>

        <main className="flex-1 px-4 pt-4 pb-32">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={step} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}>
              {step === 0 && <GoalStep p={p} setP={setP} goalText={goalText} setGoalText={setGoalText} onRead={readGoal} reading={reading} readSource={readSource} errors={errors} />}
              {step === 1 && sp && <CheckStep p={p} sp={sp} choice={choice} setChoice={setChoice} />}
              {step === 2 && sp && plan && <PlanStep p={p} sp={sp} plan={plan} monthly={monthly} />}
              {step === 3 && sp && plan && (
                <MomentsStep p={p} lang={lang} done={done} onOpen={setMomentKey} history={history} onUndo={undo} askProps={{ onAsk: ask, answer, asking }} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {cta && (
          <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[480px] border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:border-x">
            <Button className="w-full" onClick={cta.go} disabled={cta.disabled}>
              {cta.label}<ArrowRight size={18} />
            </Button>
          </div>
        )}
      </div>

      <Sheet open={approveOpen} onClose={() => setApproveOpen(false)} title="Confirm your SIP" labelledBy="approve-title">
        {sp && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4 rounded-[var(--radius-card)] bg-accent-wash p-4">
              <img src={choice === "balanced" ? "/groww/stocks.webp" : "/groww/mutual-funds.webp"} alt="" className="h-14 w-auto" />
              <div className="flex flex-col">
                <span className="text-[14px] text-ink-2">Monthly SIP</span>
                <span className="num text-[28px] leading-tight font-medium text-ink">{inr(choice === "balanced" ? sp.balC : sp.safeC)}</span>
              </div>
            </div>
            <dl className="divide-y divide-line text-[15px]">
              {[
                ["Date", "1st of every month"],
                ["Goes into", choice === "balanced" ? "Debt fund + up to 25% equity" : "Debt fund"],
                ["Goal", `${inr(sp.target)} by month ${p.months}`],
                ["You end at", inr((choice === "balanced" ? sp.balanced : sp.safe).end)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-mute">{k}</dt>
                  <dd className="num text-right font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[14px] leading-relaxed text-mute">Pause, change or stop any time. We'll always ask before moving your money.</p>
            <div className="flex gap-3">
              <Button className="flex-1" variant="secondary" onClick={() => setApproveOpen(false)}>Not now</Button>
              <Button className="flex-[1.4]" onClick={approvePlan}>Confirm</Button>
            </div>
          </div>
        )}
      </Sheet>

      <MomentSheet result={moment} p={p} lang={lang} setLang={setLang} onClose={() => setMomentKey(null)} onApprove={approveMoment} />
      <Toast toast={toast} onUndo={undo} onDone={() => setToast(null)} />
    </div>
  );
}

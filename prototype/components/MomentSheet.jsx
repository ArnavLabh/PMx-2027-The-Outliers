"use client";
import { itemName } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Question } from "@phosphor-icons/react";
import { Sheet, Button, CountUp } from "./ui";
import { PathChart } from "./PathChart";
import { momentCopy, momentFacts, UI } from "@/lib/copy";
import { inr } from "@/lib/format";

export function MomentSheet({ result, p, lang, setLang, onClose, onApprove }) {
  const open = Boolean(result);
  const [why, setWhy] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => { setWhy(null); setLoading(false); }, [result?.key, lang]);
  if (!result) return <Sheet open={false} onClose={onClose} />;
  const t = UI[lang];
  const pl = { ...p, item: itemName(p.item, lang) };
  const c = momentCopy(result, pl, lang);
  const changed = Math.abs(result.after.end - result.before.end) > 1 || result.after.target !== result.before.target;
  const newMonthly = c.needsApproval && c.newMonthly !== result.C;

  const askWhy = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ facts: momentFacts(result, pl, c), lang, fallback: c.why }),
      });
      const j = await r.json();
      setWhy(j.text || c.why);
    } catch {
      setWhy(c.why);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={<span lang={lang}>{c.kicker}</span>} labelledBy="moment-title">
      <div lang={lang} className="flex flex-col gap-5 pb-1">
        <div role="group" aria-label="Language" className="flex w-fit rounded-full border border-line p-0.5">
          {[["en", "English"], ["hi", "हिंदी"]].map(([k, l]) => (
            <button key={k} lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}
              className={`press min-h-8 rounded-full px-3 text-[13px] font-medium ${lang === k ? "bg-accent text-white" : "text-ink-2"}`}>{l}</button>
          ))}
        </div>

        <p className="text-[16px] leading-relaxed text-ink">{c.means}</p>

        {changed && (
          <PathChart
            height={160}
            lang={lang}
            start={p.savings}
            target={result.after.target}
            series={[
              { values: result.before.rows.map((r) => r.bal), tone: "muted", dashed: true, label: lang === "hi" ? "कुछ न बदलें तो" : "If nothing changes" },
              { values: result.after.rows.map((r) => r.bal), tone: "accent", label: lang === "hi" ? "सुझाव के साथ" : "With the change" },
            ]}
            label={`If nothing changes you end at ${inr(result.before.end)}; with the change, ${inr(result.after.end)}; target ${inr(result.after.target)}.`}
          />
        )}

        <section className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-accent/30 bg-accent-wash p-4">
          <h3 className="text-[12px] font-medium tracking-wide text-accent-strong uppercase">{t.suggest}</h3>
          {newMonthly && (
            <p className="flex items-baseline gap-2">
              <CountUp value={c.newMonthly} format={inr} className="text-[28px] leading-none font-medium text-ink" />
              <span className="text-[14px] text-ink-2">{lang === "hi" ? "हर महीने" : "a month"}</span>
            </p>
          )}
          <p className="text-[16px] leading-relaxed text-ink">{c.suggest}</p>
          {c.tradeoff && <p className="text-[14px] leading-relaxed text-ink-2">{c.tradeoff}</p>}
        </section>

        {!why && !loading && (
          <button onClick={askWhy} className="press inline-flex min-h-10 w-fit items-center gap-2 rounded-full px-1 text-[15px] font-medium text-accent-strong">
            <Question size={18} />{t.why}
          </button>
        )}
        {loading && <div className="flex flex-col gap-2" aria-hidden><div className="skeleton h-4 w-full rounded" /><div className="skeleton h-4 w-3/4 rounded" /></div>}
        {why && <p aria-live="polite" className="rounded-[var(--radius-card)] bg-paper-2 p-4 text-[15px] leading-relaxed text-ink-2">{why}</p>}

        <div className="flex gap-3 pt-1">
          {c.needsApproval ? (
            <>
              <Button className="flex-1" variant="secondary" onClick={onClose}>{t.notNow}</Button>
              <Button className="flex-[1.4]" onClick={() => onApprove(result, c)}>{c.approveLabel}</Button>
            </>
          ) : (
            <Button className="flex-1" onClick={onClose}>{t.ok}</Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

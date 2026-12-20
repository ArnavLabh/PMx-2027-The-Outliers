"use client";
import { CheckCircle, WarningCircle, Target } from "@phosphor-icons/react";
import { PathChart, ProgressRing } from "./PathChart";
import { Badge } from "./ui";
import { inr, pct, priceTrend } from "@/lib/format";

// Desktop side panel: the goal and the live plan, always in view.
export function Summary({ p, sp, plan, monthly, history, lang, step = 0 }) {
  if (!sp) {
    return (
      <div className="flex flex-col gap-3 rounded-[16px] border border-line bg-surface p-6">
        <span className="grid size-11 place-items-center rounded-full bg-accent-wash text-accent-strong"><Target size={22} /></span>
        <p className="text-[18px] font-medium text-ink">Your goal will show here</p>
        <p className="text-[14px] leading-relaxed text-mute">Add a price and how many months away it is. We'll work out where you land.</p>
      </div>
    );
  }
  const sim = plan === "balanced" ? sp.balanced : plan === "safe" ? sp.safe : sp.debtOnly;
  if (step === 2 && plan) {
    const eq = Math.round(sp.balanced.rows[0].w * 100);
    return (
      <div className="flex flex-col gap-4 rounded-[16px] border border-line bg-surface p-6">
        <div className="flex items-center gap-3">
          <img src="/groww/mutual-funds.webp" alt="" className="size-12" />
          <div className="flex flex-col">
            <span className="text-[13px] text-mute">Monthly SIP</span>
            <span className="num text-[24px] leading-tight font-medium text-ink">{inr(monthly)}</span>
          </div>
        </div>
        <dl className="flex flex-col divide-y divide-line text-[14px]">
          {[
            ["Date", "1st of every month"],
            ["Goes into", plan === "balanced" ? `Debt fund + up to ${eq}% equity` : "Debt fund"],
            ["Goal", `${inr(sp.target)} by month ${p.months}`],
            ["You end at", inr(sim.end)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-2.5">
              <dt className="text-mute">{k}</dt>
              <dd className="num text-right font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[13px] leading-relaxed text-mute">Pause, change or stop any time. We'll always ask before moving your money.</p>
      </div>
    );
  }
  const short = !plan && !sp.reachableWithoutEquity;
  const share = p.savings / sp.target;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-5 rounded-[16px] border border-line bg-surface p-6">
        <div className="flex items-center gap-4">
          <ProgressRing value={share} size={88} stroke={8}>
            <span className="num text-[17px] font-medium text-ink">{Math.round(share * 100)}%</span>
          </ProgressRing>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[14px] text-mute">{p.item}</span>
            <span className="num text-[24px] leading-tight font-medium text-ink">{inr(sp.target)}</span>
            <span className="text-[13px] text-mute">in {p.months} months · {inr(p.priceToday)} today, {priceTrend(p.inflation)}</span>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line text-[13px]">
          {[
            ["Saved", inr(p.savings)],
            [plan ? "Every month" : "You can save", inr(plan ? monthly : p.capacity)],
            [plan ? "You end at" : "Debt fund alone", inr(sim.end)],
            [plan ? "Above target" : "Gap", plan ? inr(Math.max(0, sim.end - sp.target)) : sp.debtOnly.gap > 0 ? inr(sp.debtOnly.gap) : "None"],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5 bg-surface p-3">
              <dt className="text-mute">{k}</dt>
              <dd className="num text-[16px] font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        {plan ? (
          <Badge tone="good" className="w-fit"><CheckCircle size={13} weight="fill" />{plan === "balanced" ? "Balanced plan" : "Safe plan"} · on track</Badge>
        ) : short ? (
          <Badge tone="warn" className="w-fit"><WarningCircle size={13} weight="fill" />Short in safe options at {inr(p.capacity)} a month</Badge>
        ) : (
          <Badge tone="good" className="w-fit"><CheckCircle size={13} weight="fill" />Reachable in safe options</Badge>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-[16px] border border-line bg-surface p-6">
        <p className="text-[16px] font-medium text-ink">{plan ? "Your path" : `At ${inr(p.capacity)} a month in a debt fund`}</p>
        <PathChart
          key={`${plan}-${sim.end}`}
          height={150}
          series={[{ values: sim.rows.map((r) => r.bal), tone: plan || !short ? "accent" : "muted", label: "" }]}
          start={p.savings}
          target={sp.target}
          lang={lang}
          label={`Balance reaches ${inr(sim.end)} by month ${p.months} against a target of ${inr(sp.target)}.`}
        />
      </div>

      {history?.length > 0 && (
        <div className="flex flex-col gap-2 rounded-[16px] border border-line bg-surface p-6">
          <p className="text-[16px] font-medium text-ink">You approved</p>
          <ul className="flex flex-col divide-y divide-line text-[14px]">
            {history.map((h) => (
              <li key={h.id} className="flex justify-between gap-3 py-2.5">
                <span lang={lang} className="text-ink-2">{h.label}</span>
                <span className="num font-medium text-ink">{h.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

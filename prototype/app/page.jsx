import Link from "next/link";
import { GoalPreview } from "@/components/GoalPreview";

const STEPS = [
  ["Tell us your goal", "A bike, a laptop, a trip. In English or Hindi."],
  ["See if you'll make it", "An honest yes or no, and exactly what closes the gap."],
  ["Stay on track", "Markets, prices and pay change. We adjust, and ask before any money moves."],
];

export default function Home() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper">
      <header className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-4 sm:px-6">
        <img src="/groww/logo.webp" alt="Groww" className="h-7 w-auto" />
        <span className="rounded-full border border-line px-3 py-1 text-[12px] font-medium text-mute">PMx 2027 concept</span>
      </header>

      <main className="mx-auto grid w-full max-w-[1120px] flex-1 grid-cols-1 items-center gap-14 px-4 pt-6 pb-10 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,420px)] md:gap-12 md:pt-12">
        <section className="flex flex-col gap-6">
          <span className="text-[14px] font-medium text-accent">Groww Goals</span>
          <h1 className="text-[34px] leading-[1.12] font-medium tracking-[-0.01em] text-ink [overflow-wrap:anywhere] sm:text-[48px] lg:text-[56px]">
            Know if you'll make it, before you start
          </h1>
          <p className="max-w-[46ch] text-[16px] leading-relaxed text-mute sm:text-[18px]">
            Saving for a bike, a laptop or a course? Tell us what and when. We'll show if your plan gets you there and keep it on course when life changes.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/plan" className="press inline-flex h-12 items-center justify-center rounded-full bg-accent px-7 text-[16px] font-medium text-white hover:bg-accent-hover">
              Plan my goal
            </Link>
            <Link href="/plan?step=moments&plan=balanced" className="press inline-flex h-12 items-center justify-center rounded-full px-5 text-[16px] font-medium text-accent-strong hover:bg-accent-wash">
              See Aarav's plan
            </Link>
          </div>
        </section>

        <section className="pb-12 md:pb-0">
          <GoalPreview />
        </section>
      </main>

      <section className="mx-auto w-full max-w-[1120px] px-4 pb-6 sm:px-6">
        <ol className="grid grid-cols-1 gap-6 border-t border-line pt-8 md:grid-cols-[1.2fr_1fr_1.2fr]">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-accent-wash text-[14px] font-medium text-accent-strong">{i + 1}</span>
              <span className="flex flex-col gap-1">
                <span className="text-[16px] font-medium text-ink">{t}</span>
                <span className="text-[14px] leading-relaxed text-mute">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="pointer-events-none mx-auto mt-4 w-full max-w-[1120px] overflow-hidden px-4 sm:px-6" aria-hidden>
        <img src="/groww/cityscape.svg" alt="" className="mx-auto w-full max-w-[880px] translate-y-6 opacity-90" />
      </div>
    </div>
  );
}

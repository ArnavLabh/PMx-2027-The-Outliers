import Link from "next/link";

// Groww logo with the product name set right beside it.
export function GoalsLockup({ href = "/", size = "md" }) {
  const h = size === "lg" ? "h-8" : "h-7";
  const t = size === "lg" ? "text-[25px]" : "text-[22px]";
  return (
    <Link href={href} aria-label="Groww Goals home" className="flex items-center gap-1.5">
      <img src="/groww/logo.webp" alt="Groww" className={`${h} w-auto`} />
      <span className={`${t} leading-none font-medium tracking-[-0.01em] text-accent`}>Goals</span>
    </Link>
  );
}

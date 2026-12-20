import Link from "next/link";

// Groww logo with the product name set right beside it.
export function GoalsLockup({ href = "/", size = "md" }) {
  const h = size === "lg" ? "h-8" : "h-7";
  const t = size === "lg" ? "text-[25px]" : "text-[22px]";
  return (
    <Link href={href} aria-label="Groww Goals home" className="flex items-center gap-1.5">
      <img src="/groww/logo.webp" alt="Groww" className={`${h} w-auto`} />
      <span className={`${t} relative ${size === "lg" ? "top-[1px]" : "top-[2px]"} leading-none font-medium tracking-[-0.01em] text-accent`}>Goals</span>
    </Link>
  );
}

// Who made this, shown wherever the page might be mistaken for an official Groww product.
export function ConceptTag() {
  return (
    <div className="flex flex-col items-end text-right leading-tight">
      <span className="text-[13px] font-medium text-ink">Concept by The Outliers</span>
      <span className="text-[11px] text-mute">PMx 2027 · IIT Guwahati</span>
    </div>
  );
}

export function TeamFooter({ className = "", max = "max-w-[1200px]" }) {
  return (
    <footer className={`border-t border-line ${className}`}>
      <div className={`mx-auto flex w-full ${max} flex-col gap-1 px-4 py-6 text-[13px] text-mute sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8`}>
        <p><span className="font-medium text-ink">The Outliers</span> · Arnav Labhasetwar and Ojasvee Pimpalkar</p>
        <p>A PMx 2027 concept for Groww. Not an official Groww product.</p>
      </div>
    </footer>
  );
}

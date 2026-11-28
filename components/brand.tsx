import Link from "next/link";
import { BrainCircuit } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand text-white shadow-[0_8px_20px_rgba(108,76,241,0.28)] transition-transform group-hover:-rotate-3">
        <BrainCircuit className="size-5" strokeWidth={2} />
      </span>
      <span className="leading-tight">
        <span className="block text-[17px] font-extrabold tracking-[-0.03em] text-ink">AMLA</span>
        {!compact && (
          <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            Autonomous ML Agent
          </span>
        )}
      </span>
    </Link>
  );
}

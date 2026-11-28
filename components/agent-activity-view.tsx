"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Loader2,
  TriangleAlert,
} from "lucide-react";
import { DEMO_RUN } from "@/lib/demo-data";
import { useLastRun } from "./run-store";
import { cn } from "@/lib/utils";
import type { AgentStep } from "@/lib/types";

const statusStyle: Record<AgentStep["status"], string> = {
  completed: "badge-success",
  attention: "badge-warning",
  in_progress: "badge-brand",
  pending: "badge bg-subtle text-muted",
};

export function AgentActivityView() {
  const run = useLastRun(DEMO_RUN);
  const [open, setOpen] = useState<string[]>([]);
  const completed = run.steps.filter((step) => step.status === "completed").length;
  const percent = Math.round((completed / run.steps.length) * 100);

  function toggle(id: string) {
    setOpen((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  const isDemo = !run.artifactUrl || run.id === DEMO_RUN.id;

  return (
    <div className="space-y-6">
      {isDemo && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-bold">Example demo activity</p>
            <p className="mt-1 text-muted">These steps are illustrative. Real runs log the tools the Python agent actually executed.</p>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="badge-brand font-mono">AUTONOMOUS PIPELINE</span>
          {run.agentMode && <span className="badge-success font-mono">{run.agentMode}</span>}
          <span className="text-sm font-semibold">{run.datasetName}</span>
        </div>
        <Link href="/generated-model" className="btn-secondary">
          View Final Model <ArrowRight className="size-4" />
        </Link>
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold">Workflow Progress</p>
            <p className="mt-1 text-xs text-muted">
              {completed} of {run.steps.length} stages completed
            </p>
          </div>
          <span className="text-2xl font-extrabold tracking-[-0.04em]">{percent}%</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-brand-soft">
          <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${percent}%` }} />
        </div>
      </section>

      <div className="space-y-4">
        {run.steps.map((step) => (
          <article
            key={step.id}
            className={cn(
              "card overflow-hidden",
              step.status === "in_progress" && "border-brand/40",
              step.status === "pending" && "opacity-70",
            )}
          >
            <div className="flex gap-4 p-5 sm:p-6">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl font-mono text-xs font-bold",
                    step.status === "completed" && "bg-success/10 text-success",
                    step.status === "attention" && "bg-warning/12 text-warning",
                    step.status === "in_progress" && "bg-brand text-white",
                    step.status === "pending" && "bg-subtle text-muted",
                  )}
                >
                  {step.status === "completed" ? (
                    <CheckCircle2 className="size-5" />
                  ) : step.status === "attention" ? (
                    <TriangleAlert className="size-5" />
                  ) : step.status === "in_progress" ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : (
                    <CircleDashed className="size-5" />
                  )}
                </span>
                {step !== run.steps[run.steps.length - 1] && <span className="mt-3 w-px flex-1 bg-line" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-brand">{step.number}</span>
                  <h2 className="text-base font-bold tracking-[-0.02em]">— {step.title}</h2>
                  <span className={statusStyle[step.status]}>
                    {step.status === "in_progress" ? "In Progress" : step.status === "attention" ? "Attention Required" : step.status === "completed" ? "Completed" : "Pending"}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">{step.description}</p>

                {step.details && step.details.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {step.details.map((detail) => (
                      <span key={detail} className="rounded-lg bg-subtle px-3 py-1.5 text-xs font-medium text-muted">
                        {detail}
                      </span>
                    ))}
                  </div>
                )}

                {step.reasoning && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => toggle(step.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                    >
                      Why this decision? (Agent Reasoning)
                      <ChevronDown className={cn("size-3.5 transition", open.includes(step.id) && "rotate-180")} />
                    </button>
                    {open.includes(step.id) && (
                      <p className="mt-3 rounded-xl border border-brand/15 bg-brand-soft/50 p-4 text-sm leading-6 text-muted">
                        {step.reasoning}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

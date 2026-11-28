"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, BrainCircuit, Trophy } from "lucide-react";
import { DEMO_RUN } from "@/lib/demo-data";
import { useLastRun } from "./run-store";
import { cn, formatPercent } from "@/lib/utils";
import type { CandidateMetric } from "@/lib/types";

type SortKey = "name" | "accuracy" | "precision" | "recall" | "f1" | "gap" | "cvScore";

export function AlgorithmPerformanceView() {
  const run = useLastRun(DEMO_RUN);
  const isClassification = run.task === "classification";
  const [sortKey, setSortKey] = useState<SortKey>("cvScore");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const maxF1 = Math.max(0.0001, ...run.candidates.map((candidate) => Math.abs(candidate.f1)));

  const sorted = useMemo(() => {
    return [...run.candidates].sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      const result = typeof av === "string" && typeof bv === "string" ? av.localeCompare(bv) : Number(av) - Number(bv);
      return sortDirection === "asc" ? result : -result;
    });
  }, [run.candidates, sortKey, sortDirection]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("desc");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="badge-brand font-mono">
          {isClassification ? "MODEL COMPARISON · CLASSIFICATION" : "MODEL COMPARISON · REGRESSION"}
        </span>
        <span className="badge-success">
          <Trophy className="size-3.5" /> Selected: {run.selectedAlgorithm}
        </span>
      </div>

      {!isClassification && (
        <div className="rounded-xl border border-line bg-brand-soft/60 p-4 text-sm text-muted">
          This run detected a regression target. R² is the primary selection metric; MAE and RMSE are shown on the model page.
        </div>
      )}

      <section className="card p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold">Candidate Algorithm Comparison</h2>
          <p className="mt-1 text-xs text-muted">
            Real cross-validation and held-out evaluation across {run.candidates.length} candidate pipelines.
          </p>
        </div>
        <div className="mt-6 space-y-4">
          {run.candidates.map((candidate) => (
            <div key={candidate.name} className="grid gap-2 sm:grid-cols-[220px_1fr_140px] sm:items-center">
              <div className="flex items-center gap-2 text-sm">
                <span className={cn("font-semibold", candidate.selected && "text-brand")}>{candidate.name}</span>
                {candidate.selected && <span className="badge-brand !px-2 !py-0.5 !text-[10px]">Selected</span>}
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-subtle">
                <div
                  className={cn("h-full rounded-full transition-all duration-700", candidate.selected ? "bg-brand" : "bg-[#c4b5fd]")}
                  style={{ width: `${Math.max(4, (Math.abs(candidate.f1) / maxF1) * 100)}%` }}
                />
              </div>
              <span className="text-right font-mono text-xs font-bold">
                {candidate.f1.toFixed(3)} {isClassification ? "F1" : "R²"} · CV {(candidate.cvScore ?? 0).toFixed(3)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-line px-5 py-5 sm:px-6">
          <h2 className="text-base font-bold">Algorithm Metrics</h2>
          <p className="mt-1 text-xs text-muted">Click a column header to sort the measured results.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-subtle text-xs uppercase tracking-wide text-muted">
              <tr>
                <SortableHeader label="Algorithm" sortKey="name" active={sortKey} direction={sortDirection} onClick={toggleSort} />
                <SortableHeader label="Accuracy / R²" sortKey="accuracy" active={sortKey} direction={sortDirection} onClick={toggleSort} />
                <SortableHeader label="Precision" sortKey="precision" active={sortKey} direction={sortDirection} onClick={toggleSort} />
                <SortableHeader label="Recall" sortKey="recall" active={sortKey} direction={sortDirection} onClick={toggleSort} />
                <SortableHeader label={isClassification ? "F1-Score" : "R²"} sortKey="f1" active={sortKey} direction={sortDirection} onClick={toggleSort} />
                <SortableHeader label="Mean CV" sortKey="cvScore" active={sortKey} direction={sortDirection} onClick={toggleSort} />
                <SortableHeader label="Train / Test Gap" sortKey="gap" active={sortKey} direction={sortDirection} onClick={toggleSort} />
              </tr>
            </thead>
            <tbody>
              {sorted.map((candidate) => (
                <tr key={candidate.name} className={cn("border-t border-line", candidate.selected && "bg-brand-soft/40")}>
                  <td className="px-4 py-3.5 font-semibold">{candidate.name}</td>
                  <td className="px-4 py-3.5">{formatPercent(candidate.accuracy)}</td>
                  <td className="px-4 py-3.5">{formatPercent(candidate.precision, 1)}</td>
                  <td className="px-4 py-3.5">{formatPercent(candidate.recall, 1)}</td>
                  <td className="px-4 py-3.5 font-bold">{candidate.f1.toFixed(3)}</td>
                  <td className="px-4 py-3.5 font-mono">{(candidate.cvScore ?? 0).toFixed(3)}</td>
                  <td className={cn("px-4 py-3.5 font-semibold", candidate.gap > 0.15 ? "text-warning" : "text-success")}>
                    {(candidate.gap * 100).toFixed(1)}% {candidate.gap > 0.15 ? "(high)" : "(low)"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <BrainCircuit className="size-4" />
          </span>
          <h2 className="text-base font-bold">Why This Algorithm?</h2>
        </div>
        <p className="mt-4 text-sm leading-7 text-muted">{run.explanation}</p>
      </section>
    </div>
  );
}

function SortableHeader({
  label,
  sortKey,
  active,
  direction,
  onClick,
}: {
  label: string;
  sortKey: SortKey;
  active: SortKey;
  direction: "asc" | "desc";
  onClick: (key: SortKey) => void;
}) {
  return (
    <th className="whitespace-nowrap px-4 py-3 font-bold">
      <button type="button" onClick={() => onClick(sortKey)} className="inline-flex items-center gap-1 hover:text-brand">
        {label}
        {active === sortKey ? direction === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : null}
      </button>
    </th>
  );
}

export type { CandidateMetric };

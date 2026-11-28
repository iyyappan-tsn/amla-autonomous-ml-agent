"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { DEMO_RUN } from "@/lib/demo-data";
import { useLastRun } from "./run-store";
import { formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function DatasetInsightsView() {
  const run = useLastRun(DEMO_RUN);
  const profile = run.profile;
  const [tab, setTab] = useState<"preview" | "report">("preview");
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const totalTypes = profile.featureTypes.numeric + profile.featureTypes.categorical + profile.featureTypes.boolean || 1;
  const columns = profile.preview[0] ? Object.keys(profile.preview[0]) : [];
  const isDemo = !run.artifactUrl || run.id === DEMO_RUN.id;

  const previewRows = useMemo(() => {
    if (!sortColumn) return profile.preview;
    return [...profile.preview].sort((a, b) => {
      const av = a[sortColumn];
      const bv = b[sortColumn];
      if (av === null) return 1;
      if (bv === null) return -1;
      const result = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDirection === "asc" ? result : -result;
    });
  }, [profile.preview, sortColumn, sortDirection]);

  function toggleSort(column: string) {
    if (sortColumn === column) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {isDemo ? <span className="badge-warning">Example Demo Data</span> : <span className="badge-success">Real Analysis</span>}
        <span className="text-sm font-semibold">
          {run.datasetName} · {formatNumber(profile.rows)} rows
        </span>
      </div>

      {profile.rowsTruncated ? (
        <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          The dataset was capped at 5,000 rows for this run. {formatNumber(profile.rowsTruncated)} additional rows were not used.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Rows Used" value={formatNumber(profile.rows)} />
        <Metric label="Total Columns" value={String(profile.columns)} />
        <Metric label="Missing Values" value={formatNumber(profile.missing)} tone="warning" />
        <Metric label="Duplicates Removed" value={formatNumber(profile.duplicates)} tone="warning" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="card p-5 sm:p-6">
          <h2 className="text-base font-bold">Feature Types</h2>
          <p className="mt-1 text-xs text-muted">{profile.columns} total columns</p>
          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-subtle">
            <FeatureBar value={profile.featureTypes.numeric} total={totalTypes} className="bg-brand" />
            <FeatureBar value={profile.featureTypes.categorical} total={totalTypes} className="bg-[#a78bfa]" />
            <FeatureBar value={profile.featureTypes.boolean} total={totalTypes} className="bg-[#c4b5fd]" />
          </div>
          <div className="mt-5 space-y-3">
            <FeatureLegend label="Numeric" value={profile.featureTypes.numeric} total={totalTypes} color="bg-brand" />
            <FeatureLegend label="Categorical" value={profile.featureTypes.categorical} total={totalTypes} color="bg-[#a78bfa]" />
            <FeatureLegend label="Boolean" value={profile.featureTypes.boolean} total={totalTypes} color="bg-[#c4b5fd]" />
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-base font-bold">Agent Data Quality Notes</h2>
          <p className="mt-1 text-xs text-muted">Structural profile assembled before preprocessing.</p>
          <div className="mt-5 space-y-3">
            <Note
              icon={<CheckCircle2 className="size-4 text-success" />}
              text={`${profile.featureTypes.numeric} numeric columns passed range validation.`}
            />
            <Note
              icon={profile.missing > 0 ? <TriangleAlert className="size-4 text-warning" /> : <CheckCircle2 className="size-4 text-success" />}
              text={profile.missing > 0 ? `${profile.missing} missing values found and imputed in the fitted pipelines.` : "No missing values detected."}
            />
            <Note
              icon={profile.duplicates > 0 ? <TriangleAlert className="size-4 text-warning" /> : <CheckCircle2 className="size-4 text-success" />}
              text={profile.duplicates > 0 ? `${profile.duplicates} exact duplicate rows removed before splitting.` : "No duplicate rows detected."}
            />
            <Note icon={<Info className="size-4 text-brand" />} text={`Target column: ${run.target}`} />
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-bold">Dataset Preview</h2>
            <p className="mt-1 text-xs text-muted">Showing first {profile.preview.length} of {formatNumber(profile.rows)} rows · click headers to sort</p>
          </div>
          <div className="flex rounded-xl border border-line bg-subtle p-1">
            <TabButton active={tab === "preview"} onClick={() => setTab("preview")}>Preview</TabButton>
            <TabButton active={tab === "report"} onClick={() => setTab("report")}>Preparation Report</TabButton>
          </div>
        </div>

        {tab === "preview" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-subtle text-xs uppercase tracking-wide text-muted">
                <tr>
                  {columns.map((column) => (
                    <th key={column} className="whitespace-nowrap px-4 py-3 font-bold">
                      <button type="button" onClick={() => toggleSort(column)} className="inline-flex items-center gap-1 hover:text-brand">
                        {column}
                        {sortColumn === column ? sortDirection === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : null}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, index) => (
                  <tr key={index} className="border-t border-line">
                    {columns.map((column) => (
                      <td key={column} className="whitespace-nowrap px-4 py-3.5 font-medium">
                        {row[column] === null ? (
                          <span className="rounded-md bg-warning/10 px-2 py-1 text-xs font-semibold text-warning">NULL</span>
                        ) : (
                          String(row[column])
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            {run.preprocessing.map((item, index) => (
              <div key={index} className="rounded-xl border border-line bg-subtle p-4 text-sm leading-6 text-muted">
                <span className="mr-2 font-mono text-xs font-bold text-brand">{String(index + 1).padStart(2, "0")}</span>
                {item}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "warning" }) {
  return (
    <article className="card p-5">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={cn("mt-3 text-3xl font-extrabold tracking-[-0.04em]", tone === "warning" ? "text-warning" : "text-ink")}>
        {value}
      </p>
    </article>
  );
}

function FeatureBar({ value, total, className }: { value: number; total: number; className: string }) {
  return <span className={className} style={{ width: `${(value / total) * 100}%` }} />;
}

function FeatureLegend({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className={cn("size-2.5 rounded-full", color)} />
      <span className="flex-1 text-muted">{label}</span>
      <span className="font-bold">{value} ({Math.round((value / total) * 100)}%)</span>
    </div>
  );
}

function Note({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-subtle p-3.5 text-sm text-muted">
      <span className="mt-0.5">{icon}</span>
      {text}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("rounded-lg px-3 py-1.5 text-xs font-bold transition", active ? "bg-surface text-brand shadow-sm" : "text-muted hover:text-ink")}
    >
      {children}
    </button>
  );
}

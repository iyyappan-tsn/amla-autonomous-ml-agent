"use client";

import Link from "next/link";
import { Activity, ArrowRight, Download, FileText, PlayCircle, Sparkles, TriangleAlert } from "lucide-react";
import { DEMO_RUN } from "@/lib/demo-data";
import { useLastRun } from "./run-store";
import { formatNumber, formatPercent } from "@/lib/utils";
import type { AgentRun, FeatureImportance } from "@/lib/types";
import { MetricBars } from "./charts";
import { DataAskPanel } from "./data-ask-panel";

function proxyPath(path?: string | null) {
  if (!path) return null;
  return path.startsWith("/api/") ? `/api/backend/${path.slice("/api/".length)}` : path;
}

export function GeneratedModelView() {
  const run = useLastRun(DEMO_RUN);
  const isDemo = !run.artifactUrl || run.id === DEMO_RUN.id;
  const isRegression = run.task === "regression";
  const regression = run.model.regressionMetrics;
  const matrix = run.model.confusionMatrix;
  const maxCell = matrix ? Math.max(1, ...matrix.values.flat()) : 1;

  function downloadModel() {
    const artifact = proxyPath(run.artifactUrl);
    if (artifact && !isDemo) {
      const anchor = document.createElement("a");
      anchor.href = artifact;
      anchor.download = run.modelFile;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      return;
    }

    const payload = {
      model: run.selectedAlgorithm,
      dataset: run.datasetName,
      target: run.target,
      task: run.task,
      metrics: run.model,
      preprocessing: run.preprocessing,
      explanation: run.explanation,
      candidates: run.candidates,
      generatedAt: run.createdAt,
      note: "Demo or legacy model card. No serialized model artifact is available for this run.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "amla_demo_model_card.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {isDemo && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-bold">Example demo data</p>
            <p className="mt-1 text-muted">
              These numbers are illustrative. Generate a model from your own dataset to get a real .joblib artifact.
            </p>
          </div>
        </div>
      )}

      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-20 -top-20 size-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-success">
                <Sparkles className="size-3.5" /> Trained & Ready
              </span>
              {run.agentMode && <span className="badge-brand font-mono">{run.agentMode}</span>}
            </div>
            <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.045em] sm:text-4xl">{run.selectedAlgorithm}</h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
              Trained autonomously on <strong className="text-ink">{run.datasetName}</strong> to predict{" "}
              <strong className="text-ink">{run.target}</strong>.
            </p>
            <p className="mt-1 break-all font-mono text-xs text-muted">{run.modelFile}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={downloadModel} className="btn-primary">
              <Download className="size-4" /> {isDemo ? "Download Demo Card" : "Download .joblib Model"}
            </button>
            <Link href="/predictions" className="btn-secondary">
              <PlayCircle className="size-4" /> Make Predictions
            </Link>
            <Link href="/agent-activity" className="btn-secondary">
              <Activity className="size-4" /> View Agent Activity
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isRegression ? (
          <>
            <MetricCard label="R² Score" value={(regression?.r2 ?? run.model.f1).toFixed(3)} highlight />
            <MetricCard label="MAE" value={(regression?.mae ?? 0).toFixed(3)} />
            <MetricCard label="RMSE" value={(regression?.rmse ?? 0).toFixed(3)} />
            <MetricCard label="Rows Used" value={formatNumber(run.rowsUsed ?? run.profile.rows)} />
          </>
        ) : (
          <>
            <MetricCard label="Accuracy" value={formatPercent(run.model.accuracy)} />
            <MetricCard label="F1-Score" value={run.model.f1.toFixed(3)} highlight />
            <MetricCard label="Precision" value={formatPercent(run.model.precision, 1)} />
            <MetricCard label="Recall" value={formatPercent(run.model.recall, 1)} />
          </>
        )}
      </section>

      {!isRegression && (
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Metric Profile</h2>
              <p className="mt-1 text-xs text-muted">Held-out classification metrics drawn on a common 0–100% scale.</p>
            </div>
            <span className="badge-brand">Held-out test set</span>
          </div>
          <div className="mt-5">
            <MetricBars
              items={[
                { label: "Accuracy", value: run.model.accuracy, color: "#6c4cf1" },
                { label: "Precision", value: run.model.precision, color: "#8b6cf5" },
                { label: "Recall", value: run.model.recall, color: "#a78bfa" },
                { label: "F1 score", value: run.model.f1, color: "#c4b5fd" },
              ]}
            />
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="text-base font-bold">Dataset Information</h2>
          <dl className="mt-5 space-y-4">
            <Detail label="Source File" value={run.datasetName} />
            <Detail label="Target Column" value={`${run.target} (${run.task})`} />
            <Detail label="Rows Used" value={formatNumber(run.rowsUsed ?? run.profile.rows)} />
            <Detail label="Encoded Features" value={formatNumber(run.featureCount ?? Math.max(1, run.profile.columns - 1))} />
            <Detail label="Exact Duplicates Removed" value={formatNumber(run.profile.duplicates)} />
          </dl>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-base font-bold">Preprocessing Summary</h2>
          <ul className="mt-5 space-y-3">
            {run.preprocessing.map((item, index) => (
              <li key={index} className="flex gap-3 text-sm leading-6 text-muted">
                <span className="mt-0.5 font-mono text-xs font-bold text-brand">•</span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <FeatureImportancePanel run={run} />
        {matrix ? <ConfusionMatrixPanel labels={matrix.labels} values={matrix.values} maxCell={maxCell} /> : <ExplainabilityFallback run={run} />}
      </div>

      {proxyPath(run.shapImageUrl) && !isDemo && (
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">SHAP Summary Plot</h2>
              <p className="mt-1 text-xs text-muted">Feature attribution produced by the selected model.</p>
            </div>
            <span className="badge-brand font-mono">{run.featureImportanceMethod ?? "shap"}</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={proxyPath(run.shapImageUrl)!} alt="SHAP feature importance summary" className="mt-5 w-full rounded-xl border border-line bg-white p-2" />
        </section>
      )}

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <FileText className="size-4" />
          </span>
          <h2 className="text-base font-bold">Agent Decision Summary</h2>
        </div>
        <p className="mt-4 text-sm leading-7 text-muted">{run.explanation}</p>
        <Link href="/algorithm-performance" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
          View Model Report <ArrowRight className="size-3" />
        </Link>
      </section>

      <DataAskPanel runId={run.id} enabled={!isDemo} />
    </div>
  );
}

function MetricCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <article className={`card p-5 ${highlight ? "border-brand/30 bg-brand-soft/40" : ""}`}>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`mt-3 text-3xl font-extrabold tracking-[-0.04em] ${highlight ? "text-brand" : "text-ink"}`}>{value}</p>
    </article>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line pb-3 last:border-0 last:pb-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-bold">{value}</dd>
    </div>
  );
}

function FeatureImportancePanel({ run }: { run: AgentRun }) {
  const items: FeatureImportance[] = run.featureImportance ?? [];
  const max = Math.max(0.0001, ...items.map((item) => Math.abs(item.value)));
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">Feature Importance</h2>
        {run.featureImportanceMethod && <span className="badge-brand font-mono">{run.featureImportanceMethod}</span>}
      </div>
      {items.length === 0 ? (
        <p className="mt-5 text-sm text-muted">No attribution data is available for this demo run.</p>
      ) : (
        <div className="mt-5 space-y-3">
          {items.slice(0, 10).map((item) => (
            <div key={item.feature} className="grid gap-2 sm:grid-cols-[160px_1fr_70px] sm:items-center">
              <span className="truncate text-xs font-semibold" title={item.feature}>{item.feature}</span>
              <div className="h-2.5 overflow-hidden rounded-full bg-subtle">
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, (Math.abs(item.value) / max) * 100)}%` }} />
              </div>
              <span className="text-right font-mono text-xs text-muted">{item.value.toFixed(3)}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ConfusionMatrixPanel({ labels, values, maxCell }: { labels: string[]; values: number[][]; maxCell: number }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-base font-bold">Confusion Matrix</h2>
      <p className="mt-1 text-xs text-muted">Rows are actual labels; columns are predicted labels.</p>
      <div className="mt-5 overflow-x-auto">
        <div className="min-w-[320px]">
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `90px repeat(${labels.length}, minmax(60px, 1fr))` }}>
            <div />
            {labels.map((label) => (
              <div key={`head-${label}`} className="truncate text-center text-[10px] font-bold text-muted" title={label}>{label}</div>
            ))}
            {values.map((row, rowIndex) => (
              <div key={`row-${rowIndex}`} className="contents">
                <div className="flex items-center truncate text-[10px] font-bold text-muted" title={labels[rowIndex]}>{labels[rowIndex]}</div>
                {row.map((cell, colIndex) => (
                  <div
                    key={`cell-${rowIndex}-${colIndex}`}
                    className="grid h-11 place-items-center rounded-lg font-mono text-xs font-bold text-ink"
                    style={{ backgroundColor: `rgba(36, 87, 230, ${0.08 + (cell / maxCell) * 0.55})` }}
                    title={`Actual ${labels[rowIndex]}, predicted ${labels[colIndex]}: ${cell}`}
                  >
                    {cell}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ExplainabilityFallback({ run }: { run: AgentRun }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-base font-bold">Explainability</h2>
      <p className="mt-5 text-sm leading-7 text-muted">
        Generate a real run to receive a confusion matrix and SHAP or permutation-based feature attribution. Current agent mode:{" "}
        <span className="font-bold text-ink">{run.agentMode ?? "legacy TypeScript workflow"}</span>.
      </p>
    </section>
  );
}

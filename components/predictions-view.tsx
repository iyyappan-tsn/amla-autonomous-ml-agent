"use client";

import { useMemo, useRef, useState } from "react";
import { Download, PlayCircle, TriangleAlert, UploadCloud } from "lucide-react";
import { DEMO_RUN } from "@/lib/demo-data";
import { useLastRun } from "./run-store";
import type { PredictionResult } from "@/lib/types";

export function PredictionsView() {
  const run = useLastRun(DEMO_RUN);
  const fileRef = useRef<HTMLInputElement>(null);
  const isDemo = !run.artifactUrl || run.id === DEMO_RUN.id;
  const features = useMemo(
    () => run.profile.headers.filter((header) => header !== run.target),
    [run.profile.headers, run.target],
  );
  const [values, setValues] = useState<Record<string, string>>({});
  const [singleResult, setSingleResult] = useState<PredictionResult | null>(null);
  const [batchResult, setBatchResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"single" | "batch" | null>(null);

  if (isDemo) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-5 text-sm text-warning">
        <TriangleAlert className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-bold">Generate a real model first</p>
          <p className="mt-1 text-muted">
            Predictions require a trained .joblib artifact. Upload a dataset from the dashboard, generate a model, then return here.
          </p>
        </div>
      </div>
    );
  }

  async function predictSingle() {
    setBusy("single");
    setError("");
    setSingleResult(null);
    const record: Record<string, string | number> = {};
    for (const feature of features) {
      const raw = values[feature] ?? "";
      const numeric = Number(raw);
      record[feature] = raw !== "" && Number.isFinite(numeric) ? numeric : raw;
    }
    try {
      const response = await fetch(`/api/backend/runs/${run.id}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : "Prediction failed.");
      setSingleResult(payload as PredictionResult);
    } catch (predictionError) {
      setError(predictionError instanceof Error ? predictionError.message : "Prediction failed.");
    } finally {
      setBusy(null);
    }
  }

  async function predictBatch(file: File) {
    setBusy("batch");
    setError("");
    setBatchResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(`/api/backend/runs/${run.id}/predict/csv`, {
        method: "POST",
        body: form,
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(typeof payload.detail === "string" ? payload.detail : "Batch prediction failed.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `predictions_${run.id}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setBatchResult({
        predictions: [{ status: "Your predictions CSV has been downloaded." }],
      });
    } catch (predictionError) {
      setError(predictionError instanceof Error ? predictionError.message : "Batch prediction failed.");
    } finally {
      setBusy(null);
    }
  }

  function downloadTemplate() {
    const header = features.join(",");
    const blob = new Blob([`${header}\n`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `prediction_template_${run.id}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="badge-brand font-mono">INFERENCE · {run.selectedAlgorithm}</span>
          <p className="mt-2 text-sm text-muted">Model: {run.modelFile}</p>
        </div>
        <button type="button" onClick={downloadTemplate} className="btn-secondary">
          <Download className="size-4" /> Download CSV template
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {error}
        </div>
      )}

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <PlayCircle className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-bold">Single Prediction</h2>
            <p className="mt-1 text-xs text-muted">Provide values for each feature used during training.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <label key={feature} className="block">
              <span className="label !mb-1.5">{feature}</span>
              <input
                className="input"
                value={values[feature] ?? ""}
                onChange={(event) => setValues((current) => ({ ...current, [feature]: event.target.value }))}
                placeholder="Enter value"
              />
            </label>
          ))}
        </div>
        <button type="button" onClick={() => void predictSingle()} disabled={busy !== null} className="btn-primary mt-6">
          {busy === "single" ? "Predicting…" : "Predict"}
        </button>
        {singleResult && <ResultTable result={singleResult} />}
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <UploadCloud className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-bold">Batch Prediction</h2>
            <p className="mt-1 text-xs text-muted">Upload a CSV with the same feature columns. Results download as CSV.</p>
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(event) => {
            const selected = event.target.files?.[0];
            if (selected) void predictBatch(selected);
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={busy !== null} className="btn-secondary mt-6">
          {busy === "batch" ? "Processing…" : "Upload CSV and Predict"}
        </button>
        {batchResult && <ResultTable result={batchResult} />}
      </section>
    </div>
  );
}

function ResultTable({ result }: { result: PredictionResult }) {
  const columns = result.predictions[0] ? Object.keys(result.predictions[0]) : [];
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="bg-subtle text-xs uppercase tracking-wide text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column} className="px-4 py-3 font-bold">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.predictions.slice(0, 10).map((row, index) => (
            <tr key={index} className="border-t border-line">
              {columns.map((column) => (
                <td key={column} className="px-4 py-3 font-medium">{String(row[column] ?? "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {result.predictions.length > 10 && (
        <p className="border-t border-line px-4 py-3 text-xs text-muted">Showing first 10 of {result.predictions.length} rows.</p>
      )}
    </div>
  );
}

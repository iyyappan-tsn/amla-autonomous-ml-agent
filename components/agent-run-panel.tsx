"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  Play,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { saveLastRun } from "./run-store";
import { formatNumber, formatPercent } from "@/lib/utils";
import type { AgentRun } from "@/lib/types";

type Phase = "idle" | "reading" | "running" | "done" | "error";
const MAX_FILE_BYTES = 20 * 1024 * 1024;

function readableSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function AgentRunPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [csv, setCsv] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const [rowCount, setRowCount] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [run, setRun] = useState<AgentRun | null>(null);
  const [dragging, setDragging] = useState(false);

  async function readFile(selected: File) {
    setError("");
    setPhase("reading");
    setFile(selected);
    setRun(null);
    try {
      if (selected.size > MAX_FILE_BYTES) {
        throw new Error(`This file is ${readableSize(selected.size)}. The maximum is 20 MB.`);
      }
      const XLSX = await import("xlsx");
      const buffer = await selected.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const text = XLSX.utils.sheet_to_csv(sheet);
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false });
      const firstRow = (rows[0] ?? []).map((value) => String(value ?? "").trim()).filter(Boolean);
      setCsv(text);
      setHeaders(firstRow);
      setRowCount(Math.max(0, rows.length - 1));
      setPhase("idle");
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "Could not read this file.");
      setPhase("error");
    }
  }

  async function startRun() {
    if (!csv) {
      inputRef.current?.click();
      return;
    }
    setPhase("running");
    setError("");

    try {
      const response = await fetch("/api/agent-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csv,
          datasetName: file?.name ?? "uploaded_dataset.csv",
          target: target || undefined,
        }),
      });
      const payload = (await response.json()) as { run?: AgentRun; error?: string };
      if (!response.ok || !payload.run) {
        throw new Error(payload.error ?? "The agent workflow failed.");
      }
      setRun(payload.run);
      saveLastRun(payload.run);
      setPhase("done");
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "The agent workflow failed.");
      setPhase("error");
    }
  }

  const running = phase === "running";

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-line px-5 py-5 sm:px-6">
        <div className="mb-1 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
            <Database className="size-4" />
          </span>
          <h2 className="text-lg font-bold tracking-[-0.02em]">Dataset Source</h2>
        </div>
        <p className="text-sm text-muted">
          Upload a tabular dataset for real Python-based inspection and modeling.
        </p>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const dropped = event.dataTransfer.files[0];
              if (dropped) void readFile(dropped);
            }}
            className={`rounded-2xl border border-dashed p-6 text-center transition ${
              dragging ? "border-brand bg-brand-soft" : "border-line bg-subtle"
            }`}
          >
            <div className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-surface text-brand shadow-sm">
              <FileSpreadsheet className="size-5" />
            </div>
            <p className="text-sm font-bold">Drop your dataset here</p>
            <p className="mt-1 text-xs text-muted">CSV, XLS or XLSX files · Max 20 MB</p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xls,.xlsx,text/csv"
              className="hidden"
              onChange={(event) => {
                const selected = event.target.files?.[0];
                if (selected) void readFile(selected);
              }}
            />
            <div className="mt-4 flex flex-col items-center gap-3">
              <button type="button" onClick={() => inputRef.current?.click()} className="btn-secondary !py-2">
                Browse Files
              </button>
              <a
                href="/sample-datasets/customer_churn_sample.csv"
                download
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <Download className="size-3.5" />
                Download sample CSV
              </a>
            </div>
          </div>

          {file && phase !== "error" && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-3.5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-success/10 text-success">
                  <CheckCircle2 className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{file.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {readableSize(file.size)} · {formatNumber(rowCount)} rows · {headers.length || "—"} columns · Parsed locally
                  </p>
                </div>
                <span className="badge-success">Ready</span>
              </div>
            </div>
          )}

          <div className="mt-5">
            <label className="label" htmlFor="target-column">
              Target Column
            </label>
            <select
              id="target-column"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              className="input"
            >
              <option value="">Agent Recommended</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-muted">
              Choose the column to predict, or let the Python agent infer one from column types and cardinality.
            </p>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-line bg-subtle p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand" />
            <p className="text-sm font-bold">Autonomous pipeline</p>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">
            The agent calls real tools to inspect data, prepare pipelines, train candidates, evaluate them and export the model.
          </p>

          <div className="mt-5 space-y-2.5">
            {[
              "Profile dataset with pandas",
              "Choose target and preprocessing",
              "Train scikit-learn / XGBoost candidates",
              "Cross-validate and explain with SHAP",
              "Export joblib model and enable predictions",
            ].map((label, index) => (
              <div key={label} className="flex items-center gap-3 text-sm">
                <span className="grid size-6 place-items-center rounded-full bg-surface text-[10px] font-bold text-brand">
                  {index + 1}
                </span>
                <span className="text-muted">{label}</span>
              </div>
            ))}
          </div>

          {running && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-brand/20 bg-brand-soft/60 p-3.5 text-sm text-brand">
              <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" />
              <div>
                <p className="font-bold">The agent is working…</p>
                <p className="mt-1 text-xs text-muted">Training can take a minute. The result appears when all tool calls finish.</p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => void startRun()}
            disabled={phase === "reading" || running}
            className="btn-primary mt-6 w-full"
          >
            {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4 fill-current" />}
            {running ? "Agents working…" : "Generate Model"}
          </button>

          {error && (
            <p className="mt-3 flex items-start gap-2 text-xs font-medium text-red-500">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> {error}
            </p>
          )}

          {phase === "done" && run && (
            <div className="mt-5 rounded-xl border border-success/20 bg-success/5 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-success">
                <CheckCircle2 className="size-4" /> Model ready
              </p>
              <p className="mt-1 text-xs text-muted">
                {run.selectedAlgorithm} · F1/R² {run.model.f1.toFixed(3)} · {formatPercent(run.model.accuracy)} accuracy
              </p>
              {run.agentMode && <p className="mt-1 font-mono text-[10px] text-muted">{run.agentMode}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/generated-model" className="btn-primary !px-3 !py-2 !text-xs">
                  View Model <ArrowRight className="size-3" />
                </Link>
                <Link href="/agent-activity" className="btn-secondary !px-3 !py-2 !text-xs">
                  Agent Activity
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

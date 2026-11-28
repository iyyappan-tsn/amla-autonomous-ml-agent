"use client";

import Link from "next/link";
import { Activity, ArrowRight, Boxes, Database } from "lucide-react";
import { DEMO_RUN } from "@/lib/demo-data";
import { useLastRun } from "./run-store";
import { formatNumber, formatPercent } from "@/lib/utils";

export function DashboardSummary() {
  const run = useLastRun(DEMO_RUN);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <SummaryCard
        icon={<Database className="size-4" />}
        label="Active Dataset"
        value={run.datasetName}
        meta={`${formatNumber(run.profile.rows)} rows · ${run.profile.columns} columns`}
        link="/dataset-insights"
        linkLabel="Inspect Dataset Insights"
      />
      <SummaryCard
        icon={<Activity className="size-4" />}
        label="Agent Pipeline"
        value="6 Autonomous Stages"
        meta={`Last run · ${run.steps.filter((step) => step.status === "completed").length} stages logged`}
        link="/agent-activity"
        linkLabel="View Agent Activity"
      />
      <SummaryCard
        icon={<Boxes className="size-4" />}
        label="Latest Trained Model"
        value={run.selectedAlgorithm}
        meta={`${formatPercent(run.model.accuracy)} accuracy · F1 ${run.model.f1.toFixed(3)}`}
        link="/generated-model"
        linkLabel="Download Model"
      />
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  meta,
  link,
  linkLabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  meta: string;
  link: string;
  linkLabel: string;
}) {
  return (
    <article className="card p-5">
      <div className="flex items-center gap-2 text-brand">
        {icon}
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-muted">{label}</p>
      </div>
      <p className="mt-4 truncate text-base font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted">{meta}</p>
      <Link href={link} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
        {linkLabel} <ArrowRight className="size-3" />
      </Link>
    </article>
  );
}

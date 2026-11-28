import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { DatasetInsightsView } from "@/components/dataset-insights-view";

export const metadata: Metadata = { title: "Dataset Insights" };

export default function DatasetInsightsPage() {
  return (
    <AppShell
      title="Dataset Insights"
      eyebrow="Dataset intelligence"
      description="Structural profile, data quality metrics, and the agent's data preparation decisions."
    >
      <DatasetInsightsView />
    </AppShell>
  );
}

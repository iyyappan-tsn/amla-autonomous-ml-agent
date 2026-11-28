import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AlgorithmPerformanceView } from "@/components/algorithm-performance-view";

export const metadata: Metadata = { title: "Model Performance" };

export default function AlgorithmPerformancePage() {
  return (
    <AppShell
      title="Algorithm Performance"
      eyebrow="Model comparison"
      description="Candidate algorithm evaluation, training vs. validation stability, and final selection rationale."
    >
      <AlgorithmPerformanceView />
    </AppShell>
  );
}

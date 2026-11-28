import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AgentRunPanel } from "@/components/agent-run-panel";
import { DashboardSummary } from "@/components/dashboard-summary";

export const metadata: Metadata = { title: "Workspace" };

export default function DashboardPage() {
  return (
    <AppShell
      title="Welcome to your ML workspace"
      eyebrow="Workspace dashboard"
      description="Upload a dataset to begin autonomous model generation."
    >
      <div className="space-y-6">
        <AgentRunPanel />
        <DashboardSummary />
      </div>
    </AppShell>
  );
}

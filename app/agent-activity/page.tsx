import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AgentActivityView } from "@/components/agent-activity-view";

export const metadata: Metadata = { title: "Agent Activity" };

export default function AgentActivityPage() {
  return (
    <AppShell
      title="Autonomous Agent Activity"
      eyebrow="Agent activity"
      description="Track every operation, dataset discovery, and decision made by the AI agent."
    >
      <AgentActivityView />
    </AppShell>
  );
}

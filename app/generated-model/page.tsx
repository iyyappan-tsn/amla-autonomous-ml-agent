import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { GeneratedModelView } from "@/components/generated-model-view";

export const metadata: Metadata = { title: "Generated Model" };

export default function GeneratedModelPage() {
  return (
    <AppShell
      title="Generated Model"
      eyebrow="Trained artifact"
      description="Review the validated model, understand the agent's decisions, and export the result."
    >
      <GeneratedModelView />
    </AppShell>
  );
}

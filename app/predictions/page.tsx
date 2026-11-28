import { AppShell } from "@/components/app-shell";
import { PredictionsView } from "@/components/predictions-view";

export default function PredictionsPage() {
  return (
    <AppShell
      title="Predictions"
      eyebrow="Inference"
      description="Use the exported model artifact for single-record and batch predictions."
    >
      <PredictionsView />
    </AppShell>
  );
}

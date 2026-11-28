import { AppShell } from "@/components/app-shell";

export default function SettingsPage() {
  return (
    <AppShell
      title="Settings"
      eyebrow="Workspace"
      description="Deployment and runtime information for this AMLA workspace."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-base font-bold">Runtime configuration</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between gap-4 border-b border-line pb-3">
              <dt className="text-muted">Frontend</dt>
              <dd className="font-bold">Next.js 16 on Vercel</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-3">
              <dt className="text-muted">ML backend</dt>
              <dd className="font-bold">Python FastAPI</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line pb-3">
              <dt className="text-muted">Database</dt>
              <dd className="font-bold">SQLite / Supabase optional</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Agent mode</dt>
              <dd className="font-bold">Tool calling with safe fallback</dd>
            </div>
          </dl>
        </section>

        <section className="card p-6">
          <h2 className="text-base font-bold">How to connect your own backend</h2>
          <p className="mt-4 text-sm leading-7 text-muted">
            Set the <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">PYTHON_BACKEND_URL</code> environment
            variable on the Next.js server to the deployed FastAPI service URL. The frontend then routes all agent runs,
            downloads, and predictions through the Python backend.
          </p>
          <p className="mt-4 text-sm leading-7 text-muted">
            Without that variable, the app falls back to the legacy in-process TypeScript workflow for backwards compatibility.
          </p>
        </section>
      </div>
    </AppShell>
  );
}

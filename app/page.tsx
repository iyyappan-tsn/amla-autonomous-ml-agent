import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  GitBranch,
  Sparkles,
  Table2,
  Workflow,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const steps = [
  {
    number: "01",
    title: "Upload Dataset",
    text: "Provide your CSV or Excel dataset.",
    icon: FileSpreadsheet,
  },
  {
    number: "02",
    title: "Autonomous Analysis",
    text: "The AI agent examines, cleans and prepares your data.",
    icon: Database,
  },
  {
    number: "03",
    title: "Intelligent Algorithm Selection",
    text: "Suitable algorithms are evaluated and the agent explains its decisions.",
    icon: Workflow,
  },
  {
    number: "04",
    title: "Get Your ML Model",
    text: "Review model performance and download your trained model.",
    icon: Download,
  },
];

const features = [
  {
    title: "Intelligent Data Analysis",
    text: "Understand dataset structure, missing values, patterns and data quality.",
    icon: Table2,
  },
  {
    title: "Autonomous AI Agent",
    text: "Observe the agent's decisions and progress throughout the machine learning workflow.",
    icon: BrainCircuit,
  },
  {
    title: "Algorithm Evaluation",
    text: "Compare suitable algorithms using meaningful performance metrics.",
    icon: BarChart3,
  },
  {
    title: "Ready-to-Use Models",
    text: "Download trained machine learning models for integration into other applications.",
    icon: Download,
  },
];

export default function LandingPage() {
  return (
    <div id="top" className="aurora min-h-screen">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden">
          <div className="grid-noise pointer-events-none absolute inset-0 opacity-50" />
          <div className="container-wide relative grid items-center gap-14 pb-20 pt-16 lg:grid-cols-[1fr_1.05fr] lg:pb-28 lg:pt-24">
            <div>
              <span className="badge-brand mb-6">
                <BrainCircuit className="size-3.5" /> Autonomous ML Agent
              </span>
              <h1 className="max-w-xl text-5xl font-extrabold leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-[68px]">
                Turn Your Data Into
                <span className="block bg-gradient-to-r from-brand to-[#a06bff] bg-clip-text text-transparent">
                  Intelligent Models.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
                Upload your dataset. Let AI analyse, prepare, and select the right machine learning
                algorithm. Get a trained model, with every decision explained.
              </p>
              <p className="mt-4 text-sm font-bold text-ink">Machine Learning, Without the Complexity.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className="btn-primary !px-5 !py-3">
                  Get Started <ArrowRight className="size-4" />
                </Link>
                <Link href="#how-it-works" className="btn-secondary !px-5 !py-3">
                  Explore Features
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                <span>CSV / XLS / XLSX</span>
                <span>·</span>
                <span>Transparent decisions</span>
                <span>·</span>
                <span>Export ready</span>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 rounded-[40px] bg-brand/10 blur-3xl" />
              <div className="card relative overflow-hidden p-5 sm:p-7">
                <div className="mb-6 flex items-center justify-between">
                  <span className="eyebrow">Agent pipeline · Autonomous</span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-success">
                    <span className="size-1.5 animate-pulse rounded-full bg-success" /> Live
                  </span>
                </div>

                <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
                  <PipelineNode
                    icon={<FileSpreadsheet className="size-5" />}
                    label="INPUT"
                    title="Structured Dataset"
                    footer="CSV / XLS / XLSX"
                  />
                  <Connector />
                  <PipelineNode
                    icon={<BrainCircuit className="size-5" />}
                    label="AGENT"
                    title="Inspect & Select"
                    footer="f(x) → ŷ"
                    highlight
                  />
                  <Connector />
                  <PipelineNode
                    icon={<GitBranch className="size-5" />}
                    label="OUTPUT"
                    title="Trained Model"
                    footer="Validated · Ready"
                  />
                </div>

                <div className="mt-6 rounded-2xl border border-line bg-subtle p-4">
                  <p className="text-xs font-bold">Transparent Decision Preview</p>
                  <div className="mt-3 space-y-2 text-xs text-muted">
                    <p>
                      <span className="font-mono text-brand">01</span> — Median imputation selected for right-skewed spend values.
                    </p>
                    <p>
                      <span className="font-mono text-brand">02</span> — Gradient Boosting chosen over baseline (+0.105 F1).
                    </p>
                  </div>
                </div>
              </div>
              <div className="animate-float absolute -right-3 -top-4 hidden rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold shadow-lg sm:block">
                <Sparkles className="mr-1.5 inline size-3.5 text-brand" /> 6 stages automated
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-line bg-surface py-20 sm:py-24">
          <div className="container-wide">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow mb-3">How It Works</p>
              <h2 className="section-title">Four structured stages from raw spreadsheet to a validated, downloadable machine learning model.</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <article key={step.number} className="card-flat p-6">
                    <div className="mb-5 flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-brand">{step.number}</span>
                      <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                        <Icon className="size-5" />
                      </span>
                    </div>
                    <h3 className="text-base font-bold tracking-[-0.02em]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="about" className="py-20 sm:py-24">
          <div className="container-wide grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="eyebrow mb-3">About AMLA</p>
              <h2 className="section-title">Making Machine Learning More Accessible.</h2>
              <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">
                <CheckCircle2 className="size-3.5" /> Built for transparency
              </span>
            </div>
            <div>
              <p className="text-base leading-8 text-muted">
                Machine learning often requires technical knowledge, data preparation and algorithm
                expertise. AMLA aims to simplify this process through an autonomous AI agent that analyses
                datasets, makes informed machine learning decisions and explains its actions. Our goal is to
                make machine learning more understandable, accessible and efficient.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-sm font-extrabold text-brand">
                  IS
                </span>
                <div>
                  <p className="text-sm font-bold">Iyyappan S</p>
                  <p className="mt-0.5 text-xs text-muted">Final year project developer</p>
                </div>
                <span className="badge-brand ml-auto">Final year project</span>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-line bg-surface py-20 sm:py-24">
          <div className="container-wide">
            <div className="max-w-2xl">
              <p className="eyebrow mb-3">Features</p>
              <h2 className="section-title">Engineered for Transparency</h2>
              <p className="mt-4 text-sm leading-7 text-muted">
                Every capability is built to keep you informed of what the autonomous agent discovered,
                why it acted, and how the final model performs.
              </p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article key={feature.title} className="card p-6">
                    <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-5 text-lg font-bold tracking-[-0.02em]">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{feature.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="container-wide py-20 sm:py-24">
          <div className="relative overflow-hidden rounded-[32px] bg-[#17132b] px-6 py-14 text-white sm:px-12">
            <div className="absolute -right-16 -top-16 size-72 rounded-full bg-brand/30 blur-3xl" />
            <div className="relative mx-auto max-w-2xl text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#b9a5ff]">
                Your dataset is the starting point.
              </p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.04em] sm:text-5xl">
                Let intelligence take care of the process.
              </h2>
              <Link href="/signup" className="btn-primary mt-8 !bg-white !px-6 !py-3 !text-ink hover:!bg-white/90">
                Start Building Your Model <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function PipelineNode({
  icon,
  label,
  title,
  footer,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  footer: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 text-center transition ${
        highlight ? "border-brand bg-brand-soft" : "border-line bg-surface"
      }`}
    >
      <div className={`mx-auto grid size-11 place-items-center rounded-xl ${highlight ? "bg-brand text-white" : "bg-subtle text-brand"}`}>
        {icon}
      </div>
      <p className="mt-3 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-muted">{label}</p>
      <p className="mt-1 text-sm font-bold">{title}</p>
      <p className="mt-1 text-[11px] text-muted">{footer}</p>
    </div>
  );
}

function Connector() {
  return (
    <div className="flex items-center justify-center sm:h-1 sm:w-full">
      <div className="h-px w-full bg-line sm:bg-gradient-to-r sm:from-line sm:via-brand sm:to-line" />
    </div>
  );
}

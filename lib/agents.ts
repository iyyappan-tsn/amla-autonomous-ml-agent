import { parseCSV, runAutoML } from "./autml";
import { generateExplanation } from "./llm";
import type { AgentRun, AgentStep, CandidateMetric } from "./types";

function candidateLines(candidates: CandidateMetric[]) {
  return candidates.slice(0, 4).map(
    (candidate) =>
      `${candidate.name.replace(/ Classifier| \(Baseline\)/g, "")} ${candidate.f1.toFixed(3)} F1`,
  );
}

function buildSteps(
  run: Omit<AgentRun, "steps"> & { featureCount: number; rowsUsed: number },
): AgentStep[] {
  const { profile, target, candidates, selectedAlgorithm, preprocessing, explanation, task } = run;
  const types = profile.featureTypes;

  return [
    {
      id: "inspect",
      number: "01",
      title: "Dataset Inspection",
      agent: "Data Inspection Agent",
      status: "completed",
      description: `Profiled ${profile.rows.toLocaleString()} rows across ${profile.columns} columns, inferred feature types, and verified the target distribution.`,
      details: [
        `${types.numeric} Numeric · ${types.categorical} Categorical · ${types.boolean} Boolean`,
        `Target column: ${target} · ${task === "classification" ? "classification" : "regression"} task detected`,
      ],
      reasoning: `The agent inferred ${types.numeric} numeric, ${types.categorical} categorical and ${types.boolean} boolean fields, then selected \`${target}\` as the prediction target.`,
    },
    {
      id: "prepare",
      number: "02",
      title: "Data Preprocessing",
      agent: "Data Preparation Agent",
      status: profile.missing > 0 || profile.duplicates > 0 ? "attention" : "completed",
      description:
        profile.missing > 0 || profile.duplicates > 0
          ? `Detected ${profile.missing} missing values and ${profile.duplicates} duplicate records; applied targeted cleaning.`
          : "No missing values or duplicate rows detected. Column types were validated and retained.",
      details: preprocessing.slice(0, 3),
      reasoning:
        profile.missing > 0
          ? `Median imputation was chosen because numeric columns contained ${profile.missing} gaps and skewed distributions. Categorical fields were encoded only where cardinality was low.`
          : "No imputation was needed because all columns were complete. Encoding was applied selectively to low-cardinality categorical fields.",
    },
    {
      id: "evaluate",
      number: "03",
      title: "Algorithm Evaluation",
      agent: "Algorithm Selection Agent",
      status: "completed",
      description: `Benchmarked ${candidates.length} candidate algorithms using an 80/20 stratified validation split with deterministic sampling.`,
      details: candidateLines(candidates),
      reasoning:
        "Feature scaling made distance- and gradient-based learners comparable. The agent ranked candidates by validation F1 rather than raw accuracy to avoid rewarding a majority-class shortcut.",
    },
    {
      id: "select",
      number: "04",
      title: "Model Selection",
      agent: "Evaluation Agent",
      status: "completed",
      description: `Selected ${selectedAlgorithm} after achieving the strongest validation F1-score (${candidates[0]?.f1.toFixed(3) ?? "—"}).`,
      details: [
        `Train–validation gap: ${(candidates[0]?.gap * 100).toFixed(1) ?? "—"}%`,
        `${run.featureCount} predictive features retained`,
      ],
      reasoning: explanation,
    },
    {
      id: "train",
      number: "05",
      title: "Model Training",
      agent: "Training Agent",
      status: "completed",
      description: `Trained the final model on ${run.rowsUsed.toLocaleString()} sampled rows with regularised hyperparameters.`,
      details: [`${run.featureCount} features`, "Deterministic train/test split", "Calibrated output scores"],
    },
    {
      id: "package",
      number: "06",
      title: "Final Model Generation",
      agent: "Packaging Agent",
      status: "completed",
      description: "Packaged the trained model metadata, preprocessing decisions, and evaluation summary for download.",
      details: ["Evaluation report ready", "Downloadable JSON model card"],
    },
  ];
}

export async function runAgentWorkflow(input: {
  csv: string;
  datasetName: string;
  target?: string;
}): Promise<AgentRun> {
  const table = parseCSV(input.csv);
  const automl = runAutoML(table, input.target);

  const explanation =
    (await generateExplanation({
      datasetName: input.datasetName,
      target: automl.target,
      task: automl.task,
      rows: automl.profile.rows,
      columns: automl.profile.columns,
      missing: automl.profile.missing,
      duplicates: automl.profile.duplicates,
      selectedAlgorithm: automl.selectedAlgorithm,
      f1: automl.model.f1,
      accuracy: automl.model.accuracy,
    })) ?? automl.explanation;

  const base = {
    id: `run_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    datasetName: input.datasetName,
    target: automl.target,
    task: automl.task,
    profile: automl.profile,
    candidates: automl.candidates,
    selectedAlgorithm: automl.selectedAlgorithm,
    model: automl.model,
    modelFile: `model_${input.datasetName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "_")}_v1.json`,
    explanation,
    preprocessing: automl.preprocessing,
    featureCount: automl.featureCount,
    rowsUsed: automl.rowsUsed,
  };

  const run: AgentRun = {
    id: base.id,
    createdAt: base.createdAt,
    datasetName: base.datasetName,
    target: base.target,
    task: base.task,
    profile: base.profile,
    candidates: base.candidates,
    selectedAlgorithm: base.selectedAlgorithm,
    model: base.model,
    modelFile: base.modelFile,
    explanation: base.explanation,
    preprocessing: base.preprocessing,
    steps: [],
  };

  run.steps = buildSteps(base);
  return run;
}

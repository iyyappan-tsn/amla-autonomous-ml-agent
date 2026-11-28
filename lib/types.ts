export type StepStatus = "completed" | "attention" | "in_progress" | "pending";

export interface AgentStep {
  id: string;
  number: string;
  title: string;
  agent: string;
  status: StepStatus;
  description: string;
  details?: string[];
  reasoning?: string;
}

export interface ConfusionMatrix {
  labels: string[];
  values: number[][];
}

export interface RegressionMetrics {
  r2: number;
  mae: number;
  rmse: number;
}

export interface CandidateMetric {
  name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  gap: number;
  cvScore?: number;
  selected?: boolean;
}

export interface FeatureTypes {
  numeric: number;
  categorical: number;
  boolean: number;
}

export interface DatasetProfile {
  rows: number;
  columns: number;
  missing: number;
  duplicates: number;
  rowsBeforeCleaning?: number;
  rowsTruncated?: number;
  featureTypes: FeatureTypes;
  headers: string[];
  preview: Record<string, string | number | null>[];
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  confusionMatrix?: ConfusionMatrix;
  regressionMetrics?: RegressionMetrics;
}

export interface FeatureImportance {
  feature: string;
  value: number;
}

export interface AgentRun {
  id: string;
  createdAt: string;
  datasetName: string;
  target: string;
  task: "classification" | "regression";
  profile: DatasetProfile;
  steps: AgentStep[];
  candidates: CandidateMetric[];
  selectedAlgorithm: string;
  model: ModelMetrics;
  modelFile: string;
  explanation: string;
  preprocessing: string[];
  featureCount?: number;
  rowsUsed?: number;
  featureImportance?: FeatureImportance[];
  featureImportanceMethod?: string;
  shapImageUrl?: string | null;
  artifactUrl?: string;
  agentMode?: string;
}

export interface PredictionResult {
  task?: string;
  algorithm?: string;
  predictions: Record<string, string | number | boolean | null>[];
}

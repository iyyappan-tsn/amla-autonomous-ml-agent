import type { AgentRun } from "./types";

export const DEMO_RUN: AgentRun = {
  id: "run_churn_q4_001",
  createdAt: "2026-11-27T09:42:00.000Z",
  datasetName: "customer_churn_q4.csv",
  target: "churned",
  task: "classification",
  profile: {
    rows: 14820,
    columns: 18,
    missing: 142,
    duplicates: 19,
    featureTypes: { numeric: 11, categorical: 5, boolean: 2 },
    headers: ["customer_id", "tenure_months", "monthly_spend", "support_tickets", "contract_type", "churned (target)"],
    preview: [
      { customer_id: "CUS-40812", tenure_months: 28, monthly_spend: "$84.50", support_tickets: 1, contract_type: "Annual", "churned (target)": "False" },
      { customer_id: "CUS-40813", tenure_months: 4, monthly_spend: "$112.00", support_tickets: 4, contract_type: "Monthly", "churned (target)": "True" },
      { customer_id: "CUS-40814", tenure_months: 16, monthly_spend: "NULL → $79.20", support_tickets: 0, contract_type: "Annual", "churned (target)": "False" },
      { customer_id: "CUS-40815", tenure_months: 7, monthly_spend: "$64.00", support_tickets: 5, contract_type: "Monthly", "churned (target)": "True" },
    ],
  },
  steps: [
    {
      id: "inspect",
      number: "01",
      title: "Dataset Inspection",
      agent: "Data Inspection Agent",
      status: "completed",
      description:
        "Profiled 14,820 rows across 18 columns, inferred feature types, and verified target distribution.",
      details: ["11 Numeric · 5 Categorical · 2 Boolean", "Target balance: 26.4% positive (churned)"],
      reasoning:
        "The target column `churned` has two balanced-enough classes, so the agent framed this as binary classification and reserved a stratified validation split to preserve the 26.4% positive rate.",
    },
    {
      id: "prepare",
      number: "02",
      title: "Data Preprocessing",
      agent: "Data Preparation Agent",
      status: "attention",
      description:
        "Detected 142 missing values in monthly_spend and 19 duplicate records; applied targeted cleaning.",
      details: ["142 values imputed (median)", "19 exact duplicates removed"],
      reasoning:
        "`monthly_spend` showed a right-skewed distribution, so median imputation was chosen over mean imputation to avoid distortion from high-spend enterprise accounts. Remaining numeric columns had 0% missing values and required no imputation.",
    },
    {
      id: "evaluate",
      number: "03",
      title: "Algorithm Evaluation",
      agent: "Algorithm Selection Agent",
      status: "completed",
      description:
        "Benchmarked 4 candidate classification algorithms using stratified 5-fold cross-validation.",
      details: ["Gradient Boosting 0.941 F1", "Random Forest 0.914 F1", "SVM (RBF) 0.882 F1", "Logistic Regression 0.836 F1"],
      reasoning:
        "Non-linear interactions between tenure, spend and support tickets meant linear models underfit. Tree ensembles consistently outperformed the baseline across all folds.",
    },
    {
      id: "select",
      number: "04",
      title: "Model Selection",
      agent: "Evaluation Agent",
      status: "completed",
      description:
        "Selected Gradient Boosting Classifier after achieving the highest validation F1-score (0.941).",
      details: ["+0.105 F1 vs. baseline", "+1.2% train–validation gap"],
      reasoning:
        "Gradient Boosting delivered the best F1 while keeping the train–validation gap at only 1.2%, indicating strong generalisation rather than memorisation.",
    },
    {
      id: "train",
      number: "05",
      title: "Model Training",
      agent: "Training Agent",
      status: "in_progress",
      description:
        "Training final Gradient Boosting Classifier on the full cleaned dataset with calibrated hyperparameters.",
      details: ["14,801 clean rows", "16 predictive features", "Calibrated probabilities"],
    },
    {
      id: "package",
      number: "06",
      title: "Final Model Generation",
      agent: "Packaging Agent",
      status: "pending",
      description:
        "Package trained model artifact, preprocessing transformer, and evaluation summary for download.",
    },
  ],
  candidates: [
    { name: "Gradient Boosting Classifier", accuracy: 0.946, precision: 0.944, recall: 0.938, f1: 0.941, gap: 0.012, selected: true },
    { name: "Random Forest Classifier", accuracy: 0.921, precision: 0.917, recall: 0.911, f1: 0.914, gap: 0.034 },
    { name: "Support Vector Machine (RBF)", accuracy: 0.894, precision: 0.889, recall: 0.875, f1: 0.882, gap: 0.021 },
    { name: "Logistic Regression (Baseline)", accuracy: 0.85, precision: 0.842, recall: 0.83, f1: 0.836, gap: 0.006 },
  ],
  selectedAlgorithm: "Gradient Boosting Classifier",
  model: { accuracy: 0.946, precision: 0.944, recall: 0.938, f1: 0.941 },
  modelFile: "model_churn_gb_v1.pkl · 18.4 MB",
  explanation:
    "The AI agent evaluated 4 candidate classifiers under 5-fold cross-validation and selected Gradient Boosting for its superior F1-score (0.941) and minimal overfitting (+1.2% train-validation gap).",
  preprocessing: [
    "Imputed 142 missing values in monthly_spend using the column median.",
    "Removed 19 exact duplicate rows prior to stratified splitting.",
    "One-hot encoded 5 categorical columns; excluded customer_id to prevent leakage.",
    "Numeric distributions fell within expected business ranges; no clipping was applied.",
  ],
};

export const DEMO_PREPROCESSING = DEMO_RUN.preprocessing;

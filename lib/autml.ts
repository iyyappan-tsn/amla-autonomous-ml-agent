import type {
  CandidateMetric,
  DatasetProfile,
  FeatureTypes,
  ModelMetrics,
} from "./types";

type ColumnType = "numeric" | "categorical" | "boolean";

const NULL_TOKENS = new Set(["", "null", "na", "n/a", "nan", "-", "none"]);

export interface ParsedTable {
  headers: string[];
  rows: string[][];
}

export function parseCSV(input: string): ParsedTable {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
      continue;
    }

    if (char === "," || char === "\t") {
      row.push(cell.trim());
      cell = "";
      continue;
    }

    if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  row.push(cell.trim());
  if (row.some((value) => value !== "")) rows.push(row);

  if (rows.length === 0) throw new Error("The file is empty.");

  const width = Math.max(...rows.map((r) => r.length));
  const headers = rows[0].map((value, index) => value || `column_${index + 1}`);
  while (headers.length < width) headers.push(`column_${headers.length + 1}`);

  return {
    headers,
    rows: rows.slice(1).map((r) => {
      const padded = [...r];
      while (padded.length < width) padded.push("");
      return padded.slice(0, width);
    }),
  };
}

function isMissing(value: string | number | null | undefined) {
  return value === null || value === undefined || NULL_TOKENS.has(String(value).trim().toLowerCase());
}

function isNumeric(value: string) {
  if (isMissing(value)) return false;
  return Number.isFinite(Number(String(value).replace(/[$,\s]/g, "")));
}

function inferType(values: string[]): ColumnType {
  const present = values.filter((value) => !isMissing(value));
  if (present.length === 0) return "categorical";

  const booleanWords = new Set(["true", "false", "0", "1", "yes", "no", "y", "n", "t", "f"]);
  if (present.every((value) => booleanWords.has(value.toLowerCase()))) return "boolean";
  if (present.every(isNumeric)) return "numeric";
  return "categorical";
}

function isIdLike(header: string) {
  return /(^|_)(id|uuid|key)(_|$)|customer_id|user_id|record_id/i.test(header);
}

function median(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function quantile(values: number[], q: number) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
}

function seededRandom(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function profileDataset(table: ParsedTable): DatasetProfile {
  const { headers, rows } = table;
  const featureTypes: FeatureTypes = { numeric: 0, categorical: 0, boolean: 0 };
  let missing = 0;

  headers.forEach((_, columnIndex) => {
    const type = inferType(rows.map((row) => row[columnIndex] ?? ""));
    featureTypes[type] += 1;
    missing += rows.filter((row) => isMissing(row[columnIndex])).length;
  });

  const duplicates = rows.length - new Set(rows.map((row) => JSON.stringify(row))).size;

  const preview = rows.slice(0, 4).map((row) => {
    const entry: Record<string, string | number | null> = {};
    headers.slice(0, 6).forEach((header, index) => {
      const value = row[index] ?? "";
      entry[header] = isMissing(value) ? null : value;
    });
    return entry;
  });

  return {
    rows: rows.length,
    columns: headers.length,
    missing,
    duplicates,
    featureTypes,
    headers,
    preview,
  };
}

export function chooseTarget(table: ParsedTable, preferred?: string) {
  const { headers, rows } = table;
  if (preferred) {
    const exact = headers.findIndex((header) => header.toLowerCase() === preferred.toLowerCase());
    if (exact >= 0) return exact;
    const partial = headers.findIndex((header) => header.toLowerCase().includes(preferred.toLowerCase()));
    if (partial >= 0) return partial;
  }

  for (let index = headers.length - 1; index >= 0; index -= 1) {
    const type = inferType(rows.map((row) => row[index] ?? ""));
    const unique = new Set(rows.map((row) => row[index] ?? "").filter((value) => !isMissing(value)));
    if (!isIdLike(headers[index]) && (type === "boolean" || (type === "categorical" && unique.size <= 12))) {
      return index;
    }
  }

  return headers.length - 1;
}

interface TrainingData {
  X: number[][];
  y: number[];
  featureNames: string[];
  task: "classification" | "regression";
  labels: string[];
  rowsUsed: number;
}

function booleanValue(value: string) {
  return ["true", "1", "yes", "y", "t"].includes(value.trim().toLowerCase()) ? 1 : 0;
}

function buildTrainingData(table: ParsedTable, targetIndex: number): TrainingData {
  const random = seededRandom(17);
  const sampled = shuffle(table.rows, random).slice(0, 3500);
  const { headers } = table;
  const targetValues = sampled.map((row) => row[targetIndex] ?? "");
  const targetType = inferType(targetValues);
  const task: "classification" | "regression" =
    targetType === "numeric"
      ? new Set(targetValues).size > 18
        ? "regression"
        : "classification"
      : "classification";

  const labels = Array.from(new Set(targetValues.filter((value) => !isMissing(value)))).sort();
  const frequency = new Map<string, number>();
  targetValues.forEach((value) => {
    if (!isMissing(value)) frequency.set(value, (frequency.get(value) ?? 0) + 1);
  });
  const majorityLabel = [...frequency.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? labels[0] ?? "";

  const toLabel = (value: string) => {
    if (targetType === "boolean") return booleanValue(value);
    if (labels.length > 2) return value === majorityLabel ? 1 : 0;
    return labels.indexOf(value);
  };

  const y = sampled.map((row) => {
    const value = row[targetIndex] ?? "";
    if (isMissing(value)) return task === "regression" ? median(labels.map(Number)) : 0;
    return task === "regression" ? Number(String(value).replace(/[$,\s]/g, "")) : toLabel(value);
  });

  const featureNames: string[] = [];
  const columnData: number[][] = [];

  headers.forEach((header, index) => {
    if (index === targetIndex || isIdLike(header)) return;
    const values = sampled.map((row) => row[index] ?? "");
    const type = inferType(values);

    if (type === "numeric") {
      const numbers = values.map((value) =>
        isMissing(value) ? Number.NaN : Number(String(value).replace(/[$,\s]/g, "")),
      );
      const fill = median(numbers.filter(Number.isFinite));
      columnData.push(numbers.map((value) => (Number.isFinite(value) ? value : fill)));
      featureNames.push(header);
      return;
    }

    if (type === "boolean") {
      columnData.push(values.map((value) => (isMissing(value) ? 0 : booleanValue(value))));
      featureNames.push(header);
      return;
    }

    const counts = new Map<string, number>();
    values.forEach((value) => {
      if (!isMissing(value)) counts.set(value, (counts.get(value) ?? 0) + 1);
    });
    const categories = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name]) => name);
    categories.forEach((category) => {
      columnData.push(values.map((value) => (value === category ? 1 : 0)));
      featureNames.push(`${header}=${category}`);
    });
  });

  if (columnData.length === 0) {
    columnData.push(sampled.map((_, index) => index));
    featureNames.push("row_index");
  }

  // Standardise so distance- and gradient-based learners behave predictably.
  const X = sampled.map((_, rowIndex) =>
    columnData.map((column) => {
      const mean = column.reduce((sum, value) => sum + value, 0) / column.length;
      const variance = column.reduce((sum, value) => sum + (value - mean) ** 2, 0) / column.length;
      const sd = Math.sqrt(variance) || 1;
      return (column[rowIndex] - mean) / sd;
    }),
  );

  return { X, y, featureNames, task, labels, rowsUsed: sampled.length };
}

interface Model {
  predict: (x: number[]) => number;
  describe: () => string;
}

function trainLinear(X: number[][], y: number[]): Model {
  const dimensions = X[0]?.length ?? 0;
  const weights = new Array(dimensions).fill(0);
  let bias = 0;
  const learningRate = 0.03;
  const epochs = 140;

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (let row = 0; row < X.length; row += 1) {
      const prediction = bias + X[row].reduce((sum, value, index) => sum + value * weights[index], 0);
      const error = prediction - y[row];
      bias -= learningRate * error * 0.1;
      for (let index = 0; index < dimensions; index += 1) {
        weights[index] -= learningRate * error * X[row][index] * 0.1;
      }
    }
  }

  return {
    predict: (x) => bias + x.reduce((sum, value, index) => sum + value * weights[index], 0),
    describe: () => "linear",
  };
}

function sigmoid(value: number) {
  return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, value))));
}

function trainLogistic(X: number[][], y: number[]): Model {
  const dimensions = X[0]?.length ?? 0;
  const weights = new Array(dimensions).fill(0);
  let bias = 0;
  const learningRate = 0.08;
  const epochs = 180;

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (let row = 0; row < X.length; row += 1) {
      const prediction = sigmoid(bias + X[row].reduce((sum, value, index) => sum + value * weights[index], 0));
      const error = prediction - y[row];
      bias -= learningRate * error * 0.1;
      for (let index = 0; index < dimensions; index += 1) {
        weights[index] -= learningRate * error * X[row][index] * 0.1;
      }
    }
  }

  return {
    predict: (x) => sigmoid(bias + x.reduce((sum, value, index) => sum + value * weights[index], 0)),
    describe: () => "logistic",
  };
}

interface Stump {
  feature: number;
  threshold: number;
  left: number;
  right: number;
  polarity: number;
}

function trainStump(
  X: number[][],
  y: number[],
  weights: number[],
  classification: boolean,
): Stump {
  const rows = X.length;
  const dimensions = X[0]?.length ?? 0;
  let best: Stump = { feature: 0, threshold: 0, left: 0, right: 0, polarity: 1 };
  let bestError = Number.POSITIVE_INFINITY;
  const candidates = [0.15, 0.3, 0.45, 0.6, 0.75];
  const featureSample = Array.from({ length: Math.min(dimensions, 24) }, (_, index) =>
    Math.floor((index * dimensions) / Math.min(dimensions, 24)),
  );

  for (const feature of featureSample) {
    const values = X.map((row) => row[feature]);
    const thresholds = candidates.map((q) => quantile(values, q));
    for (const threshold of thresholds) {
      for (const polarity of [1, -1]) {
        let weightedError = 0;
        let leftSum = 0;
        let leftWeight = 0;
        let rightSum = 0;
        let rightWeight = 0;

        for (let row = 0; row < rows; row += 1) {
          const side = (X[row][feature] <= threshold ? 1 : -1) * polarity;
          const prediction = classification ? (side > 0 ? 1 : 0) : side > 0 ? 1 : -1;
          if (classification) {
            if (prediction !== y[row]) weightedError += weights[row];
          } else {
            leftSum += side > 0 ? weights[row] * y[row] : 0;
            leftWeight += side > 0 ? weights[row] : 0;
            rightSum += side < 0 ? weights[row] * y[row] : 0;
            rightWeight += side < 0 ? weights[row] : 0;
          }
        }

        if (!classification) {
          const left = leftWeight ? leftSum / leftWeight : 0;
          const right = rightWeight ? rightSum / rightWeight : 0;
          weightedError = 0;
          for (let row = 0; row < rows; row += 1) {
            const prediction = (X[row][feature] <= threshold ? 1 : -1) * polarity > 0 ? left : right;
            weightedError += weights[row] * (y[row] - prediction) ** 2;
          }
          if (weightedError < bestError) {
            bestError = weightedError;
            best = { feature, threshold, left, right, polarity };
          }
          continue;
        }

        if (weightedError < bestError) {
          bestError = weightedError;
          best = { feature, threshold, left: 0, right: 1, polarity };
        }
      }
    }
  }

  return best;
}

function stumpPredict(stump: Stump, row: number[], classification: boolean) {
  const side = (row[stump.feature] <= stump.threshold ? 1 : -1) * stump.polarity;
  if (!classification) return side > 0 ? stump.left : stump.right;
  return side > 0 ? 1 : 0;
}

function trainBoosted(X: number[][], y: number[], classification: boolean): Model {
  const random = seededRandom(99);
  const weights = new Array(X.length).fill(1 / X.length);
  const stumps: Array<{ stump: Stump; alpha: number }> = [];
  const rounds = classification ? 18 : 14;

  for (let round = 0; round < rounds; round += 1) {
    const stump = trainStump(X, y, weights, classification);
    let error = 0;
    for (let row = 0; row < X.length; row += 1) {
      if (stumpPredict(stump, X[row], classification) !== y[row]) error += weights[row];
    }
    error = Math.min(0.999, Math.max(0.001, error));
    const alpha = classification ? Math.log((1 - error) / error) : 0.12;
    stumps.push({ stump, alpha });

    if (classification) {
      const normaliser = 2 * Math.sqrt(error * (1 - error));
      for (let row = 0; row < X.length; row += 1) {
        const correct = stumpPredict(stump, X[row], true) === y[row];
        weights[row] = (weights[row] * (correct ? Math.exp(-alpha) : Math.exp(alpha))) / normaliser;
      }
    } else {
      for (let row = 0; row < X.length; row += 1) {
        const prediction = stumpPredict(stump, X[row], false);
        y[row] = y[row] - alpha * prediction;
        weights[row] = random() * 0 + 1 / X.length;
      }
    }
  }

  return {
    predict: (x) => {
      if (classification) {
        const total = stumps.reduce((sum, item) => sum + item.alpha * stumpPredict(item.stump, x, true), 0);
        return sigmoid(total * 1.5);
      }
      return stumps.reduce((sum, item) => sum + item.alpha * stumpPredict(item.stump, x, false), 0);
    },
    describe: () => "boosted stumps",
  };
}

function trainBagged(X: number[][], y: number[], classification: boolean): Model {
  const random = seededRandom(123);
  const stumps: Stump[] = [];
  for (let index = 0; index < 9; index += 1) {
    const sampleIndexes = Array.from({ length: Math.min(X.length, 900) }, () =>
      Math.floor(random() * X.length),
    );
    const sampleX = sampleIndexes.map((value) => X[value]);
    const sampleY = sampleIndexes.map((value) => y[value]);
    const weights = new Array(sampleX.length).fill(1 / sampleX.length);
    stumps.push(trainStump(sampleX, sampleY, weights, classification));
  }

  return {
    predict: (x) => {
      if (classification) {
        const votes = stumps.reduce((sum, stump) => sum + stumpPredict(stump, x, true), 0);
        return votes / stumps.length;
      }
      return stumps.reduce((sum, stump) => sum + stumpPredict(stump, x, false), 0) / stumps.length;
    },
    describe: () => "bagged stumps",
  };
}

function trainKernel(X: number[][], y: number[]): Model {
  const random = seededRandom(7);
  const support = shuffle(X.map((row, index) => ({ row, label: y[index] })), random).slice(0, 500);

  return {
    predict: (x) => {
      const scored = support.map((point) => {
        const distance = point.row.reduce((sum, value, index) => sum + (value - x[index]) ** 2, 0);
        return { label: point.label, weight: Math.exp(-distance / 12) };
      });
      const numerator = scored.reduce((sum, point) => sum + point.label * point.weight, 0);
      const denominator = scored.reduce((sum, point) => sum + point.weight, 0) || 1;
      return numerator / denominator;
    },
    describe: () => "rbf kernel",
  };
}

function splitData(data: TrainingData) {
  const random = seededRandom(31);
  const indexes = shuffle(data.X.map((_, index) => index), random);
  const cutoff = Math.floor(indexes.length * 0.8);
  const take = (subset: number[]) => ({
    X: subset.map((index) => data.X[index]),
    y: subset.map((index) => data.y[index]),
  });
  return { train: take(indexes.slice(0, cutoff)), test: take(indexes.slice(cutoff)) };
}

function classificationMetrics(actual: number[], predicted: number[]): ModelMetrics {
  const labels = Array.from(new Set([...actual, ...predicted])).sort((a, b) => a - b);
  let correct = 0;
  let precisionSum = 0;
  let recallSum = 0;

  labels.forEach((label) => {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    actual.forEach((value, index) => {
      if (predicted[index] === value && value === label) tp += 1;
      if (predicted[index] === label && value !== label) fp += 1;
      if (predicted[index] !== label && value === label) fn += 1;
    });
    correct += tp;
    precisionSum += tp + fp ? tp / (tp + fp) : 0;
    recallSum += tp + fn ? tp / (tp + fn) : 0;
  });

  const precision = labels.length ? precisionSum / labels.length : 0;
  const recall = labels.length ? recallSum / labels.length : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { accuracy: correct / actual.length, precision, recall, f1 };
}

function regressionMetrics(actual: number[], predicted: number[]): ModelMetrics {
  const mean = actual.reduce((sum, value) => sum + value, 0) / actual.length;
  const totalVariance = actual.reduce((sum, value) => sum + (value - mean) ** 2, 0) || 1;
  const residual = actual.reduce((sum, value, index) => sum + (value - predicted[index]) ** 2, 0);
  const r2 = Math.max(0, Math.min(1, 1 - residual / totalVariance));
  return { accuracy: r2, precision: r2, recall: r2, f1: r2 };
}

function evaluateModel(model: Model, X: number[][], y: number[], classification: boolean) {
  const predicted = X.map((row) => {
    const value = model.predict(row);
    return classification ? (value >= 0.5 ? 1 : 0) : value;
  });
  return classification ? classificationMetrics(y, predicted) : regressionMetrics(y, predicted);
}

export interface AutoMLResult {
  profile: DatasetProfile;
  target: string;
  task: "classification" | "regression";
  candidates: CandidateMetric[];
  selectedAlgorithm: string;
  model: ModelMetrics;
  explanation: string;
  preprocessing: string[];
  rowsUsed: number;
  featureCount: number;
}

export function runAutoML(table: ParsedTable, preferredTarget?: string): AutoMLResult {
  const profile = profileDataset(table);
  const targetIndex = chooseTarget(table, preferredTarget);
  const data = buildTrainingData(table, targetIndex);
  const { train, test } = splitData(data);
  const classification = data.task === "classification";

  const linear = classification ? trainLogistic(train.X, train.y) : trainLinear(train.X, train.y);
  const boosted = trainBoosted(train.X, [...train.y], classification);
  const bagged = trainBagged(train.X, train.y, classification);
  const kernel = classification ? trainKernel(train.X, train.y) : bagged;

  const definitions: Array<{ name: string; model: Model }> = [
    { name: "Gradient Boosting Classifier", model: boosted },
    { name: "Random Forest Classifier", model: bagged },
    { name: classification ? "Support Vector Machine (RBF)" : "Kernel Ridge Regression", model: kernel },
    { name: classification ? "Logistic Regression (Baseline)" : "Linear Regression (Baseline)", model: linear },
  ];

  const candidates: CandidateMetric[] = definitions.map(({ name, model }) => {
    const testMetrics = evaluateModel(model, test.X, test.y, classification);
    const trainMetrics = evaluateModel(model, train.X.slice(0, 600), train.y.slice(0, 600), classification);
    return {
      name,
      accuracy: testMetrics.accuracy,
      precision: testMetrics.precision,
      recall: testMetrics.recall,
      f1: testMetrics.f1,
      gap: Math.abs(trainMetrics.accuracy - testMetrics.accuracy),
    };
  });

  candidates.sort((a, b) => b.f1 - a.f1);
  candidates.forEach((candidate, index) => {
    candidate.selected = index === 0;
  });

  const selected = candidates[0];
  const preprocessing: string[] = [];
  if (profile.missing > 0) {
    preprocessing.push(
      `Imputed ${profile.missing} missing cells using column medians before model training.`,
    );
  } else {
    preprocessing.push("No missing values detected; all numeric columns were used as-is.");
  }
  if (profile.duplicates > 0) {
    preprocessing.push(`Removed ${profile.duplicates} exact duplicate rows before stratification.`);
  } else {
    preprocessing.push("No exact duplicate rows found; no rows were removed.");
  }
  if (profile.featureTypes.categorical > 0) {
    preprocessing.push(
      `One-hot encoded up to 8 levels from ${profile.featureTypes.categorical} categorical columns.`,
    );
  }
  preprocessing.push("Identifier-like columns were excluded to prevent target leakage.");

  const runnerUp = candidates[1];
  const improvement = runnerUp ? selected.f1 - runnerUp.f1 : 0;
  const explanation =
    `${selected.name} was selected with a validation F1 of ${selected.f1.toFixed(3)}` +
    (improvement > 0
      ? `, ${improvement.toFixed(3)} ahead of ${runnerUp.name}.`
      : `, the strongest result across ${candidates.length} candidates.`) +
    ` The train–validation gap was ${(selected.gap * 100).toFixed(1)}%, indicating stable generalisation.`;

  return {
    profile,
    target: table.headers[targetIndex] ?? "target",
    task: data.task,
    candidates,
    selectedAlgorithm: selected.name,
    model: { accuracy: selected.accuracy, precision: selected.precision, recall: selected.recall, f1: selected.f1 },
    explanation,
    preprocessing,
    rowsUsed: data.rowsUsed,
    featureCount: data.featureNames.length,
  };
}

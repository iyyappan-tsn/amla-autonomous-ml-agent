import io
import json
import math
import re
import uuid
from pathlib import Path
from typing import Any, Dict, List, Tuple

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor, RandomForestClassifier, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
)
from sklearn.model_selection import KFold, StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from . import store


MAX_ROWS = 5000
RANDOM_STATE = 42


def json_safe(value: Any) -> Any:
    if isinstance(value, dict):
        return {str(k): json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(v) for v in value]
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return float(value)
    if isinstance(value, (np.bool_,)):
        return bool(value)
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    return value


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", value.lower()).strip("_") or "dataset"


def parse_csv(csv_text: str) -> pd.DataFrame:
    if not isinstance(csv_text, str) or not csv_text.strip():
        raise ValueError("A non-empty CSV payload is required.")
    raw = pd.read_csv(io.StringIO(csv_text))
    if raw.empty or raw.shape[1] == 0:
        raise ValueError("The dataset has no rows or columns.")
    duplicates = int(raw.duplicated().sum())
    rows_before = int(len(raw))
    frame = raw.drop_duplicates().head(MAX_ROWS).reset_index(drop=True)
    frame.attrs["duplicates_removed"] = duplicates
    frame.attrs["rows_before_cleaning"] = rows_before
    frame.attrs["rows_truncated"] = max(0, rows_before - duplicates - len(frame))
    return frame


def profile_dataset(frame: pd.DataFrame) -> Dict[str, Any]:
    numeric = int(frame.select_dtypes(include=[np.number]).shape[1])
    categorical = int(frame.select_dtypes(include=["object", "category"]).shape[1])
    boolean = int(frame.select_dtypes(include=["bool"]).shape[1])
    preview = []
    for _, row in frame.head(4).iterrows():
        preview.append({str(k): (None if pd.isna(v) else json_safe(v)) for k, v in row.items()})
    return json_safe({
        "rows": int(frame.shape[0]),
        "columns": int(frame.shape[1]),
        "missing": int(frame.isna().sum().sum()),
        "duplicates": int(frame.attrs.get("duplicates_removed", 0)),
        "rowsBeforeCleaning": int(frame.attrs.get("rows_before_cleaning", frame.shape[0])),
        "rowsTruncated": int(frame.attrs.get("rows_truncated", 0)),
        "featureTypes": {"numeric": numeric, "categorical": categorical, "boolean": boolean},
        "headers": [str(c) for c in frame.columns],
        "preview": preview,
    })


def choose_target(frame: pd.DataFrame, preferred: str | None = None) -> str:
    columns = [str(c) for c in frame.columns]
    if preferred:
        for column in columns:
            if column.lower() == preferred.lower():
                return column
        for column in columns:
            if preferred.lower() in column.lower():
                return column
        raise ValueError(f"Target column '{preferred}' was not found.")

    for column in reversed(columns):
        series = frame[column]
        unique = int(series.nunique(dropna=True))
        if series.dtype == bool or str(series.dtype).startswith("bool"):
            return column
        if series.dtype == object and 1 < unique <= 20:
            return column
        if pd.api.types.is_numeric_dtype(series) and 1 < unique <= 2:
            return column
    return columns[-1]


def drop_leakage_columns(X: pd.DataFrame, target: str) -> Tuple[pd.DataFrame, List[str]]:
    dropped: List[str] = []
    for column in X.columns:
        if str(column) == str(target):
            continue
        name = str(column).lower()
        unique = int(X[column].nunique(dropna=True))
        looks_like_id = any(token in name for token in ("id", "uuid", "guid", "email", "phone", "ssn"))
        if unique <= 1 or (looks_like_id and unique >= max(10, int(len(X) * 0.85))):
            dropped.append(str(column))
    if dropped:
        X = X.drop(columns=dropped)
    return X, dropped


def detect_task(series: pd.Series) -> str:
    if series.dtype == bool or str(series.dtype).startswith("bool") or series.dtype == object:
        return "classification"
    unique = int(series.nunique(dropna=True))
    return "classification" if unique <= max(2, min(20, int(len(series) * 0.05))) else "regression"


def build_preprocessor(X: pd.DataFrame) -> Tuple[ColumnTransformer, List[str]]:
    numeric_cols = X.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = [c for c in X.columns if c not in numeric_cols]
    numeric = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    categorical = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ])
    preprocessor = ColumnTransformer([
        ("num", numeric, numeric_cols),
        ("cat", categorical, categorical_cols),
    ])
    return preprocessor, numeric_cols + categorical_cols


def candidate_estimators(task: str) -> List[Tuple[str, Any]]:
    if task == "classification":
        candidates: List[Tuple[str, Any]] = [
            ("Logistic Regression (Baseline)", LogisticRegression(max_iter=1000, random_state=RANDOM_STATE)),
            ("Random Forest Classifier", RandomForestClassifier(n_estimators=180, max_depth=8, random_state=RANDOM_STATE, n_jobs=-1)),
            ("Gradient Boosting Classifier", GradientBoostingClassifier(n_estimators=120, learning_rate=0.08, max_depth=3, random_state=RANDOM_STATE)),
        ]
        try:
            from xgboost import XGBClassifier

            candidates.append(("XGBoost Classifier", XGBClassifier(n_estimators=140, max_depth=4, learning_rate=0.08, subsample=0.9, eval_metric="logloss", random_state=RANDOM_STATE, n_jobs=-1)))
        except Exception:
            pass
        return candidates

    candidates = [
        ("Linear Regression (Baseline)", Ridge(alpha=1.0)),
        ("Random Forest Regressor", RandomForestRegressor(n_estimators=180, max_depth=8, random_state=RANDOM_STATE, n_jobs=-1)),
        ("Gradient Boosting Regressor", GradientBoostingRegressor(n_estimators=120, learning_rate=0.08, max_depth=3, random_state=RANDOM_STATE)),
    ]
    try:
        from xgboost import XGBRegressor

        candidates.append(("XGBoost Regressor", XGBRegressor(n_estimators=140, max_depth=4, learning_rate=0.08, subsample=0.9, random_state=RANDOM_STATE, n_jobs=-1)))
    except Exception:
        pass
    return candidates


def _classification_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, Any]:
    labels = sorted(set(y_true.tolist()) | set(y_pred.tolist()))
    matrix = confusion_matrix(y_true, y_pred, labels=labels)
    return json_safe({
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, average="weighted", zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, average="weighted", zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, average="weighted", zero_division=0)),
        "confusionMatrix": {
            "labels": [str(label) for label in labels],
            "values": matrix.tolist(),
        },
    })


def _regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, Any]:
    r2 = float(r2_score(y_true, y_pred))
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    return json_safe({
        "accuracy": r2,
        "precision": r2,
        "recall": r2,
        "f1": r2,
        "regressionMetrics": {"r2": r2, "mae": mae, "rmse": rmse},
    })


def _shap_report(pipeline: Pipeline, X_test: pd.DataFrame, run_id: str) -> Dict[str, Any]:
    try:
        preprocessor = pipeline.named_steps["preprocess"]
        model = pipeline.named_steps["model"]
        transformed = preprocessor.transform(X_test)
        if hasattr(transformed, "toarray"):
            transformed = transformed.toarray()
        transformed = np.asarray(transformed, dtype=float)
        names = [str(name) for name in preprocessor.get_feature_names_out()]
        sample = transformed[: min(120, transformed.shape[0])]
        if isinstance(model, (LogisticRegression, Ridge)):
            explainer = shap.LinearExplainer(model, sample)
        else:
            explainer = shap.TreeExplainer(model)
        values = explainer.shap_values(sample)
        if isinstance(values, list):
            values = np.mean(np.abs(np.stack(values, axis=0)), axis=0)
        values = np.asarray(values, dtype=float)
        if values.ndim == 3:
            values = np.mean(np.abs(values), axis=2)
        elif values.ndim == 1:
            values = values.reshape(-1, 1)
        mean_abs = np.mean(np.abs(values), axis=0)
        importance = [
            {"feature": name, "value": float(score)}
            for name, score in zip(names, mean_abs)
        ]
        importance = sorted(importance, key=lambda item: item["value"], reverse=True)[:12]

        plt.figure(figsize=(8, 5))
        shap.summary_plot(values, sample, feature_names=names, show=False, plot_type="bar", max_display=12)
        plt.tight_layout()
        path = store.shap_path_for(run_id)
        path.parent.mkdir(parents=True, exist_ok=True)
        plt.savefig(path, dpi=120, bbox_inches="tight")
        plt.close()
        method = "shap (linear)" if isinstance(model, (LogisticRegression, Ridge)) else "shap (tree)"
        return {"importance": importance, "imageUrl": f"/api/runs/{run_id}/shap.png", "method": method}
    except Exception as exc:
        return {"importance": [], "imageUrl": None, "method": "unavailable", "error": str(exc)[:200]}


def train_and_evaluate(frame: pd.DataFrame, target: str, run_id: str) -> Dict[str, Any]:
    X_raw = frame.drop(columns=[target])
    X, dropped_columns = drop_leakage_columns(X_raw, target)
    if X.shape[1] == 0:
        X = X_raw
        dropped_columns = []
    y = frame[target]
    task = detect_task(y)
    y_values = y.to_numpy()

    stratify = y_values if task == "classification" and pd.Series(y_values).value_counts().min() >= 2 else None
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_values, test_size=0.2, random_state=RANDOM_STATE, stratify=stratify
    )

    preprocessor, _ = build_preprocessor(X_train)
    candidates: List[Dict[str, Any]] = []
    pipelines: Dict[str, Pipeline] = {}

    cv = (
        StratifiedKFold(n_splits=3, shuffle=True, random_state=RANDOM_STATE)
        if task == "classification" and pd.Series(y_train).value_counts().min() >= 3
        else KFold(n_splits=3, shuffle=True, random_state=RANDOM_STATE)
    )
    scoring = "f1_weighted" if task == "classification" else "r2"

    for name, estimator in candidate_estimators(task):
        pipeline = Pipeline([("preprocess", preprocessor), ("model", estimator)])
        try:
            scores = cross_val_score(pipeline, X_train, y_train, cv=cv, scoring=scoring, n_jobs=1)
            cv_score = float(np.mean(scores))
        except Exception:
            cv_score = 0.0
        pipeline.fit(X_train, y_train)
        predictions = pipeline.predict(X_test)
        metrics = _classification_metrics(y_test, predictions) if task == "classification" else _regression_metrics(y_test, predictions)
        train_predictions = pipeline.predict(X_train)
        train_metrics = _classification_metrics(y_train, train_predictions) if task == "classification" else _regression_metrics(y_train, train_predictions)
        candidates.append(json_safe({
            "name": name,
            "accuracy": metrics["accuracy"],
            "precision": metrics["precision"],
            "recall": metrics["recall"],
            "f1": metrics["f1"],
            "cvScore": cv_score,
            "gap": abs(float(train_metrics["f1"]) - float(metrics["f1"])),
            "selected": False,
        }))
        pipelines[name] = pipeline

    if not candidates:
        raise ValueError("No candidate model could be trained.")

    for candidate in candidates:
        candidate["selected"] = False
    candidates.sort(key=lambda item: (item["cvScore"], item["f1"]), reverse=True)
    candidates[0]["selected"] = True
    best_name = candidates[0]["name"]
    best_pipeline = pipelines[best_name]
    test_predictions = best_pipeline.predict(X_test)
    best_metrics = _classification_metrics(y_test, test_predictions) if task == "classification" else _regression_metrics(y_test, test_predictions)

    transformed_names = [str(name) for name in best_pipeline.named_steps["preprocess"].get_feature_names_out()]
    perm = permutation_importance(
        best_pipeline,
        X_test,
        y_test,
        scoring=scoring,
        n_repeats=3,
        random_state=RANDOM_STATE,
        n_jobs=1,
    )
    permutation_importances = [
        {"feature": name, "value": float(score)}
        for name, score in zip(transformed_names, perm.importances_mean)
    ]
    permutation_importances = sorted(permutation_importances, key=lambda item: item["value"], reverse=True)[:12]

    shap_report = _shap_report(best_pipeline, X_test, run_id)
    artifact_path = store.artifact_path_for(run_id)
    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": best_pipeline,
            "metadata": {
                "target": target,
                "task": task,
                "algorithm": best_name,
                "feature_names": [str(c) for c in X.columns],
                "created_at": uuid.uuid4().hex,
            },
        },
        artifact_path,
    )

    return json_safe({
        "task": task,
        "candidates": candidates,
        "selectedAlgorithm": best_name,
        "model": best_metrics,
        "featureCount": len(transformed_names),
        "rowsUsed": int(len(X_train) + len(X_test)),
        "droppedColumns": dropped_columns,
        "featureImportance": shap_report["importance"] or permutation_importances,
        "featureImportanceMethod": shap_report["method"],
        "shapImageUrl": shap_report.get("imageUrl"),
        "permutationImportance": permutation_importances,
        "artifactPath": str(artifact_path),
    })


def load_model(run_id: str) -> Tuple[Any, Dict[str, Any]]:
    path = store.artifact_path_for(run_id)
    if not path.exists():
        raise FileNotFoundError(f"No model artifact exists for run '{run_id}'.")
    bundle = joblib.load(path)
    return bundle["pipeline"], bundle.get("metadata", {})


def predict_rows(run_id: str, records: List[Dict[str, Any]]) -> Dict[str, Any]:
    pipeline, metadata = load_model(run_id)
    frame = pd.DataFrame(records)
    required = metadata.get("feature_names", [])
    missing = [column for column in required if column not in frame.columns]
    if missing:
        raise ValueError(f"Missing prediction columns: {', '.join(missing)}")
    frame = frame[required]
    predictions = pipeline.predict(frame)
    output = []
    for index, value in enumerate(predictions):
        row = dict(records[index])
        row["prediction"] = json_safe(value)
        try:
            probabilities = pipeline.predict_proba(frame.iloc[[index]])[0]
            row["confidence"] = float(np.max(probabilities))
        except Exception:
            pass
        output.append(json_safe(row))
    return {"task": metadata.get("task"), "algorithm": metadata.get("algorithm"), "predictions": output}


def predict_csv(run_id: str, csv_text: str) -> str:
    frame = pd.read_csv(io.StringIO(csv_text))
    result = predict_rows(run_id, frame.to_dict(orient="records"))
    output = pd.DataFrame(result["predictions"])
    buffer = io.StringIO()
    output.to_csv(buffer, index=False)
    return buffer.getvalue()

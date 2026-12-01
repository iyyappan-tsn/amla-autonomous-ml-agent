import json
import os
import re
from typing import Any, Dict, Optional, Tuple

import requests

from . import ml, store

SYSTEM_PROMPT = """You are the AMLA data analyst for one completed machine-learning run.
Answer the user's question strictly from the supplied run facts (JSON context).
Use exact numbers from the context. Do not invent data, rows, columns, metrics, or explanations.
If the answer is not available in the context, say what is missing and suggest a relevant question.
Be concise, practical and plain-language. Prefer two short paragraphs or a short bullet list."""

GROQ_BASE_URL = "https://api.groq.com/openai/v1"
GROQ_MODEL = "openai/gpt-oss-20b"
FREE_QA_URL = "https://text.pollinations.ai/openai"
FREE_QA_MODEL = "openai"
_DISABLED_FLAGS = {"0", "false", "no", "off"}


def _context(run: Dict[str, Any]) -> Dict[str, Any]:
    profile = run.get("profile", {}) or {}
    return ml.json_safe(
        {
            "dataset": run.get("datasetName"),
            "target": run.get("target"),
            "task": run.get("task"),
            "rowsUsed": run.get("rowsUsed") or profile.get("rows"),
            "columns": profile.get("columns"),
            "missingValues": profile.get("missing"),
            "duplicatesRemoved": profile.get("duplicates"),
            "featureTypes": profile.get("featureTypes"),
            "headers": profile.get("headers"),
            "previewRows": (profile.get("preview") or [])[:8],
            "selectedAlgorithm": run.get("selectedAlgorithm"),
            "modelMetrics": run.get("model"),
            "candidates": run.get("candidates"),
            "featureImportance": (run.get("featureImportance") or [])[:15],
            "featureImportanceMethod": run.get("featureImportanceMethod"),
            "preprocessing": run.get("preprocessing"),
            "explanation": run.get("explanation"),
            "agentMode": run.get("agentMode"),
        }
    )


def _context_text(run: Dict[str, Any], limit: int = 12000) -> str:
    """Keep the prompt inside the free provider's 16,000-character request limit."""
    data = _context(run)
    text = json.dumps(data, ensure_ascii=False)
    if len(text) <= limit:
        return text

    data["previewRows"] = (data.get("previewRows") or [])[:3]
    data["featureImportance"] = (data.get("featureImportance") or [])[:8]
    data["candidates"] = (data.get("candidates") or [])[:6]
    text = json.dumps(data, ensure_ascii=False)
    if len(text) <= limit:
        return text
    return text[:limit] + "...[truncated]"


def _chat_completion(
    url: str,
    model: str,
    api_key: Optional[str],
    run: Dict[str, Any],
    question: str,
    timeout: int = 30,
) -> Tuple[str, str]:
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    context = _context_text(run)
    response = requests.post(
        url,
        headers=headers,
        json={
            "model": model,
            "temperature": 0.2,
            "max_tokens": 500,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": f"Run facts:\n{context}\n\nQuestion: {question}",
                },
            ],
        },
        timeout=timeout,
    )
    response.raise_for_status()
    payload = response.json()
    content = payload["choices"][0]["message"].get("content")
    if not isinstance(content, str) or not content.strip():
        raise RuntimeError("The LLM returned an empty answer.")
    return content.strip(), str(payload.get("model") or model)


def _free_enabled() -> bool:
    return os.getenv("FREE_QA_ENABLED", "true").strip().lower() not in _DISABLED_FLAGS


def qa_mode() -> str:
    if os.getenv("GROQ_API_KEY"):
        return "groq"
    if os.getenv("OPENAI_API_KEY"):
        return "llm"
    if _free_enabled():
        return "free-llm"
    return "deterministic"


def _llm_answer(run: Dict[str, Any], question: str) -> str:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is not configured.")
    base_url = (os.getenv("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("OPENAI_MODEL") or "gpt-4o-mini"
    answer, _ = _chat_completion(f"{base_url}/chat/completions", model, api_key, run, question)
    return answer


def _groq_answer(run: Dict[str, Any], question: str) -> Tuple[str, str]:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("GROQ_API_KEY is not configured.")
    base_url = (os.getenv("GROQ_BASE_URL") or GROQ_BASE_URL).rstrip("/")
    url = base_url if base_url.endswith("/chat/completions") else f"{base_url}/chat/completions"
    model = os.getenv("GROQ_MODEL") or GROQ_MODEL
    return _chat_completion(url, model, api_key, run, question)


def _free_llm_answer(run: Dict[str, Any], question: str) -> Tuple[str, str]:
    url = (os.getenv("FREE_QA_URL") or FREE_QA_URL).rstrip("/")
    if not (url.endswith("/openai") or url.endswith("/chat/completions")):
        url = f"{url}/chat/completions"
    model = os.getenv("FREE_QA_MODEL") or FREE_QA_MODEL
    return _chat_completion(url, model, None, run, question, timeout=45)


def _number(value: Any, digits: int = 3) -> str:
    if isinstance(value, (int, float)):
        return f"{value:.{digits}f}" if isinstance(value, float) else str(value)
    return "not available"


def _percent(value: Any) -> str:
    return f"{float(value) * 100:.1f}%" if isinstance(value, (int, float)) else "not available"


def _heuristic_answer(run: Dict[str, Any], question: str) -> str:
    text = question.lower().strip()
    profile = run.get("profile", {}) or {}
    model = run.get("model", {}) or {}
    candidates = run.get("candidates", []) or []
    importance = run.get("featureImportance", []) or []
    feature_types = profile.get("featureTypes", {}) or {}
    headers = profile.get("headers", []) or []
    summary = (
        f"This run used {run.get('datasetName', 'the uploaded dataset')} with "
        f"{profile.get('rows', 'an unknown number of')} rows and {profile.get('columns', 'an unknown number of')} columns. "
        f"The target is {run.get('target', 'not recorded')} and the task is {run.get('task', 'not recorded')}. "
        f"The selected model is {run.get('selectedAlgorithm', 'not recorded')}."
    )

    if re.search(r"row|record|sample|size|column|feature count|dataset shape", text):
        return (
            f"The cleaned dataset has {profile.get('rows', 'unknown')} rows and {profile.get('columns', 'unknown')} columns. "
            f"{profile.get('duplicates', 0)} exact duplicate rows were removed. "
            f"Feature types: {feature_types.get('numeric', 0)} numeric, {feature_types.get('categorical', 0)} categorical and "
            f"{feature_types.get('boolean', 0)} boolean columns."
        )

    if re.search(r"missing|null|blank|empty value|impute", text):
        return (
            f"The profile found {profile.get('missing', 0)} missing values. "
            "Numeric columns are imputed with the median, categorical columns with the most frequent value, "
            "and both steps are fitted inside the training pipeline."
        )

    if re.search(r"target|predict what|label|outcome", text):
        return (
            f"The target column is {run.get('target', 'not recorded')}. "
            f"This is a {run.get('task', 'unknown')} task, so the model learns to predict that column from the remaining features."
        )

    if re.search(r"best|selected|which model|which algorithm|winner|chosen", text):
        best = max(candidates, key=lambda item: item.get("cvScore") or 0) if candidates else {}
        return (
            f"The selected model is {run.get('selectedAlgorithm', 'not recorded')}. "
            f"Its held-out score is {_number(model.get('f1'))} ({run.get('task', 'score')}), accuracy is {_percent(model.get('accuracy'))}, "
            f"and its mean cross-validation score is {_number(best.get('cvScore'))}. "
            f"{run.get('explanation', '')}"
        ).strip()

    if re.search(r"accuracy|f1|precision|recall|r2|rmse|mae|performance|metric|score|how well", text):
        regression = model.get("regressionMetrics") or {}
        if regression:
            metrics = (
                f"R² {_number(regression.get('r2'))}, MAE {_number(regression.get('mae'))} and "
                f"RMSE {_number(regression.get('rmse'))}."
            )
        else:
            metrics = (
                f"Accuracy {_percent(model.get('accuracy'))}, precision {_percent(model.get('precision'))}, "
                f"recall {_percent(model.get('recall'))} and F1 {_number(model.get('f1'))}."
            )
        return f"The selected model's held-out metrics are: {metrics}"

    if re.search(r"feature importance|important feature|which feature|driver|top feature|attribution|shap", text):
        if not importance:
            return "No feature attribution is available for this run."
        top = ", ".join(
            f"{item.get('feature')} ({_number(item.get('value'))})" for item in importance[:5]
        )
        return (
            f"Top features by {run.get('featureImportanceMethod') or 'attribution'}: {top}. "
            "These values explain how much each encoded feature moved the model's prediction."
        )

    if re.search(r"confusion|false positive|false negative|misclass|error", text):
        matrix = model.get("confusionMatrix") or {}
        labels = matrix.get("labels") or []
        values = matrix.get("values") or []
        if not values:
            return "No confusion matrix is available for this run."
        rows = []
        for index, row in enumerate(values):
            label = labels[index] if index < len(labels) else str(index)
            rows.append(f"actual {label}: " + ", ".join(f"predicted {labels[col] if col < len(labels) else col}={cell}" for col, cell in enumerate(row)))
        return "Confusion matrix — " + "; ".join(rows) + "."

    if re.search(r"preprocess|clean|encode|scale|split|duplicate|one-hot|categorical", text):
        items = run.get("preprocessing") or []
        return "Preprocessing applied: " + " ".join(items) if items else "No preprocessing notes were recorded for this run."

    if re.search(r"compare|candidate|all algorithm|other model|rank", text):
        ranked = sorted(candidates, key=lambda item: item.get("cvScore") or 0, reverse=True)
        lines = [
            f"{item.get('name')}: CV {_number(item.get('cvScore'))}, held-out {_number(item.get('f1'))}"
            for item in ranked[:6]
        ]
        return "Candidate ranking by mean cross-validation score — " + "; ".join(lines) + "."

    if re.search(r"distribution|spread|range|value", text):
        numeric_headers = [header for header in headers if header != run.get("target")]
        return (
            "The run stores a preview of the first rows, not a full distribution table. "
            f"Available columns include {', '.join(numeric_headers[:8]) or 'no recorded columns'}. "
            "Ask about a specific column or about feature importance for a quantitative answer."
        )

    if re.search(r"why|explain|reason", text):
        return run.get("explanation") or summary

    return (
        f"{summary} I can answer from the recorded profile, metrics, candidate comparison, preprocessing notes and feature attribution. "
        "Try asking: how many rows are there, which model was selected, what are the top features, what is the confusion matrix, "
        "or how were missing values handled?"
    )


def answer(run_id: str, question: str) -> Optional[Dict[str, Any]]:
    run = store.get_run(run_id)
    if run is None:
        return None
    clean = question.strip()
    if not clean:
        raise ValueError("A question is required.")
    if len(clean) > 1000:
        raise ValueError("The question must be 1000 characters or fewer.")

    if os.getenv("GROQ_API_KEY"):
        try:
            answer, model = _groq_answer(run, clean)
            return {
                "question": clean,
                "answer": answer,
                "mode": "groq",
                "model": model,
                "note": "Groq free tier. Answers remain grounded in this run's recorded facts.",
            }
        except Exception as exc:
            return {
                "question": clean,
                "answer": _heuristic_answer(run, clean),
                "mode": "deterministic-fallback",
                "note": f"Groq unavailable ({str(exc)[:160]}). Answered from recorded run facts.",
            }

    if os.getenv("OPENAI_API_KEY"):
        try:
            return {
                "question": clean,
                "answer": _llm_answer(run, clean),
                "mode": "llm",
                "model": os.getenv("OPENAI_MODEL") or "gpt-4o-mini",
            }
        except Exception as exc:
            return {
                "question": clean,
                "answer": _heuristic_answer(run, clean),
                "mode": "deterministic-fallback",
                "note": f"LLM unavailable ({str(exc)[:160]}). Answered from recorded run facts.",
            }

    if _free_enabled():
        try:
            answer, model = _free_llm_answer(run, clean)
            return {
                "question": clean,
                "answer": answer,
                "mode": "free-llm",
                "model": model,
                "note": "Free community model, best effort and rate-limited. Answers remain grounded in this run's facts.",
            }
        except Exception as exc:
            return {
                "question": clean,
                "answer": _heuristic_answer(run, clean),
                "mode": "deterministic-fallback",
                "note": f"Free LLM unavailable ({str(exc)[:160]}). Answered from recorded run facts.",
            }

    return {
        "question": clean,
        "answer": _heuristic_answer(run, clean),
        "mode": "deterministic",
        "note": "Answered from recorded run facts. Set GROQ_API_KEY for Groq free-tier LLM answers.",
    }

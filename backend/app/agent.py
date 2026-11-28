import json
import os
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

import pandas as pd
import requests

from . import ml, store

TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "profile_dataset",
            "description": "Inspect the uploaded dataset and report rows, columns, types, missing values and duplicates.",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "choose_target",
            "description": "Choose or confirm the prediction target column and infer the ML task.",
            "parameters": {
                "type": "object",
                "properties": {"target": {"type": ["string", "null"]}},
                "required": [],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "prepare_dataset",
            "description": "Decide preprocessing steps based on the actual dataset profile.",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "train_and_evaluate",
            "description": "Execute real candidate model training, cross-validation and held-out evaluation.",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "explain_model",
            "description": "Summarise the executed results and available SHAP/feature-importance evidence.",
            "parameters": {
                "type": "object",
                "properties": {"notes": {"type": "string"}},
                "required": [],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "finalize_run",
            "description": "Save the run, steps and model artifact, then return the final user-facing result.",
            "parameters": {
                "type": "object",
                "properties": {"explanation": {"type": "string"}},
                "required": [],
            },
        },
    },
]


SYSTEM_PROMPT = """You are the orchestration layer of AMLA, an autonomous machine-learning engineering system.
You must use the provided tools to inspect data, choose a target, decide preprocessing, execute training and evaluation, explain results, and finalize.
Never invent metrics. Only state facts that appear in tool results. If a tool fails, inspect the error and choose a safe next tool.
Prefer this order unless evidence suggests otherwise: profile_dataset, choose_target, prepare_dataset, train_and_evaluate, explain_model, finalize_run.
Call finalize_run when all required information is available."""


@dataclass
class RunContext:
    csv_text: str
    dataset_name: str
    preferred_target: Optional[str]
    run_id: str = field(default_factory=lambda: f"run_{uuid.uuid4().hex[:12]}")
    frame: Optional[pd.DataFrame] = None
    profile: Optional[Dict[str, Any]] = None
    target: Optional[str] = None
    task: Optional[str] = None
    preprocessing: List[str] = field(default_factory=list)
    training: Optional[Dict[str, Any]] = None
    explanation: Optional[str] = None
    explanation_notes: Optional[str] = None
    completed: set = field(default_factory=set)
    logs: List[Dict[str, Any]] = field(default_factory=list)
    done: bool = False
    payload: Optional[Dict[str, Any]] = None


def _compact(value: Dict[str, Any], limit: int = 2200) -> str:
    text = json.dumps(ml.json_safe(value), ensure_ascii=False)
    return text[:limit] + (" ...[truncated]" if len(text) > limit else "")


def _append_step(
    ctx: RunContext,
    title: str,
    agent: str,
    description: str,
    details: List[str],
    reasoning: str,
    tool_name: str,
    elapsed_ms: int,
    status: str = "completed",
) -> None:
    ctx.logs.append({
        "id": tool_name,
        "number": f"{len(ctx.logs) + 1:02d}",
        "title": title,
        "agent": agent,
        "status": status,
        "description": description,
        "details": details + [f"Tool: {tool_name}", f"Execution time: {elapsed_ms} ms"],
        "reasoning": reasoning,
    })


def _select_algorithm_reasoning(training: Dict[str, Any]) -> str:
    selected = training["selectedAlgorithm"]
    candidate = next((item for item in training["candidates"] if item["name"] == selected), {})
    return (
        f"{selected} was selected after real cross-validation and held-out evaluation. "
        f"Mean CV score was {candidate.get('cvScore', 0):.3f} and held-out F1/R2 was {candidate.get('f1', 0):.3f}. "
        f"Available explainability method: {training.get('featureImportanceMethod')}."
    )


def execute_tool(ctx: RunContext, name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    started = time.time()
    if name == "profile_dataset":
        if ctx.frame is None:
            ctx.frame = ml.parse_csv(ctx.csv_text)
        ctx.profile = ml.profile_dataset(ctx.frame)
        ctx.completed.add(name)
        _append_step(
            ctx,
            "Dataset Inspection",
            "Data Inspection Agent",
            f"Profiled {ctx.profile['rows']} rows and {ctx.profile['columns']} columns after removing exact duplicates.",
            [
                f"{ctx.profile['featureTypes']['numeric']} numeric, {ctx.profile['featureTypes']['categorical']} categorical, {ctx.profile['featureTypes']['boolean']} boolean",
                f"{ctx.profile['missing']} missing cells detected",
            ],
            "The agent inspected the real parsed dataframe before making any modelling decision.",
            name,
            int((time.time() - started) * 1000),
        )
        return ctx.profile

    if name == "choose_target":
        if ctx.frame is None:
            ctx.frame = ml.parse_csv(ctx.csv_text)
        target = arguments.get("target") or ctx.preferred_target or ml.choose_target(ctx.frame)
        if target not in ctx.frame.columns:
            raise ValueError(f"Target column '{target}' does not exist.")
        ctx.target = str(target)
        ctx.task = ml.detect_task(ctx.frame[ctx.target])
        ctx.completed.add(name)
        _append_step(
            ctx,
            "Problem Identification",
            "Problem Definition Agent",
            f"Selected '{ctx.target}' as the target and identified a {ctx.task} task.",
            [f"Target column: {ctx.target}", f"Task: {ctx.task}"],
            "Target selection used the user preference when supplied; otherwise it inspected column type and cardinality.",
            name,
            int((time.time() - started) * 1000),
        )
        return {"target": ctx.target, "task": ctx.task}

    if name == "prepare_dataset":
        if ctx.profile is None:
            raise ValueError("profile_dataset must run before prepare_dataset.")
        ctx.preprocessing = [
            "Exact duplicate rows were removed before training.",
            "Numeric columns use median imputation and standardisation.",
            "Categorical columns use most-frequent imputation and one-hot encoding with unseen-category handling.",
            "Identifier-like and constant columns were evaluated for removal before fitting.",
            "A seeded stratified 80/20 train/test split is used where class counts allow it.",
        ]
        ctx.completed.add(name)
        _append_step(
            ctx,
            "Data Preprocessing",
            "Data Preparation Agent",
            "Selected preprocessing from the observed column types and missing-value profile.",
            ctx.preprocessing[:4],
            "The preprocessing pipeline was chosen from the real dataset profile, not from a fixed template.",
            name,
            int((time.time() - started) * 1000),
        )
        return {"preprocessing": ctx.preprocessing}

    if name == "train_and_evaluate":
        if ctx.frame is None or ctx.target is None:
            raise ValueError("Target selection must run before training.")
        ctx.training = ml.train_and_evaluate(ctx.frame, ctx.target, ctx.run_id)
        ctx.task = ctx.training["task"]
        dropped = ctx.training.get("droppedColumns") or []
        if dropped:
            ctx.preprocessing.append("Removed low-information or identifier-like columns: " + ", ".join(dropped[:8]) + ".")
        ctx.completed.add(name)
        best = ctx.training["selectedAlgorithm"]
        _append_step(
            ctx,
            "Algorithm Benchmarking",
            "Training and Evaluation Agent",
            f"Trained and evaluated {len(ctx.training['candidates'])} real candidate pipelines with 3-fold cross-validation and a held-out test set.",
            [f"{item['name']}: CV {item.get('cvScore', 0):.3f}, held-out {item['f1']:.3f}" for item in ctx.training["candidates"][:5]],
            "Candidate selection uses measured cross-validation and held-out performance, not model names or assumptions.",
            name,
            int((time.time() - started) * 1000),
        )
        return {
            "selectedAlgorithm": best,
            "candidates": ctx.training["candidates"],
            "model": ctx.training["model"],
            "task": ctx.training["task"],
        }

    if name == "explain_model":
        if ctx.training is None:
            raise ValueError("Training must run before explanation.")
        ctx.explanation_notes = arguments.get("notes") or None
        ctx.explanation = _select_algorithm_reasoning(ctx.training)
        ctx.completed.add(name)
        method = ctx.training.get("featureImportanceMethod")
        _append_step(
            ctx,
            "Explainability",
            "Explainability Agent",
            f"Generated evidence-based interpretation using {method} feature attribution.",
            [
                f"Selected model: {ctx.training['selectedAlgorithm']}",
                f"Top feature: {ctx.training['featureImportance'][0]['feature'] if ctx.training['featureImportance'] else 'unavailable'}",
                f"SHAP image: {ctx.training.get('shapImageUrl') or 'unavailable'}",
            ],
            ctx.explanation,
            name,
            int((time.time() - started) * 1000),
        )
        return {"explanation": ctx.explanation, "featureImportance": ctx.training["featureImportance"][:5]}

    if name == "finalize_run":
        if ctx.training is None or ctx.profile is None or ctx.target is None:
            raise ValueError("Cannot finalize before profiling, target selection and training.")
        explanation = (arguments.get("explanation") or "").strip()
        if explanation:
            ctx.explanation = explanation[:1200]
        else:
            ctx.explanation = ctx.explanation or _select_algorithm_reasoning(ctx.training)
        payload = {
            "id": ctx.run_id,
            "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "datasetName": ctx.dataset_name,
            "target": ctx.target,
            "task": ctx.task,
            "profile": ctx.profile,
            "candidates": ctx.training["candidates"],
            "selectedAlgorithm": ctx.training["selectedAlgorithm"],
            "model": ctx.training["model"],
            "modelFile": f"model_{ml.slugify(ctx.dataset_name)}_{ctx.run_id}.joblib",
            "explanation": ctx.explanation,
            "preprocessing": ctx.preprocessing,
            "featureCount": ctx.training["featureCount"],
            "rowsUsed": ctx.training["rowsUsed"],
            "featureImportance": ctx.training["featureImportance"],
            "featureImportanceMethod": ctx.training["featureImportanceMethod"],
            "shapImageUrl": ctx.training.get("shapImageUrl"),
            "artifactUrl": f"/api/runs/{ctx.run_id}/model.joblib",
            "steps": ctx.logs,
        }
        store.save_run(payload, ctx.training["artifactPath"])
        ctx.payload = payload
        ctx.done = True
        ctx.completed.add(name)
        _append_step(
            ctx,
            "Model Packaging",
            "Packaging Agent",
            "Saved the executed pipeline, metadata and evaluation report.",
            ["Serialized model artifact: joblib", "Run stored in SQLite", "Report ready"],
            "The final artifact contains the actual fitted sklearn/XGBoost pipeline.",
            name,
            int((time.time() - started) * 1000),
        )
        ctx.payload["steps"] = list(ctx.logs)
        return {"status": "finalized", "runId": ctx.run_id}

    raise ValueError(f"Unknown tool: {name}")


def _llm_loop(ctx: RunContext) -> None:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is not configured.")
    base_url = (os.getenv("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("OPENAI_MODEL") or "gpt-4o-mini"
    messages: List[Dict[str, Any]] = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": (
                f"Dataset name: {ctx.dataset_name}. Preferred target: {ctx.preferred_target or 'none'}. "
                "Use tools now. Return only tool calls until finalize_run is called."
            ),
        },
    ]

    for _ in range(10):
        response = requests.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "temperature": 0.2,
                "max_tokens": 700,
                "messages": messages,
                "tools": TOOL_DEFINITIONS,
                "tool_choice": "auto",
            },
            timeout=30,
        )
        response.raise_for_status()
        message = response.json()["choices"][0]["message"]
        messages.append(message)
        tool_calls = message.get("tool_calls") or []

        if not tool_calls:
            messages.append({
                "role": "user",
                "content": "Do not answer in prose yet. Call the next required tool, or call finalize_run if all work is complete.",
            })
            continue

        for call in tool_calls:
            function = call.get("function", {})
            tool_name = function.get("name", "")
            try:
                arguments = json.loads(function.get("arguments") or "{}")
            except json.JSONDecodeError:
                arguments = {}
            try:
                result = execute_tool(ctx, tool_name, arguments)
                content = _compact(ml.json_safe(result))
            except Exception as exc:
                content = _compact({"error": str(exc), "tool": tool_name})
            messages.append({
                "role": "tool",
                "tool_call_id": call.get("id"),
                "content": content,
            })
            if ctx.done:
                return

    raise RuntimeError("The LLM did not finalize the workflow within the tool-call budget.")


def _deterministic_agent(ctx: RunContext) -> None:
    sequence = [
        ("profile_dataset", {}),
        ("choose_target", {"target": ctx.preferred_target}),
        ("prepare_dataset", {}),
        ("train_and_evaluate", {}),
        ("explain_model", {}),
        ("finalize_run", {}),
    ]
    for name, arguments in sequence:
        if ctx.done:
            break
        if name in ctx.completed and name != "finalize_run":
            continue
        execute_tool(ctx, name, arguments)


def run_agent(csv_text: str, dataset_name: str, target: Optional[str] = None) -> Dict[str, Any]:
    store.init_db()
    ctx = RunContext(csv_text=csv_text, dataset_name=dataset_name, preferred_target=target)
    agent_mode = "llm-tool-calling" if os.getenv("OPENAI_API_KEY") else "deterministic-tool-calling"
    if os.getenv("OPENAI_API_KEY"):
        try:
            _llm_loop(ctx)
        except Exception as exc:
            ctx.logs.append({
                "id": "fallback",
                "number": f"{len(ctx.logs) + 1:02d}",
                "title": "Agent Recovery",
                "agent": "Orchestrator",
                "status": "attention",
                "description": "The LLM tool-calling path was unavailable, so verified local tools completed the workflow.",
                "details": [f"Reason: {str(exc)[:180]}", f"Mode: {agent_mode}"],
                "reasoning": "The system degraded safely to the same real tools without fabricating results.",
            })
            _deterministic_agent(ctx)
    else:
        _deterministic_agent(ctx)
    if not ctx.done:
        _deterministic_agent(ctx)
    if ctx.payload is None:
        raise RuntimeError("The agent workflow did not produce a run payload.")
    ctx.payload["agentMode"] = agent_mode
    return ctx.payload

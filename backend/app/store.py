import json
import os
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

BACKEND_DIR = Path(__file__).resolve().parents[1]
DB_PATH = Path(os.getenv("AMLA_DB_PATH", BACKEND_DIR / "amla.db"))
ARTIFACT_DIR = Path(os.getenv("AMLA_ARTIFACT_DIR", BACKEND_DIR / "artifacts"))


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS runs (
                run_id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                dataset_name TEXT NOT NULL,
                target_column TEXT,
                task TEXT,
                algorithm TEXT,
                metrics TEXT,
                artifact_path TEXT,
                payload TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS run_steps (
                run_id TEXT NOT NULL,
                step_index INTEGER NOT NULL,
                title TEXT NOT NULL,
                status TEXT NOT NULL,
                detail TEXT,
                PRIMARY KEY (run_id, step_index)
            )
            """
        )
        conn.commit()


def save_run(payload: Dict[str, Any], artifact_path: Optional[str] = None) -> None:
    init_db()
    metrics = payload.get("model", {})
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO runs
            (run_id, created_at, dataset_name, target_column, task, algorithm, metrics, artifact_path, payload)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["id"],
                payload["createdAt"],
                payload["datasetName"],
                payload.get("target"),
                payload.get("task"),
                payload.get("selectedAlgorithm"),
                json.dumps(metrics),
                artifact_path,
                json.dumps(payload),
            ),
        )
        conn.execute("DELETE FROM run_steps WHERE run_id = ?", (payload["id"],))
        for index, step in enumerate(payload.get("steps", []), start=1):
            conn.execute(
                """
                INSERT INTO run_steps (run_id, step_index, title, status, detail)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    payload["id"],
                    index,
                    step.get("title", ""),
                    step.get("status", "completed"),
                    json.dumps(step),
                ),
            )
        conn.commit()


def get_run(run_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute("SELECT payload FROM runs WHERE run_id = ?", (run_id,)).fetchone()
    if not row:
        return None
    return json.loads(row[0])


def list_runs() -> List[Dict[str, Any]]:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        rows = conn.execute(
            """
            SELECT run_id, created_at, dataset_name, target_column, task, algorithm, metrics
            FROM runs ORDER BY created_at DESC LIMIT 50
            """
        ).fetchall()
    return [
        {
            "id": row[0],
            "createdAt": row[1],
            "datasetName": row[2],
            "target": row[3],
            "task": row[4],
            "algorithm": row[5],
            "metrics": json.loads(row[6] or "{}"),
        }
        for row in rows
    ]


def artifact_path_for(run_id: str) -> Path:
    return ARTIFACT_DIR / f"model_{run_id}.joblib"


def shap_path_for(run_id: str) -> Path:
    return ARTIFACT_DIR / f"shap_{run_id}.png"

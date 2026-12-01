import io
from typing import Any, Dict, Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse

from . import agent, ask, ml, store

app = FastAPI(
    title="AMLA Autonomous ML Agent API",
    version="1.0.0",
    description="Real Python machine-learning engine with tool-calling agent orchestration.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    store.init_db()


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "healthy",
        "service": "amla-python-backend",
        "version": "1.0.0",
        "agentMode": "llm-tool-calling" if __import__("os").getenv("OPENAI_API_KEY") else "deterministic-tool-calling",
        "qaMode": "llm" if __import__("os").getenv("OPENAI_API_KEY") else "deterministic",
    }


@app.post("/api/agent-run")
async def agent_run_json(payload: Dict[str, Any]) -> Dict[str, Any]:
    csv_text = payload.get("csv")
    if not isinstance(csv_text, str) or not csv_text.strip():
        raise HTTPException(status_code=400, detail="A non-empty CSV payload is required.")
    dataset_name = str(payload.get("datasetName") or "uploaded_dataset.csv")
    target = payload.get("target")
    if target is not None:
        target = str(target) or None
    try:
        return agent.run_agent(csv_text, dataset_name, target)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/datasets/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    datasetName: Optional[str] = Form(None),
    target: Optional[str] = Form(None),
) -> Dict[str, Any]:
    content = await file.read()
    try:
        csv_text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=400, detail="The dataset must be UTF-8 encoded CSV text.") from exc
    return agent.run_agent(csv_text, datasetName or file.filename or "uploaded_dataset.csv", target)


@app.post("/runs")
async def create_run(payload: Dict[str, Any]) -> Dict[str, Any]:
    return await agent_run_json(payload)


@app.get("/runs")
def list_runs() -> Dict[str, Any]:
    return {"runs": store.list_runs()}


@app.get("/api/runs/{run_id}")
def get_run(run_id: str) -> Dict[str, Any]:
    run = store.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found.")
    return run


@app.get("/api/runs/{run_id}/steps")
def get_steps(run_id: str) -> Dict[str, Any]:
    run = store.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found.")
    return {"steps": run.get("steps", []), "agentMode": run.get("agentMode")}


@app.get("/api/runs/{run_id}/model.joblib")
def download_model(run_id: str) -> FileResponse:
    run = store.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found.")
    path = store.artifact_path_for(run_id)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Model artifact not found.")
    return FileResponse(
        path,
        media_type="application/octet-stream",
        filename=run.get("modelFile") or f"model_{run_id}.joblib",
    )


@app.get("/api/runs/{run_id}/shap.png")
def download_shap(run_id: str) -> FileResponse:
    path = store.shap_path_for(run_id)
    if not path.exists():
        raise HTTPException(status_code=404, detail="SHAP image not found.")
    return FileResponse(path, media_type="image/png", filename=f"shap_{run_id}.png")


@app.post("/api/runs/{run_id}/ask")
def ask_about_data(run_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    question = payload.get("question")
    if not isinstance(question, str):
        raise HTTPException(status_code=400, detail="A question string is required.")
    try:
        result = ask.answer(run_id, question)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    if result is None:
        raise HTTPException(status_code=404, detail="Run not found.")
    return result


@app.post("/api/runs/{run_id}/predict")
def predict_single(run_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    record = payload.get("record") if isinstance(payload.get("record"), dict) else payload
    try:
        return ml.predict_rows(run_id, [record])
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/runs/{run_id}/predict/csv")
async def predict_batch(run_id: str, file: UploadFile = File(...)) -> StreamingResponse:
    content = await file.read()
    try:
        csv_text = content.decode("utf-8-sig")
        output = ml.predict_csv(run_id, csv_text)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return StreamingResponse(
        io.StringIO(output),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="predictions_{run_id}.csv"'},
    )

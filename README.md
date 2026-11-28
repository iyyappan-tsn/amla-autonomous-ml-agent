# AMLA — Autonomous Machine Learning Agent

AMLA is a full-stack application with a React/Next.js frontend and a real Python FastAPI machine-learning backend. It accepts a CSV/XLSX dataset, runs a tool-calling agent, trains multiple candidate models with scikit-learn/XGBoost, evaluates them with cross-validation and a held-out split, explains results with SHAP or permutation importance, and exports a reusable `.joblib` model. Trained models can then be used for single-record and batch predictions.

## Live deployment

- Frontend: https://amla-autonomous-ml-agent.vercel.app
- Backend health: https://amla-python-backend.onrender.com/health
- Source: https://github.com/iyyappan-tsn/amla-autonomous-ml-agent
- Report: `docs/PROJECT_REPORT.pdf`

The deployed frontend was verified end to end with the sample churn dataset: real model generation, `.joblib` download, SHAP PNG, single prediction and batch CSV prediction all returned HTTP 200.

## Architecture

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind 4 | Marketing site, auth screens, dashboard and result screens |
| Backend | Python 3.12, FastAPI | Agent orchestration, ML tools, prediction API, artifact downloads |
| ML | pandas, NumPy, scikit-learn, XGBoost | Real preprocessing, training, cross-validation and metrics |
| Explainability | SHAP, permutation importance | Feature attribution and summary plot |
| Artifacts | joblib | Serialized fitted pipeline downloadable as `.joblib` |
| Persistence | SQLite, optional Supabase | Run history, steps and metadata |
| LLM | OpenAI-compatible tool calling | Optional autonomous planning and observation loop |

## Screens

- `/` — landing page
- `/login`, `/signup` — Supabase auth
- `/dashboard` — dataset upload and agent run
- `/dataset-insights` — profile, feature types, sortable preview, preparation report
- `/agent-activity` — real tool-call timeline with reasoning
- `/algorithm-performance` — sortable candidate metrics table
- `/generated-model` — `.joblib` download, metrics, confusion matrix, SHAP plot
- `/predictions` — single and batch prediction with CSV export
- `/settings` — runtime information

## Quick start

### 1. Python backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Check `http://127.0.0.1:8000/health`.

### 2. Next.js frontend

```bash
npm install
cp .env.example .env.local
# set PYTHON_BACKEND_URL=http://127.0.0.1:8000
npm run dev
```

Open `http://localhost:3000`.

If `PYTHON_BACKEND_URL` is not set, the frontend falls back to the legacy in-process TypeScript workflow for backwards compatibility. For the full Python experience, always set it.

## Environment variables

```env
PYTHON_BACKEND_URL=http://127.0.0.1:8000

OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- `PYTHON_BACKEND_URL` connects Next.js to FastAPI. Required for real ML artifacts.
- `OPENAI_API_KEY` enables LLM tool calling. Without it, the same verified Python tools run deterministically.
- Supabase variables are optional. Without them, the app runs in demo mode.

## Agent workflow

`POST /api/agent-run` on the frontend proxies to `POST /api/agent-run` on FastAPI. The Python agent then calls real tools:

1. `profile_dataset` — parse with pandas, count rows, types, gaps, duplicates.
2. `choose_target` — use the user target or infer from type/cardinality.
3. `prepare_dataset` — choose median/mode imputation, one-hot encoding, scaling and stratified split.
4. `train_and_evaluate` — train Logistic/Linear, Random Forest, Gradient Boosting and XGBoost candidates with 3-fold cross-validation and held-out evaluation.
5. `explain_model` — produce SHAP or permutation feature importance, confusion matrix and regression metrics.
6. `finalize_run` — save the run and steps to SQLite, serialize the fitted pipeline with joblib, and return the run payload.

When `OPENAI_API_KEY` is configured, an OpenAI-compatible tool-calling loop selects tool calls, observes their real results and may adapt before finalizing. If the LLM is unavailable, the deterministic tool sequence completes the same real work without fabricated results.

## API endpoints

FastAPI endpoints include:

- `GET /health`
- `POST /api/agent-run`
- `POST /datasets/upload`
- `GET /runs`
- `GET /api/runs/{run_id}`
- `GET /api/runs/{run_id}/steps`
- `GET /api/runs/{run_id}/model.joblib`
- `GET /api/runs/{run_id}/shap.png`
- `POST /api/runs/{run_id}/predict`
- `POST /api/runs/{run_id}/predict/csv`

The Next.js route `/api/backend/[...path]` proxies these so the browser uses same-origin URLs.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build (uses webpack on Windows)
npm run start      # production server
npm run lint       # ESLint
npm run typecheck  # TypeScript
python scripts/generate_project_report.py  # regenerate docs/PROJECT_REPORT.pdf
node scripts/generate-sample-dataset.mjs   # regenerate sample CSV
```

## Sample dataset

A deterministic 160-row churn dataset is available at `public/sample-datasets/customer_churn_sample.csv`. The dashboard has a **Download sample CSV** link.

## Deployment

- Frontend: Vercel, Next.js preset, build command `npm run build`.
- Backend: Render, Railway or Fly.io using `backend/requirements.txt` and `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- Set `PYTHON_BACKEND_URL` on Vercel to the deployed backend URL.
- Set optional OpenAI/Supabase variables in the respective provider dashboards.

See `docs/SUBMISSION_GUIDE.md` for the recommended submission package.

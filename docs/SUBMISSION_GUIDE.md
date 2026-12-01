# AMLA — Recommended Submission Method

## Recommended deployment

The current project has two parts:

1. **Frontend** — Next.js app, best deployed on Vercel.
2. **Backend** — Python FastAPI app, best deployed on Render, Railway or Fly.io.

### Live URLs for this submission

- GitHub repository: https://github.com/iyyappan-tsn/amla-autonomous-ml-agent
- Deployed frontend: https://amla-autonomous-ml-agent.vercel.app
- Deployed backend health: https://amla-python-backend.onrender.com/health
- PDF report: `docs/PROJECT_REPORT.pdf`

The deployed frontend has `PYTHON_BACKEND_URL` set to `https://amla-python-backend.onrender.com`. A live end-to-end check confirmed model generation, `.joblib` download, SHAP PNG, single prediction and batch CSV prediction.

The current build also includes richer SVG dataset/model charts and an **Ask About Your Data** panel. Q&A uses the recorded run facts, works without a key through a deterministic fallback, and upgrades to free-form LLM answers when `OPENAI_API_KEY` is set on the backend.

This is the final year project of **Iyyappan S**. Submit both URLs plus the GitHub repository and PDF report.

## What to include in the repository

Include:

- `app/`, `components/`, `lib/`, `public/`, `supabase/`, `scripts/`, `docs/`
- `backend/`
- `package.json`, `package-lock.json`, `backend/requirements.txt`
- `.env.example`
- `README.md`
- configuration files such as `next.config.ts`, `proxy.ts`, `tsconfig.json`, `eslint.config.mjs`

Do **not** include:

- `node_modules/`
- `.next/`
- `backend/artifacts/`
- `backend/amla.db`
- `.env.local`
- personal access tokens or API keys

Add these to `.gitignore` before pushing.

## GitHub steps

```bash
git init
git add .
git commit -m "AMLA full-stack Python FastAPI implementation"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPOSITORY>.git
git push -u origin main
```

Use GitHub credentials through Git Credential Manager. Do not paste a token into chat.

## Backend deployment (Render example)

1. Create a new **Web Service** from the GitHub repository.
2. Root directory: `backend`.
3. Runtime: Python 3.12.
4. Build command: `pip install -r requirements.txt`.
5. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
6. Add optional environment variables:
   - `OPENAI_API_KEY` (enables LLM tool calling and free-form data Q&A)
   - `OPENAI_MODEL`
   - `OPENAI_BASE_URL`
7. Deploy and copy the service URL.

Railway and Fly.io use the same build/start commands with their own dashboard or config file.

## Frontend deployment (Vercel)

1. Sign in to Vercel with GitHub.
2. Import the repository.
3. Framework preset: **Next.js**.
4. Build command: `npm run build`.
5. Add environment variable:
   - `PYTHON_BACKEND_URL` = the deployed FastAPI URL.
6. Add optional Supabase variables.
7. Deploy.

Without `PYTHON_BACKEND_URL`, the app falls back to the legacy TypeScript workflow and cannot provide `.joblib` artifacts.

## Best submission package

Submit:

1. GitHub repository link.
2. Deployed frontend URL.
3. Deployed backend health URL, for example `https://<backend>/health`.
4. `docs/PROJECT_REPORT.pdf`.
5. A short demo video or screenshots.

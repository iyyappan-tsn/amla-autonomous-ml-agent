# AMLA — Exact Technology Versions

Generated from the installed frontend packages and the Python packages installed for the FastAPI backend on 2026-12-01.

## Runtime

| Technology | Exact version |
|---|---|
| Node.js | v26.13.1 |
| Python | 3.12 |
| Operating system | Windows (win32) |
| Next.js build mode | Webpack (`--webpack`) because native Turbopack bindings are unavailable on this Windows setup |

The authoritative reproducible dependency files are `package-lock.json` and `backend/requirements.txt`.

## Frontend / application dependencies

| Package | Declared range | Installed exact version |
|---|---:|---:|
| `@supabase/ssr` | `^0.12.7` | `0.12.7` |
| `@supabase/supabase-js` | `^2.119.2` | `2.119.2` |
| `lucide-react` | `^1.82.0` | `1.82.0` |
| `next` | `^16.4.6` | `16.4.6` |
| `react` | `^19.3.1` | `19.3.1` |
| `react-dom` | `^19.3.1` | `19.3.1` |
| `xlsx` | `^0.18.5` | `0.18.5` |

## Frontend development dependencies

| Package | Declared range | Installed exact version |
|---|---:|---:|
| `@tailwindcss/postcss` | `^4.3.5` | `4.3.5` |
| `@types/node` | `^26.6.11` | `26.6.11` |
| `@types/react` | `^19.3.3` | `19.3.3` |
| `@types/react-dom` | `^19.3.0` | `19.3.0` |
| `eslint` | `^10.16.0` | `10.16.0` |
| `eslint-config-next` | `^16.4.6` | `16.4.6` |
| `postcss` | `^8.5.34` | `8.5.34` |
| `tailwindcss` | `^4.3.5` | `4.3.5` |
| `typescript` | `^6.0.2` | `6.0.2` |

## Python backend dependencies

| Package | Exact version |
|---|---:|
| `fastapi` | `0.165.0` |
| `uvicorn` | `0.54.0` |
| `pandas` | `3.1.1` |
| `numpy` | `2.5.5` |
| `scikit-learn` | `1.9.1` |
| `xgboost` | `3.4.1` |
| `shap` | `0.54.1` |
| `joblib` | `1.6.0` |
| `matplotlib` | `3.11.2` |
| `python-multipart` | `0.0.34` |
| `requests` | `2.34.2` |
| `openpyxl` | `3.1.5` |
| `starlette` | `1.10.0` |
| `pydantic` | `2.14.4` |
| `scipy` | `1.18.1` |

The full pinned transitive dependency list is in `backend/requirements.txt`.

## Notes

- The frontend is Next.js 16 + React 19 + TypeScript.
- The ML backend is Python 3.12 + FastAPI.
- The LLM uses an OpenAI-compatible tool-calling loop when `OPENAI_API_KEY` is configured.
- The same key enables free-form answers in the Ask About Your Data panel.
- Without an LLM key, the same Python tools and fact-based Q&A run deterministically.
- No real API keys are stored in the repository. `.env.example` contains placeholders only.

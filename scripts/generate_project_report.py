import os
import sys

sys.path.insert(0, r"D:\tmp\py-lib")

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "docs")
OUT_FILE = os.path.join(OUT_DIR, "PROJECT_REPORT.pdf")

NAVY = colors.HexColor("#10233F")
BLUE = colors.HexColor("#2457E6")
LIGHT = colors.HexColor("#EEF3FF")
GREY = colors.HexColor("#5B667A")
LINE = colors.HexColor("#D8DFEA")
GREEN = colors.HexColor("#168A5B")
AMBER = colors.HexColor("#B7791F")
RED = colors.HexColor("#C0392B")

styles = getSampleStyleSheet()
title = ParagraphStyle(
    "TitleX", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=28, leading=34, textColor=NAVY, spaceAfter=10
)
subtitle = ParagraphStyle(
    "SubtitleX", parent=styles["Normal"], fontName="Helvetica", fontSize=13, leading=19, textColor=GREY, alignment=TA_CENTER
)
h1 = ParagraphStyle(
    "H1X", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=16, leading=21, textColor=NAVY, spaceBefore=12, spaceAfter=8
)
h2 = ParagraphStyle(
    "H2X", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=12.5, leading=17, textColor=BLUE, spaceBefore=9, spaceAfter=5
)
body = ParagraphStyle(
    "BodyX", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.5, leading=14.5, textColor=colors.HexColor("#172033"), spaceAfter=6
)
small = ParagraphStyle("SmallX", parent=body, fontSize=8.2, leading=11.5, textColor=GREY)
cell = ParagraphStyle("CellX", parent=body, fontSize=8.2, leading=11, spaceAfter=0)
cellb = ParagraphStyle("CellBX", parent=cell, fontName="Helvetica-Bold")
center = ParagraphStyle("CenterX", parent=body, alignment=TA_CENTER)


def p(text, style=body):
    return Paragraph(text, style)


def bullets(items, style=body):
    return [p("&bull;&nbsp;&nbsp;" + item, style) for item in items]


def make_table(data, widths, header=True, font_size=8.2):
    rows = []
    for r, row in enumerate(data):
        rows.append([
            Paragraph(str(value), cellb if (header and r == 0) else cell)
            for value in row
        ])
    t = Table(rows, colWidths=widths, repeatRows=1 if header else 0, hAlign="LEFT")
    cmds = [
        ("GRID", (0, 0), (-1, -1), 0.5, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]
    if header:
        cmds += [("BACKGROUND", (0, 0), (-1, 0), NAVY), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white)]
        cmds += [("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F7F9FC")])]
    t.setStyle(TableStyle(cmds))
    return t


def status_chip(text, color):
    return Table([[Paragraph(text, ParagraphStyle("Chip", parent=cell, textColor=colors.white, alignment=TA_CENTER))]], colWidths=[26 * mm], style=TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), color),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))


def header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica-Bold", 8)
    canvas.setFillColor(NAVY)
    canvas.drawString(18 * mm, A4[1] - 12 * mm, "AMLA - Autonomous Machine Learning Agent")
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(GREY)
    canvas.drawRightString(A4[0] - 18 * mm, A4[1] - 12 * mm, "Technical Project Report")
    canvas.setStrokeColor(LINE)
    canvas.line(18 * mm, A4[1] - 15 * mm, A4[0] - 18 * mm, A4[1] - 15 * mm)
    canvas.line(18 * mm, 15 * mm, A4[0] - 18 * mm, 15 * mm)
    canvas.drawString(18 * mm, 10 * mm, "D:\\amla-app  |  Version 0.1.0")
    canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, "Page %d" % doc.page)
    canvas.restoreState()


doc = BaseDocTemplate(
    OUT_FILE,
    pagesize=A4,
    leftMargin=18 * mm,
    rightMargin=18 * mm,
    topMargin=20 * mm,
    bottomMargin=20 * mm,
    title="AMLA Technical Project Report",
    author="Iyyappan S",
    subject="Final year project: workflow, technology stack, advantages, limitations and roadmap",
)
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
doc.addPageTemplates([PageTemplate(id="all", frames=[frame], onPage=header_footer)])

story = []

# Cover
story += [
    Spacer(1, 42 * mm),
    p("AMLA", ParagraphStyle("CoverLogo", parent=title, fontSize=42, leading=48, alignment=TA_CENTER)),
    p("Autonomous Machine Learning Agent", subtitle),
    Spacer(1, 14 * mm),
    p("Technical Project Report", ParagraphStyle("CoverH", parent=h1, alignment=TA_CENTER, fontSize=20, leading=26)),
    p("Workflow, exact technology versions, current implementation status, advantages, limitations and future roadmap", ParagraphStyle("CoverSub", parent=body, alignment=TA_CENTER, fontSize=11, leading=17, textColor=GREY)),
    Spacer(1, 18 * mm),
]
cover_box = Table([
    [p("<b>Developer</b>", cell), p("Iyyappan S", cell)],
    [p("<b>Project type</b>", cell), p("Final year project", cell)],
    [p("<b>Project version</b>", cell), p("0.1.0", cell)],
    [p("<b>Report date</b>", cell), p("1 December 2026", cell)],
    [p("<b>Project location</b>", cell), p("D:\\amla-app", cell)],
    [p("<b>Current status</b>", cell), p("Deployed full-stack implementation with verified Python FastAPI backend", cell)],
], colWidths=[45 * mm, 110 * mm])
cover_box.setStyle(TableStyle([
    ("GRID", (0, 0), (-1, -1), 0.6, LINE),
    ("BACKGROUND", (0, 0), (0, -1), LIGHT),
    ("TOPPADDING", (0, 0), (-1, -1), 6),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ("LEFTPADDING", (0, 0), (-1, -1), 8),
]))
story += [cover_box, Spacer(1, 16 * mm), p("Final year project of Iyyappan S. Prepared after a full source-code inspection and live deployment verification.", small)]
story.append(PageBreak())

# Executive summary
story += [p("1. Executive Summary", h1)]
story += [p(
    "AMLA is now a full-stack autonomous machine-learning application. A Next.js 16 / React 19 frontend is connected to a Python 3.12 FastAPI backend that performs real data profiling, preprocessing, model training, evaluation, explainability, model serialization and prediction."
)]
story += [p(
    "The backend trains Logistic/Linear models, Random Forests, Gradient Boosting models and XGBoost candidates using scikit-learn and XGBoost. It evaluates them with 3-fold cross-validation and a held-out split, then explains the selected model with SHAP or permutation importance. The fitted pipeline is exported as a reusable .joblib artifact."
)]
story += [p(
    "The agent layer calls real tools. With an OpenAI-compatible key it uses tool calling to plan and observe actual tool results. Without a key, the same verified tools run deterministically. Both modes produce real metrics and real artifacts; no results are fabricated."
)]
story += [p(
    "The result screens now include richer visual analysis: feature-type donut charts, numeric histograms, column-level missing-value bars, grouped cross-validation versus held-out comparisons and a common-scale classification metric profile. An Ask About Your Data assistant answers natural-language questions from the stored run facts. It prefers Groq's free-tier openai/gpt-oss-20b model when GROQ_API_KEY is configured, then an OpenAI-compatible model, then a no-key fallback provider, and finally a deterministic fact-based answer engine."
)]
story += [p("2. Exact Technology Versions", h1)]
story += [p("Installed versions were read from the active frontend packages and Python environment in D:\\amla-app.")]
versions = [
    ["Technology", "Exact version", "Role"],
    ["Node.js", "v26.13.1", "Frontend build and server runtime"],
    ["Next.js", "16.4.6", "App Router framework and API proxy"],
    ["React", "19.3.1", "UI library"],
    ["TypeScript", "6.0.2", "Static typing"],
    ["Tailwind CSS", "4.3.5", "Styling framework"],
    ["Supabase JS / SSR", "2.119.2 / 0.12.7", "Auth and optional persistence"],
    ["SheetJS xlsx", "0.18.5", "Client-side CSV/XLSX parsing"],
    ["Python", "3.12", "Backend runtime"],
    ["FastAPI", "0.165.0", "Backend HTTP API"],
    ["pandas", "3.1.1", "Data profiling and manipulation"],
    ["NumPy", "2.5.5", "Numerical operations"],
    ["scikit-learn", "1.9.1", "Pipelines, models, metrics, SHAP-compatible estimators"],
    ["XGBoost", "3.4.1", "Gradient-boosted candidate models"],
    ["SHAP", "0.54.1", "Feature attribution and summary plot"],
    ["joblib", "1.6.0", "Serialized model artifacts"],
]
story += [make_table(versions, [45 * mm, 30 * mm, 99 * mm])]
story += [Spacer(1, 4 * mm), p("The full pinned dependency list is in backend/requirements.txt and package-lock.json.", small)]
story.append(PageBreak())

# Architecture and workflow
story += [p("3. Current Project Architecture", h1)]
story += [p("The active architecture is a Next.js frontend proxying to a Python FastAPI ML service, with SQLite/Supabase persistence and browser localStorage for the latest run.")]
arch = [
    ["Layer", "Implementation", "Notes"],
    ["Frontend", "Next.js App Router + React + Tailwind", "Marketing, auth, dashboard and result screens"],
    ["Frontend API", "app/api/agent-run and app/api/backend/[...path]", "Proxies runs, artifacts, questions and predictions to Python"],
    ["Backend API", "backend/app/main.py", "FastAPI endpoints for runs, models, SHAP, Q&A and predictions"],
    ["Agent layer", "backend/app/agent.py", "Real tool definitions and optional LLM tool-calling loop"],
    ["ML engine", "backend/app/ml.py", "pandas, sklearn, XGBoost, SHAP, metrics, joblib export"],
    ["Visualization", "components/charts.tsx", "Accessible SVG donut, histogram, missing-value and score charts"],
    ["Data assistant", "backend/app/ask.py", "Run-grounded Q&A with Groq, OpenAI, free fallback and deterministic facts"],
    ["Persistence", "backend/app/store.py", "SQLite runs and steps; artifacts on disk"],
    ["LLM", "Groq OpenAI-compatible API; OpenAI-compatible tool calling; Pollinations fallback", "Optional planner/observer and Q&A; deterministic fallback"],
]
story += [make_table(arch, [30 * mm, 58 * mm, 86 * mm])]
story += [p("4. Actual Workflow: Upload to Download", h1)]
workflow = [
    ["Step", "What actually happens"],
    ["1", "User selects or drops CSV/XLSX on /dashboard; SheetJS parses the first worksheet and converts it to CSV text."],
    ["2", "Browser POSTs CSV text, filename and optional target to /api/agent-run."],
    ["3", "Next.js forwards the request to the FastAPI backend when PYTHON_BACKEND_URL is configured."],
    ["4", "The agent calls profile_dataset: pandas parses, removes exact duplicates, caps at 5,000 rows and profiles types/gaps."],
    ["5", "The agent calls choose_target and prepare_dataset: target and task are inferred or accepted from the user."],
    ["6", "train_and_evaluate builds ColumnTransformer pipelines with median/mode imputation, scaling and one-hot encoding."],
    ["7", "Four candidate pipelines are trained with 3-fold CV and a seeded stratified 80/20 held-out split."],
    ["8", "The best candidate is selected by mean CV score, then SHAP/permutation attribution and confusion matrix are produced."],
    ["9", "finalize_run saves SQLite records and serializes the fitted pipeline with joblib."],
    ["10", "The frontend stores the run and displays real tools, metrics, charts, confusion matrix and SHAP plot."],
    ["11", "Dataset Insights renders feature-type, numeric-distribution and missing-value visualizations; Model Performance renders grouped CV/held-out score comparisons."],
    ["12", "Ask About Your Data posts a question to /api/runs/{id}/ask; the backend answers from stored profile, metrics and feature facts."],
    ["13", "Download Model retrieves the actual .joblib artifact through the Next.js proxy."],
    ["14", "The Predictions page uses the artifact for single-record and batch CSV inference."],
]
story += [make_table(workflow, [18 * mm, 156 * mm])]
story += [Spacer(1, 3 * mm), p("Verified end to end locally and on the deployed stack: sample CSV upload, backend run, proxied .joblib download (5,480 bytes), SHAP PNG (75,210 bytes), single prediction and batch CSV prediction all returned HTTP 200.", small)]
story.append(PageBreak())

# Status matrix
story += [p("5. Feature Status Compared With the Original Vision", h1)]
status_rows = [
    ["Feature", "Status", "Assessment"],
    ["CSV/XLSX upload", "Implemented", "SheetJS handles CSV, XLS and XLSX; XML not supported."],
    ["Dataset profiling", "Implemented", "pandas rows, columns, types, missing values, duplicates, preview."],
    ["Target selection", "Implemented", "User override plus type/cardinality heuristic."],
    ["Preprocessing", "Implemented", "Real sklearn pipelines; duplicates actually removed; scaling and one-hot encoding fitted on train only."],
    ["Algorithm choice", "Implemented", "Logistic/Linear, Random Forest, Gradient Boosting and XGBoost candidates."],
    ["Training and evaluation", "Implemented", "Real 3-fold cross-validation and held-out evaluation."],
    ["Best model selection", "Implemented", "Ranked by mean CV score with held-out F1/R2 as tie-breaker."],
    ["Human-readable UI", "Implemented", "Cards, prose, sortable tables and metric bars."],
    ["Interactive tables", "Implemented", "Dataset preview and algorithm metrics tables can be sorted."],
    ["Charts / visual metrics", "Implemented", "Hand-built accessible SVG donut, histogram, missing-value and grouped score charts."],
    ["Metric profile", "Implemented", "Accuracy, precision, recall and F1 shown on a common-scale bar profile."],
    ["Confusion matrix heatmap", "Implemented", "Actual matrix values rendered as a heatmap grid."],
    ["Feature importance / SHAP", "Implemented", "SHAP for tree/linear models, permutation importance fallback."],
    ["Ask about the data", "Implemented", "Run-grounded Q&A with Groq free tier, optional OpenAI LLM, no-key fallback and deterministic facts."],
    ["Downloadable .joblib model", "Implemented", "Serialized fitted sklearn/XGBoost pipeline."],
    ["Single prediction", "Implemented", "JSON record posted to /api/runs/{id}/predict."],
    ["Batch prediction CSV export", "Implemented", "CSV upload returns a predictions CSV download."],
    ["LLM tool-calling agent", "Implemented (optional)", "Tool calling with real observations; deterministic fallback without key."],
    ["Run history", "Implemented", "SQLite stores runs and steps; /runs lists them."],
    ["Account identity", "Implemented", "Workspace email falls back to username@company.com when Supabase is not configured."],
    ["Developer attribution", "Implemented", "Final year project of Iyyappan S in About, footer and report metadata."],
]
story += [make_table(status_rows, [52 * mm, 24 * mm, 98 * mm])]
story.append(PageBreak())

# Advantages and remaining limitations
story += [p("6. Advantages of the Current Implementation", h1)]
story += bullets([
    "Real Python ML stack: pandas, NumPy, scikit-learn, XGBoost, SHAP and joblib.",
    "Genuine cross-validation and held-out evaluation replace the earlier simulated metrics.",
    "The downloaded artifact is a fitted pipeline usable for independent inference.",
    "Single-record and batch prediction workflows are both exposed in the UI.",
    "SHAP summary plot, confusion matrix, metric profile and feature-importance bars are visible in the generated-model screen.",
    "Dataset Insights adds feature-type, numeric-distribution and missing-value visualizations without a chart dependency.",
    "Ask About Your Data provides grounded answers from recorded facts and improves to free-form LLM answers through Groq's free tier, an optional OpenAI-compatible key, or a no-key fallback provider.",
    "The agent executes real tools; LLM planning is optional and never fabricates metrics.",
    "Demo data is explicitly labelled, and real runs show the actual agent mode.",
    "Next.js proxy keeps browser requests same-origin while using a separate Python backend.",
])
story += [p("7. Remaining Limitations", h1)]
story += bullets([
    "XML upload is not supported; only CSV, XLS and XLSX are accepted.",
    "Datasets are capped at 5,000 rows per run to keep deployment costs predictable.",
    "LLM tool calling requires an API key. Free-form Q&A prefers Groq's free tier with a free key; without a key it can use a rate-limited no-key provider, and deterministic fact-based answers remain available.",
    "Q&A reads the stored run payload and does not query a live database or external dataset.",
    "Progress is shown as an indeterminate working state, not live streamed per-tool events.",
    "SQLite persistence is local to the backend container; Supabase can be added for shared history.",
    "Artifacts are stored on the backend filesystem; object storage is recommended for production scale.",
    "The API is not yet authenticated; deployment should place it behind a private network or add auth.",
])
story += [p("8. Why JSON Appears", h1)]
story += [p(
    "JSON remains the internal API contract, which is normal for web applications. It is no longer the downloadable model artifact. The generated-model screen downloads a real .joblib file, while JSON is only used for request/response payloads and run metadata."
)]
story.append(PageBreak())

# Roadmap
story += [p("9. Recommended Roadmap - What We Want to Add More", h1)]
roadmap = [
    ["Phase", "Work", "Result"],
    ["1. Live agent streaming", "Stream tool events to the frontend with Server-Sent Events or WebSockets.", "Real-time stage-by-stage progress."],
    ["2. Shared persistence", "Store runs, steps and artifacts in Supabase PostgreSQL and Storage.", "Cross-device history and durable artifacts."],
    ["3. API security", "Add API keys or JWT verification to FastAPI endpoints.", "Safe public deployment."],
    ["4. More algorithms", "Add Extra Trees, CatBoost and hyperparameter search where appropriate.", "Broader automated model search."],
    ["5. Better target dialogue", "Let the agent ask the user to confirm low-confidence target inference.", "Fewer wrong target choices."],
    ["6. Data validation", "Add schema constraints, PII detection and class-imbalance warnings.", "More trustworthy data handling."],
    ["7. Evaluation depth", "Add ROC-AUC, per-class reports and calibration plots.", "Richer model comparison."],
]
story += [make_table(roadmap, [30 * mm, 88 * mm, 56 * mm])]
story += [p("10. Deployment, Attribution and Submission Method", h1)]
story += bullets([
    "Developer: Iyyappan S. This is a final year project.",
    "GitHub repository: https://github.com/iyyappan-tsn/amla-autonomous-ml-agent",
    "Deployed frontend (Vercel): https://amla-autonomous-ml-agent.vercel.app",
    "Deployed backend health (Render): https://amla-python-backend.onrender.com/health",
    "The Vercel project sets PYTHON_BACKEND_URL to the Render service URL and redeploys automatically from the main branch.",
    "Q&A endpoint: POST /api/runs/{run_id}/ask with a JSON body such as {\"question\": \"Which model was selected?\"}. The frontend calls it through /api/backend.",
    "Submit the GitHub link, deployed frontend URL, backend health URL, and this PDF report.",
])
story += [Spacer(1, 2 * mm), p("The deployed frontend was verified with the sample churn dataset: a real model was trained, the .joblib artifact and SHAP PNG were downloaded, and both single-record and batch CSV predictions succeeded.", small)]
story += [p("11. Conclusion", h1)]
story += [p(
    "AMLA now satisfies the core original vision: a user uploads a dataset, a tool-calling agent performs real ML engineering, models are trained and compared with proper libraries, results are explained visually, a reusable .joblib model is downloaded, and predictions are available for new records."
)]
story += [p(
    "The strongest next improvements are live progress streaming, shared cloud persistence and API security. The current implementation is suitable for demonstration, evaluation and final year project submission by Iyyappan S."
)]

doc.build(story)
print("Wrote", OUT_FILE)

FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

ENV PYTHONUNBUFFERED=1
ENV AMLA_DB_PATH=/app/data/amla.db
ENV AMLA_ARTIFACT_DIR=/app/data/artifacts

RUN mkdir -p /app/data/artifacts

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

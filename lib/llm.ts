interface ExplanationInput {
  datasetName: string;
  target: string;
  task: string;
  rows: number;
  columns: number;
  missing: number;
  duplicates: number;
  selectedAlgorithm: string;
  f1: number;
  accuracy: number;
}

export async function generateExplanation(input: ExplanationInput): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              "You are the explanation agent in an autonomous machine-learning platform. Explain model decisions in plain language, two or three sentences, without jargon or invented details.",
          },
          {
            role: "user",
            content: `Dataset: ${input.datasetName}. Rows: ${input.rows}. Columns: ${input.columns}. Missing cells: ${input.missing}. Duplicates: ${input.duplicates}. Task: ${input.task}. Target: ${input.target}. Selected algorithm: ${input.selectedAlgorithm}. Validation F1: ${input.f1.toFixed(3)}. Accuracy: ${(input.accuracy * 100).toFixed(1)}%. Explain why this algorithm was selected and how the preparation choices affected the result.`,
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) return null;
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return payload.choices?.[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}

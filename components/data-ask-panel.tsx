"use client";

import { useState } from "react";
import { Bot, CornerDownLeft, Loader2, MessageCircleQuestion, Sparkles, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface AskMessage {
  role: "user" | "assistant";
  content: string;
  mode?: string;
  note?: string;
}

const SUGGESTIONS = [
  "Which model was selected and why?",
  "What are the top features?",
  "How many rows and columns are there?",
  "How were missing values handled?",
  "Explain the confusion matrix.",
];

export function DataAskPanel({
  runId,
  enabled,
  className,
}: {
  runId: string;
  enabled: boolean;
  className?: string;
}) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<AskMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function send(questionText: string) {
    const clean = questionText.trim();
    if (!clean || loading || !enabled) return;
    setError("");
    setQuestion("");
    setMessages((current) => [...current, { role: "user", content: clean }]);
    setLoading(true);
    try {
      const response = await fetch(`/api/backend/runs/${runId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: clean }),
      });
      const payload = (await response.json()) as {
        answer?: string;
        mode?: string;
        note?: string;
        detail?: string;
      };
      if (!response.ok || !payload.answer) {
        throw new Error(payload.detail ?? "The data assistant could not answer that question.");
      }
      setMessages((current) => [
        ...current,
        { role: "assistant", content: payload.answer!, mode: payload.mode, note: payload.note },
      ]);
    } catch (askError) {
      setError(askError instanceof Error ? askError.message : "The data assistant is unavailable.");
    } finally {
      setLoading(false);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(question);
  }

  return (
    <section className={cn("card overflow-hidden", className)}>
      <div className="border-b border-line bg-gradient-to-br from-brand-soft/80 via-surface to-surface px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-brand text-white shadow-sm">
              <MessageCircleQuestion className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-bold">Ask About Your Data</h2>
              <p className="mt-0.5 text-xs text-muted">Ask a question about this run, its metrics or its features.</p>
            </div>
          </div>
          <span className="badge-brand">
            <Sparkles className="size-3.5" /> AI assistant
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {!enabled ? (
          <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <p>Generate a real model first. The assistant answers from a completed run&apos;s stored profile and metrics.</p>
          </div>
        ) : (
          <>
            {messages.length === 0 && (
              <div className="rounded-xl border border-line bg-subtle p-4">
                <div className="flex items-start gap-3">
                  <Bot className="mt-0.5 size-4 shrink-0 text-brand" />
                  <div>
                    <p className="text-sm font-semibold">Ask in plain language</p>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      For example: “Which feature mattered most?” or “How did missing values get handled?” Answers use the recorded run facts only.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {messages.length > 0 && (
              <div className="mb-5 max-h-[430px] space-y-4 overflow-y-auto pr-1">
                {messages.map((message, index) => (
                  <div key={`${message.role}-${index}`} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6", message.role === "user" ? "bg-brand text-white" : "border border-line bg-subtle text-ink")}>
                      {message.role === "assistant" && (
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
                            {message.mode === "groq"
                              ? "Groq answer"
                              : message.mode === "llm"
                                ? "LLM answer"
                                : message.mode === "free-llm"
                                  ? "Free LLM answer"
                                  : message.mode === "deterministic-fallback"
                                    ? "Facts fallback"
                                    : "Run facts"}
                          </span>
                          {message.mode !== "llm" && message.mode !== "groq" && <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted">no key required</span>}
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      {message.note && <p className="mt-2 text-[11px] leading-5 text-muted">{message.note}</p>}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                    <Loader2 className="size-3.5 animate-spin text-brand" /> Reading the run facts…
                  </div>
                )}
              </div>
            )}

            {error && <p className="mb-3 text-sm font-medium text-red-500">{error}</p>}

            <div className="mb-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void send(suggestion)}
                  disabled={loading}
                  className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-[11px] font-semibold text-muted transition hover:border-brand/40 hover:bg-brand-soft/50 hover:text-brand disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask about this dataset or model…"
                maxLength={1000}
                disabled={loading}
                className="input flex-1"
                aria-label="Question about this data"
              />
              <button type="submit" disabled={loading || !question.trim()} className="btn-primary shrink-0">
                {loading ? <Loader2 className="size-4 animate-spin" /> : <CornerDownLeft className="size-4" />}
                Ask
              </button>
            </form>
            <p className="mt-3 text-[11px] leading-5 text-muted">
              Answers are grounded in this run&apos;s profile and metrics. The assistant uses Groq when <code className="font-mono text-[10px]">GROQ_API_KEY</code> is set, then an OpenAI-compatible key, then a free no-key LLM; otherwise it answers deterministically from the recorded facts.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

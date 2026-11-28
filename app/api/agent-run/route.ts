import { NextResponse } from "next/server";
import { runAgentWorkflow } from "@/lib/agents";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      csv?: string;
      datasetName?: string;
      target?: string;
    };

    if (!body.csv || typeof body.csv !== "string") {
      return NextResponse.json({ error: "A CSV payload is required." }, { status: 400 });
    }

    const backendUrl = process.env.PYTHON_BACKEND_URL?.replace(/\/$/, "");
    if (backendUrl) {
      const backendResponse = await fetch(`${backendUrl}/api/agent-run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      const payload = (await backendResponse.json()) as Record<string, unknown>;
      if (!backendResponse.ok) {
        const message = typeof payload.detail === "string" ? payload.detail : "The Python agent workflow failed.";
        return NextResponse.json({ error: message }, { status: backendResponse.status });
      }
      return NextResponse.json({ run: payload });
    }

    const run = await runAgentWorkflow({
      csv: body.csv,
      datasetName: body.datasetName ?? "uploaded_dataset.csv",
      target: body.target,
    });

    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("agent_runs").insert({
          user_id: user.id,
          run_id: run.id,
          dataset_name: run.datasetName,
          target_column: run.target,
          task: run.task,
          algorithm: run.selectedAlgorithm,
          metrics: run.model,
          payload: run,
        });
      }
    }

    return NextResponse.json({ run });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The agent workflow failed.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}

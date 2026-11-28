"use client";

import { useEffect, useState } from "react";
import type { AgentRun } from "@/lib/types";

const STORAGE_KEY = "amla:last-run";
const EVENT_NAME = "amla:run-updated";

export function saveLastRun(run: AgentRun) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(run));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: run }));
  } catch {
    // Ignore storage failures.
  }
}

export function useLastRun(fallback: AgentRun) {
  const [run, setRun] = useState<AgentRun>(fallback);

  useEffect(() => {
    function load() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) setRun(JSON.parse(stored) as AgentRun);
      } catch {
        // Keep the fallback run.
      }
    }
    load();
    window.addEventListener(EVENT_NAME, load);
    return () => window.removeEventListener(EVENT_NAME, load);
  }, []);

  return run;
}

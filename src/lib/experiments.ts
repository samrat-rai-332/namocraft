"use client";

const VISITOR_ID_KEY = "exp-visitor-id";

function hashString(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function resolveVariant(experimentKey: string, visitorId: string): "A" | "B" {
  return hashString(`${experimentKey}:${visitorId}`) % 2 === 0 ? "A" : "B";
}

export function getOrCreateVisitorId() {
  if (typeof window === "undefined") return "server";

  const existing = window.localStorage.getItem(VISITOR_ID_KEY);
  if (existing) return existing;

  const next = `v_${crypto.randomUUID()}`;
  window.localStorage.setItem(VISITOR_ID_KEY, next);
  return next;
}

export async function trackExperimentEvent(input: {
  experimentKey: string;
  variant: "A" | "B";
  eventType: "impression" | "click" | "conversion";
  source?: string;
  visitorId?: string;
}) {
  try {
    await fetch("/api/experiments/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      keepalive: true,
    });
  } catch {
    // Experiments must not block UX.
  }
}

"use client";

import { useState } from "react";

interface BackInStockFormProps {
  productId: number;
  defaultEmail?: string;
}

export function BackInStockForm({ productId, defaultEmail = "" }: BackInStockFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);

  const submitAlert = async () => {
    if (!email || !email.includes("@")) {
      setState("error");
      return;
    }

    setBusy(true);
    setState("idle");

    try {
      const res = await fetch("/api/back-in-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, email }),
      });

      setState(res.ok ? "saved" : "error");
    } catch {
      setState("error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
      <p className="text-sm font-medium text-amber-900">Out of stock</p>
      <p className="mt-1 text-xs text-amber-800">Get an email when this item is available again.</p>
      <div className="mt-3 flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setState("idle");
          }}
          placeholder="you@example.com"
          className="flex-1 rounded-md border border-amber-300 bg-white px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={submitAlert}
          disabled={busy}
          className="rounded-md bg-amber-700 px-3 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-70"
        >
          Notify Me
        </button>
      </div>
      {state === "saved" && <p className="mt-2 text-xs text-green-700">Alert saved. We will notify you.</p>}
      {state === "error" && <p className="mt-2 text-xs text-red-600">Enter a valid email and try again.</p>}
    </div>
  );
}

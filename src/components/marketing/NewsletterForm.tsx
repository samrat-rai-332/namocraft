"use client";

import { useState, FormEvent } from "react";
import { cn } from "@/lib/utils";

type NewsletterFormProps = {
  source?: string;
  dark?: boolean;
};

export function NewsletterForm({ source = "footer", dark = false }: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus("loading");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });

      if (res.ok) {
        setStatus("success");
        setEmail("");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <p className={cn("text-sm", dark ? "text-green-400" : "text-success")}>
        Thanks for subscribing! Check your email for 10% off.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email"
        required
        className={cn(
          "flex-1 px-3 py-2 text-sm rounded-md border focus:outline-none focus:ring-1 focus:ring-accent/50 transition-colors",
          dark
            ? "bg-stone-800 border-stone-700 text-white placeholder:text-stone-500 focus:border-amber-600"
            : "bg-white border-stone-300 text-foreground placeholder:text-stone-400 focus:border-accent"
        )}
      />
      <button
        type="submit"
        disabled={status === "loading"}
        className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors disabled:opacity-50 cursor-pointer"
      >
        {status === "loading" ? "..." : "Join"}
      </button>
      {status === "error" && (
        <p className="text-xs text-error mt-1">Something went wrong. Try again.</p>
      )}
    </form>
  );
}

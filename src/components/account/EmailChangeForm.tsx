"use client";

import { useState } from "react";
import { Mail, ArrowRight, Check } from "lucide-react";

interface EmailChangeFormProps {
  currentEmail: string;
}

export function EmailChangeForm({ currentEmail }: EmailChangeFormProps) {
  const [step, setStep] = useState<"idle" | "enter-email" | "verify">("idle");
  const [newEmail, setNewEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSendOtp() {
    if (!newEmail || !newEmail.includes("@")) {
      setError("Enter a valid email");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/account/change-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setStep("verify");
      } else {
        setError(data.error || "Failed to send code");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    if (code.length !== 6) {
      setError("Enter the 6-digit code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/account/verify-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (data.success) {
        setDone(true);
        setTimeout(() => window.location.reload(), 1500);
      } else {
        setError(data.error || "Verification failed");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2 text-green-700 bg-green-50 rounded-lg px-3 py-2 text-sm">
        <Check className="w-4 h-4" />
        Email updated! Refreshing...
      </div>
    );
  }

  if (step === "idle") {
    return (
      <div>
        <div className="flex items-center gap-2">
          <input
            type="email"
            value={currentEmail}
            disabled
            className="flex-1 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-500"
          />
          <button
            type="button"
            onClick={() => setStep("enter-email")}
            className="shrink-0 flex items-center gap-1.5 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            Change
          </button>
        </div>
      </div>
    );
  }

  if (step === "enter-email") {
    return (
      <div className="space-y-2">
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="New email address"
          className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 outline-none"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSendOtp}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800 transition-colors disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Code"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { setStep("idle"); setError(""); }}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-50"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-stone-500">
        We sent a 6-digit code to <strong>{currentEmail}</strong>
      </p>
      <input
        type="text"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        placeholder="Enter 6-digit code"
        className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-center tracking-[6px] font-mono text-lg focus:border-amber-600 outline-none"
        maxLength={6}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleVerify}
          disabled={loading}
          className="flex-1 rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800 transition-colors disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify & Change Email"}
        </button>
        <button
          type="button"
          onClick={() => { setStep("idle"); setError(""); setCode(""); }}
          className="rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

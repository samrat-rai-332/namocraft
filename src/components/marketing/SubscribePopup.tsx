"use client";

import { useState, useEffect, FormEvent } from "react";
import { X, Gift } from "lucide-react";

export function SubscribePopup() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  useEffect(() => {
    const dismissed = localStorage.getItem("popup-dismissed");
    if (dismissed) return;

    const timer = setTimeout(() => setOpen(true), 8000);

    const handleScroll = () => {
      const scrollPercent =
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
      if (scrollPercent > 50 && !localStorage.getItem("popup-dismissed")) {
        setOpen(true);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    localStorage.setItem("popup-dismissed", "true");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus("loading");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "popup" }),
      });

      if (res.ok) {
        setStatus("success");
        setTimeout(dismiss, 3000);
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="relative bg-white rounded-xl shadow-2xl max-w-md w-full p-8">
        <button
          onClick={dismiss}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-600 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Gift className="w-7 h-7 text-accent" />
          </div>

          {status === "success" ? (
            <>
              <h2 className="text-xl font-semibold text-foreground">Welcome!</h2>
              <p className="mt-2 text-sm text-muted">
                Check your email for your 10% discount code. Happy shopping!
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold text-foreground">
                Get 10% Off Your First Order
              </h2>
              <p className="mt-2 text-sm text-muted">
                Subscribe to receive exclusive offers, new arrivals, and a piece of Himalayan
                culture in your inbox.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  className="w-full px-4 py-3 text-sm border border-stone-300 rounded-md focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/50"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="w-full px-4 py-3 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {status === "loading" ? "Subscribing..." : "Get My 10% Off"}
                </button>
                {status === "error" && (
                  <p className="text-xs text-error">Something went wrong. Please try again.</p>
                )}
              </form>

              <p className="mt-4 text-xs text-stone-400">
                No spam, ever. Unsubscribe anytime.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

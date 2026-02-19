"use client";

import { useState } from "react";

export interface ProductReviewView {
  id: number;
  rating: number;
  title: string | null;
  body: string;
  customerEmail: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

interface ProductReviewsProps {
  productId: number;
  reviews: ProductReviewView[];
  canSubmit: boolean;
}

export function ProductReviews({ productId, reviews, canSubmit }: ProductReviewsProps) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"idle" | "submitted" | "error">("idle");
  const [busy, setBusy] = useState(false);

  const submitReview = async () => {
    if (!body.trim()) {
      setStatus("error");
      return;
    }

    setBusy(true);
    setStatus("idle");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          title,
          body,
        }),
      });

      setStatus(res.ok ? "submitted" : "error");
      if (res.ok) {
        setTitle("");
        setBody("");
      }
    } catch {
      setStatus("error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-16">
      <h2 className="text-xl font-semibold text-foreground">Customer Reviews</h2>

      <div className="mt-5 space-y-4">
        {reviews.map((review) => (
          <article key={review.id} className="rounded-lg border border-stone-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">{review.title || "Verified customer review"}</p>
              <p className="text-xs text-stone-500">{new Date(review.createdAt).toLocaleDateString()}</p>
            </div>
            <p className="mt-1 text-xs text-amber-700">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
            <p className="mt-2 text-sm text-stone-700 whitespace-pre-wrap">{review.body}</p>
            <p className="mt-2 text-xs text-muted">
              {review.customerEmail.replace(/(^.).*(@.*$)/, "$1***$2")}
              {review.verifiedPurchase ? " • Verified purchase" : ""}
            </p>
          </article>
        ))}

        {reviews.length === 0 && (
          <div className="rounded-lg border border-dashed border-stone-300 p-4 text-sm text-muted">
            No approved reviews yet.
          </div>
        )}
      </div>

      <div className="mt-8 rounded-lg border border-stone-200 bg-stone-50 p-4">
        <h3 className="text-sm font-semibold text-foreground">Write a Review</h3>
        {!canSubmit ? (
          <p className="mt-2 text-sm text-muted">Sign in to submit a review.</p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs text-stone-600">
                Rating
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-stone-300 px-2 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((value) => (
                    <option key={value} value={value}>
                      {value} star{value > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-stone-600">
                Title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-stone-300 px-2 py-2 text-sm"
                  placeholder="Short summary"
                />
              </label>
            </div>
            <label className="mt-3 block text-xs text-stone-600">
              Review
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                className="mt-1 w-full rounded-md border border-stone-300 px-2 py-2 text-sm"
                placeholder="Share your experience"
              />
            </label>
            <button
              type="button"
              onClick={submitReview}
              disabled={busy}
              className="mt-3 rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-70"
            >
              Submit Review
            </button>
            {status === "submitted" && (
              <p className="mt-2 text-xs text-green-700">Thanks. Your review is pending moderation.</p>
            )}
            {status === "error" && (
              <p className="mt-2 text-xs text-red-600">Could not submit review right now.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

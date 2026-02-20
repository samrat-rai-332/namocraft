"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { trackAddToWishlist } from "@/lib/analytics";

interface WishlistButtonProps {
  productId: number;
  productName?: string;
  productPriceCents?: number;
  initiallySaved: boolean;
}

export function WishlistButton({ productId, productName, productPriceCents, initiallySaved }: WishlistButtonProps) {
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const toggleWishlist = async () => {
    setBusy(true);

    try {
      const res = await fetch("/api/wishlist/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      const data = await res.json();
      if (res.status === 401) {
        router.push("/auth/signin");
        return;
      }
      if (!res.ok) return;

      setSaved(Boolean(data.active));
      if (data.active && productName && productPriceCents) {
        trackAddToWishlist({ id: productId, name: productName, priceCents: productPriceCents });
      }
    } catch {
      // silently fail
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleWishlist}
      disabled={busy}
      className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-70"
    >
      <Heart className={`h-4 w-4 ${saved ? "fill-current text-red-500" : ""}`} />
      {saved ? "Saved to Wishlist" : "Save to Wishlist"}
    </button>
  );
}

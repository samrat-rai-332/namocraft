"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { clearCart } from "@/lib/cart";
import { trackPurchase } from "@/lib/analytics";
import { Button } from "@/components/ui/Button";
import { CheckCircle } from "lucide-react";
import { Suspense } from "react";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    if (sessionId) {
      trackPurchase(sessionId, 0);
      clearCart();
    }
  }, [sessionId]);

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <CheckCircle className="w-16 h-16 text-success mx-auto mb-6" />
      <h1 className="text-2xl md:text-3xl font-semibold text-foreground">
        Thank You for Your Order!
      </h1>
      <p className="mt-4 text-muted leading-relaxed">
        Your order has been placed successfully. You&apos;ll receive a confirmation email
        shortly with your order details.
      </p>
      <p className="mt-2 text-sm text-muted">
        Every purchase supports artisans in Nepal and helps preserve Himalayan traditions.
      </p>
      <Link href="/products" className="inline-block mt-8">
        <Button size="lg">Continue Shopping</Button>
      </Link>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="max-w-lg mx-auto px-4 py-20 text-center text-muted">Loading...</div>}>
      <CheckoutSuccessContent />
    </Suspense>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCart, updateQuantity, removeFromCart, getCartTotal, CartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { SHIPPING_RATE_CENTS, FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/constants";
import type { Product } from "@/db/schema";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import { trackBeginCheckout } from "@/lib/analytics";

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [reminderEmail, setReminderEmail] = useState("");
  const [reminderStatus, setReminderStatus] = useState<"idle" | "saved" | "error">("idle");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [discountCents, setDiscountCents] = useState(0);
  const [shippingCents, setShippingCents] = useState<number | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [upsellProducts, setUpsellProducts] = useState<Product[]>([]);

  useEffect(() => {
    setItems(getCart());
    const handleUpdate = () => setItems(getCart());
    window.addEventListener("cart-updated", handleUpdate);
    return () => window.removeEventListener("cart-updated", handleUpdate);
  }, []);

  useEffect(() => {
    const savedEmail = localStorage.getItem("cart-reminder-email");
    if (savedEmail) {
      setReminderEmail(savedEmail);
    }
  }, []);

  const subtotal = getCartTotal(items);
  const shipping = shippingCents ?? (subtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_RATE_CENTS);
  const total = Math.max(0, subtotal + shipping - discountCents);

  useEffect(() => {
    setDiscountCents(0);
    setAppliedCouponCode("");
    setCouponError("");
  }, [subtotal]);

  useEffect(() => {
    if (items.length === 0) {
      setUpsellProducts([]);
      return;
    }

    const loadUpsells = async () => {
      try {
        const res = await fetch("/api/recommendations/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cartProductIds: items.map((i) => i.id) }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.products)) {
          setUpsellProducts(data.products);
        }
      } catch {
        setUpsellProducts([]);
      }
    };

    void loadUpsells();
  }, [items]);

  useEffect(() => {
    if (items.length === 0) {
      setShippingCents(0);
      return;
    }

    const fetchShippingQuote = async () => {
      try {
        const res = await fetch("/api/shipping/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
        const data = await res.json();
        if (res.ok && typeof data.shippingCents === "number") {
          setShippingCents(data.shippingCents);
          return;
        }
      } catch {
        // Fallback handled below.
      }

      setShippingCents(subtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_RATE_CENTS);
    };

    void fetchShippingQuote();
  }, [items, subtotal]);

  useEffect(() => {
    if (!reminderEmail || items.length === 0) return;

    const timeout = window.setTimeout(async () => {
      try {
        await fetch("/api/abandoned-cart/capture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: reminderEmail,
            items,
            subtotalCents: subtotal,
            couponCode: appliedCouponCode || undefined,
          }),
        });
      } catch {
        // Silent fail: capture should never block checkout/cart UX.
      }
    }, 1200);

    return () => window.clearTimeout(timeout);
  }, [reminderEmail, items, subtotal, appliedCouponCode]);

  const saveReminderEmail = async () => {
    if (!reminderEmail || !reminderEmail.includes("@")) {
      setReminderStatus("error");
      return;
    }

    localStorage.setItem("cart-reminder-email", reminderEmail.trim().toLowerCase());

    try {
      const res = await fetch("/api/abandoned-cart/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: reminderEmail,
          items,
          subtotalCents: subtotal,
          couponCode: appliedCouponCode || undefined,
        }),
      });

      setReminderStatus(res.ok ? "saved" : "error");
    } catch {
      setReminderStatus("error");
    }
  };

  const handleApplyCoupon = async () => {
    setCouponLoading(true);
    setCouponError("");

    try {
      const res = await fetch("/api/discount/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, subtotalCents: subtotal, items }),
      });

      const data = await res.json();

      if (!res.ok) {
        setAppliedCouponCode("");
        setDiscountCents(0);
        setCouponError(data.error || "Invalid coupon code");
        return;
      }

      setAppliedCouponCode(data.code);
      setDiscountCents(data.discountCents || 0);
    } catch {
      setCouponError("Could not validate coupon right now");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckout = async () => {
    setLoading(true);
    trackBeginCheckout(total);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          couponCode: appliedCouponCode || undefined,
          referralCode: referralCode.trim().toUpperCase() || undefined,
        }),
      });

      const { url, error } = await res.json();
      if (url) {
        window.location.href = url;
      } else if (error) {
        setCouponError(error);
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center">
        <ShoppingBag className="w-16 h-16 text-stone-300 mx-auto mb-4" />
        <h1 className="text-2xl font-semibold text-foreground">Your cart is empty</h1>
        <p className="mt-2 text-muted">Looks like you haven&apos;t added anything yet.</p>
        <Link href="/products" className="inline-block mt-6">
          <Button className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Continue Shopping
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-8">
        Shopping Cart
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex gap-4 bg-white border border-stone-200 rounded-lg p-4"
            >
              <div className="w-20 h-20 relative bg-stone-100 rounded-md overflow-hidden flex-shrink-0">
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  href={`/products/${item.slug}`}
                  className="text-sm font-medium text-foreground hover:text-accent transition-colors line-clamp-1"
                >
                  {item.name}
                </Link>
                <p className="text-sm text-muted mt-1">
                  {formatPrice(item.priceCents)}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="p-1 text-stone-400 hover:text-foreground transition-colors cursor-pointer"
                    aria-label="Decrease"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="p-1 text-stone-400 hover:text-foreground transition-colors cursor-pointer"
                    aria-label="Increase"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-col items-end justify-between">
                <span className="text-sm font-medium text-foreground">
                  {formatPrice(item.priceCents * item.quantity)}
                </span>
                <button
                  onClick={() => removeFromCart(item.id)}
                  className="p-1 text-stone-400 hover:text-error transition-colors cursor-pointer"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="bg-white border border-stone-200 rounded-lg p-6 h-fit sticky top-24">
          <h2 className="text-lg font-semibold text-foreground mb-4">Order Summary</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount{appliedCouponCode ? ` (${appliedCouponCode})` : ""}</span>
                <span>-{formatPrice(discountCents)}</span>
              </div>
            )}
            {shipping > 0 && (
              <p className="text-xs text-muted">
                Free shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}
              </p>
            )}

            <div className="pt-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                Cart Reminder Email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={reminderEmail}
                  onChange={(e) => {
                    setReminderEmail(e.target.value);
                    setReminderStatus("idle");
                  }}
                  placeholder="you@example.com"
                  className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={saveReminderEmail}
                  className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Save
                </button>
              </div>
              {reminderStatus === "saved" && (
                <p className="mt-2 text-xs text-green-700">Saved. We can remind you if your cart is left behind.</p>
              )}
              {reminderStatus === "error" && (
                <p className="mt-2 text-xs text-red-600">Enter a valid email to save reminders.</p>
              )}
            </div>

            <div className="pt-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                Referral Code
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="Optional referral code"
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="pt-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME10"
                  className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={couponLoading}
                  className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-60"
                >
                  {couponLoading ? "..." : "Apply"}
                </button>
              </div>
              {couponError && <p className="mt-2 text-xs text-red-600">{couponError}</p>}
            </div>

            <div className="border-t border-stone-200 pt-3 flex justify-between font-semibold text-foreground">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
          <Button
            onClick={handleCheckout}
            disabled={loading}
            size="lg"
            className="w-full mt-6"
          >
            {loading ? "Redirecting..." : "Proceed to Checkout"}
          </Button>
          <Link
            href="/products"
            className="block text-center text-sm text-muted hover:text-foreground mt-3 transition-colors"
          >
            Continue Shopping
          </Link>

          <div className="mt-6 pt-5 border-t border-stone-200 space-y-2">
            <div className="flex items-start gap-2 text-xs text-muted">
              <ShieldCheck className="w-4 h-4 mt-0.5 text-stone-500" />
              <span>Secure checkout powered by Stripe.</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-muted">
              <Truck className="w-4 h-4 mt-0.5 text-stone-500" />
              <span>Orders usually ship in 1-2 business days.</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-muted">
              <RotateCcw className="w-4 h-4 mt-0.5 text-stone-500" />
              <span>Easy returns within 14 days.</span>
            </div>
          </div>
        </div>
      </div>

      {upsellProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-foreground mb-5">Complete Your Collection</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upsellProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="rounded-lg border border-stone-200 bg-white p-3 hover:shadow-sm transition-shadow"
              >
                <div className="aspect-square relative rounded-md overflow-hidden bg-stone-100">
                  <Image
                    src={product.imageUrl}
                    alt={product.imageAlt || product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 50vw, 25vw"
                  />
                </div>
                <p className="mt-3 text-sm font-medium text-foreground line-clamp-2">{product.name}</p>
                <p className="mt-1 text-sm text-stone-600">{formatPrice(product.priceCents)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

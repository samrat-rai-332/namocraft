"use client";

type GtagFn = (command: "event", eventName: string, params?: Record<string, unknown>) => void;
type FbqFn = (command: "track", eventName: string, params?: Record<string, unknown>) => void;

// Google Analytics 4
export function trackEvent(eventName: string, params?: Record<string, unknown>) {
  if (typeof window !== "undefined" && "gtag" in window) {
    (window as unknown as { gtag: GtagFn }).gtag("event", eventName, params);
  }
}

export function trackViewItem(product: { id: number; name: string; priceCents: number; category?: string }) {
  trackEvent("view_item", {
    currency: "USD",
    value: product.priceCents / 100,
    items: [{ item_id: product.id, item_name: product.name, price: product.priceCents / 100 }],
  });

  // Meta Pixel – ViewContent
  if (typeof window !== "undefined" && "fbq" in window) {
    (window as unknown as { fbq: FbqFn }).fbq("track", "ViewContent", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      content_category: product.category || undefined,
      value: product.priceCents / 100,
      currency: "USD",
    });
  }
}

export function trackSearch(query: string) {
  trackEvent("search", { search_term: query });

  if (typeof window !== "undefined" && "fbq" in window) {
    (window as unknown as { fbq: FbqFn }).fbq("track", "Search", {
      search_string: query,
    });
  }
}

export function trackAddToWishlist(product: { id: number; name: string; priceCents: number }) {
  trackEvent("add_to_wishlist", {
    currency: "USD",
    value: product.priceCents / 100,
    items: [{ item_id: product.id, item_name: product.name, price: product.priceCents / 100 }],
  });

  if (typeof window !== "undefined" && "fbq" in window) {
    (window as unknown as { fbq: FbqFn }).fbq("track", "AddToWishlist", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: product.priceCents / 100,
      currency: "USD",
    });
  }
}

export function trackAddToCart(product: { id: number; name: string; priceCents: number }, quantity: number) {
  trackEvent("add_to_cart", {
    currency: "USD",
    value: (product.priceCents * quantity) / 100,
    items: [{ item_id: product.id, item_name: product.name, price: product.priceCents / 100, quantity }],
  });

  // Meta Pixel
  if (typeof window !== "undefined" && "fbq" in window) {
    (window as unknown as { fbq: FbqFn }).fbq("track", "AddToCart", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: (product.priceCents * quantity) / 100,
      currency: "USD",
    });
  }
}

export function trackBeginCheckout(totalCents: number) {
  trackEvent("begin_checkout", { currency: "USD", value: totalCents / 100 });

  if (typeof window !== "undefined" && "fbq" in window) {
    (window as unknown as { fbq: FbqFn }).fbq("track", "InitiateCheckout", {
      value: totalCents / 100,
      currency: "USD",
    });
  }
}

export function trackPurchase(orderId: string, totalCents: number) {
  trackEvent("purchase", {
    transaction_id: orderId,
    currency: "USD",
    value: totalCents / 100,
  });

  if (typeof window !== "undefined" && "fbq" in window) {
    (window as unknown as { fbq: FbqFn }).fbq("track", "Purchase", {
      value: totalCents / 100,
      currency: "USD",
    });
  }
}

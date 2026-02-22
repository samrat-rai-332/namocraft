import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_RATE_CENTS, SITE_URL } from "@/lib/constants";

export interface CheckoutCartItem {
  id: number;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
}

export function computeCheckoutTotals(items: CheckoutCartItem[], shippingCentsOverride?: number) {
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.priceCents * item.quantity,
    0
  );

  const shippingCents =
    typeof shippingCentsOverride === "number"
      ? Math.max(0, Math.floor(shippingCentsOverride))
      : subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : SHIPPING_RATE_CENTS;

  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}

export function buildStripeLineItems(items: CheckoutCartItem[], shippingCentsOverride?: number) {
  const { shippingCents } = computeCheckoutTotals(items, shippingCentsOverride);

  const lineItems = items.map((item) => ({
    price_data: {
      currency: "usd",
      product_data: {
        name: item.name,
        images: item.imageUrl.startsWith("http")
          ? [item.imageUrl]
          : [`${SITE_URL}${item.imageUrl}`],
      },
      unit_amount: item.priceCents,
    },
    quantity: item.quantity,
  }));

  if (shippingCents > 0) {
    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: {
          name: "Shipping",
          images: [],
        },
        unit_amount: shippingCents,
      },
      quantity: 1,
    });
  }

  return lineItems;
}

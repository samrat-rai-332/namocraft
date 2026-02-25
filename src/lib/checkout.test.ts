import { describe, expect, it } from "vitest";
import { buildStripeLineItems, computeCheckoutTotals } from "@/lib/checkout";

describe("checkout helpers", () => {
  it("computes totals and shipping for low subtotal", () => {
    const totals = computeCheckoutTotals([
      {
        id: 1,
        name: "Product A",
        slug: "product-a",
        priceCents: 1200,
        imageUrl: "/images/a.png",
        quantity: 2,
      },
    ]);

    expect(totals.subtotalCents).toBe(2400);
    expect(totals.shippingCents).toBeGreaterThan(0);
    expect(totals.totalCents).toBe(totals.subtotalCents + totals.shippingCents);
  });

  it("does not add shipping line item when free shipping applies", () => {
    const items = [
      {
        id: 2,
        name: "Product B",
        slug: "product-b",
        priceCents: 6000,
        imageUrl: "/images/b.png",
        quantity: 1,
      },
    ];

    const lineItems = buildStripeLineItems(items);

    expect(lineItems).toHaveLength(1);
    expect(lineItems[0].price_data.product_data.name).toBe("Product B");
  });

  it("adds shipping line item when subtotal is below free shipping threshold", () => {
    const items = [
      {
        id: 3,
        name: "Product C",
        slug: "product-c",
        priceCents: 1000,
        imageUrl: "/images/c.png",
        quantity: 1,
      },
    ];

    const lineItems = buildStripeLineItems(items);

    expect(lineItems).toHaveLength(2);
    expect(lineItems[1].price_data.product_data.name).toBe("Shipping");
  });
});

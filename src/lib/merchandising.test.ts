import { describe, expect, it } from "vitest";
import { computeBundleSavingsCents, rankCartUpsells } from "@/lib/merchandising";
import type { Product } from "@/db/schema";

function product(overrides: Partial<Product>): Product {
  const now = new Date();
  return {
    id: 1,
    name: "Item",
    slug: "item",
    description: "desc",
    features: null,
    priceCents: 1000,
    costCents: null,
    comparePriceCents: null,
    categoryId: 1,
    imageUrl: "/x.jpg",
    imageAlt: null,
    inventoryQty: 3,
    isFeatured: false,
    isActive: true,
    metaTitle: null,
    metaDescription: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("merchandising helpers", () => {
  it("computes bundle savings", () => {
    expect(computeBundleSavingsCents(2000, 15)).toBe(300);
  });

  it("ranks cart upsells and excludes cart items", () => {
    const items = [
      product({ id: 1, categoryId: 1 }),
      product({ id: 2, categoryId: 1, isFeatured: true }),
      product({ id: 3, categoryId: 2 }),
    ];

    const ranked = rankCartUpsells({
      allProducts: items,
      cartProductIds: [1],
      cartCategoryIds: [1],
    });

    expect(ranked.find((x) => x.id === 1)).toBeUndefined();
    expect(ranked[0]?.id).toBe(2);
  });
});

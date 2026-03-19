import { describe, expect, it } from "vitest";
import {
  computeProductRelevanceScore,
  filterAndSortProducts,
  getRelatedProducts,
} from "@/lib/discovery";
import type { Product } from "@/db/schema";

function product(overrides: Partial<Product>): Product {
  const now = new Date();
  return {
    id: 1,
    name: "Himalayan Tea",
    slug: "himalayan-tea",
    description: "Organic tea from the mountains",
    features: null,
    priceCents: 1999,
    costCents: null,
    comparePriceCents: null,
    categoryId: 1,
    imageUrl: "/images/tea.jpg",
    imageAlt: null,
    inventoryQty: 10,
    isFeatured: false,
    isActive: true,
    metaTitle: null,
    metaDescription: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("discovery helpers", () => {
  it("assigns higher relevance to strong name matches", () => {
    const p = product({ name: "Himalayan Tea" });
    const score = computeProductRelevanceScore(p, "himalayan");
    expect(score).toBeGreaterThan(0);
  });

  it("filters by price and sorts by price asc", () => {
    const items = [
      product({ id: 1, name: "A", priceCents: 3000 }),
      product({ id: 2, name: "B", priceCents: 1000 }),
      product({ id: 3, name: "C", priceCents: 2000 }),
    ];

    const sorted = filterAndSortProducts(items, {
      minPriceCents: 1500,
      sort: "price_asc",
    });

    expect(sorted.map((x) => x.id)).toEqual([3, 1]);
  });

  it("prioritizes same-category candidates for related products", () => {
    const base = product({ id: 10, categoryId: 2, priceCents: 2500 });
    const related = getRelatedProducts(base, [
      product({ id: 11, categoryId: 2, priceCents: 2400 }),
      product({ id: 12, categoryId: 3, priceCents: 2500, isFeatured: true }),
      product({ id: 13, categoryId: 2, priceCents: 3500 }),
    ]);

    expect(related[0].categoryId).toBe(2);
  });
});

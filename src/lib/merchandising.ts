import type { Product } from "@/db/schema";

export function computeBundleSavingsCents(priceCents: number, discountPercent: number) {
  const normalized = Math.max(0, Math.min(100, discountPercent));
  return Math.floor((priceCents * normalized) / 100);
}

export function rankCartUpsells(input: {
  allProducts: Product[];
  cartProductIds: number[];
  cartCategoryIds: number[];
  limit?: number;
}) {
  const { allProducts, cartProductIds, cartCategoryIds, limit = 4 } = input;
  const cartIdSet = new Set(cartProductIds);
  const cartCategorySet = new Set(cartCategoryIds.filter((id): id is number => typeof id === "number"));

  const ranked = allProducts
    .filter((p) => p.isActive && !cartIdSet.has(p.id))
    .map((product) => {
      let score = 0;
      if (product.isFeatured) score += 20;
      if (product.categoryId && cartCategorySet.has(product.categoryId)) score += 35;
      if ((product.inventoryQty || 0) > 0) score += 10;
      return { product, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.product.createdAt.getTime() - a.product.createdAt.getTime();
    });

  return ranked.slice(0, limit).map((entry) => entry.product);
}

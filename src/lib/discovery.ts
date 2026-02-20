import type { Product } from "@/db/schema";

export type ProductSortOption =
  | "recommended"
  | "newest"
  | "price_asc"
  | "price_desc"
  | "name_asc";

type DiscoveryOptions = {
  query?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  sort?: ProductSortOption;
};

function tokenize(query: string) {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function computeProductRelevanceScore(product: Product, query: string) {
  const tokens = tokenize(query);
  if (tokens.length === 0) return 0;

  const name = product.name.toLowerCase();
  const description = product.description.toLowerCase();
  const slug = product.slug.toLowerCase();
  const features = (product.features || "").toLowerCase();

  let score = 0;

  for (const token of tokens) {
    if (name === token) score += 120;
    if (name.startsWith(token)) score += 60;
    if (name.includes(token)) score += 40;
    if (slug.includes(token)) score += 25;
    if (description.includes(token)) score += 15;
    if (features.includes(token)) score += 10;
  }

  if (product.isFeatured) score += 5;
  return score;
}

function isWithinPrice(product: Product, minPriceCents?: number, maxPriceCents?: number) {
  if (typeof minPriceCents === "number" && product.priceCents < minPriceCents) return false;
  if (typeof maxPriceCents === "number" && product.priceCents > maxPriceCents) return false;
  return true;
}

export function filterAndSortProducts(products: Product[], options: DiscoveryOptions) {
  const query = options.query?.trim() || "";
  const withScore = products
    .filter((p) => isWithinPrice(p, options.minPriceCents, options.maxPriceCents))
    .map((product) => ({
      product,
      relevance: query ? computeProductRelevanceScore(product, query) : 0,
    }))
    .filter((entry) => (query ? entry.relevance > 0 : true));

  const sort = options.sort || "recommended";

  withScore.sort((a, b) => {
    switch (sort) {
      case "newest":
        return b.product.createdAt.getTime() - a.product.createdAt.getTime();
      case "price_asc":
        return a.product.priceCents - b.product.priceCents;
      case "price_desc":
        return b.product.priceCents - a.product.priceCents;
      case "name_asc":
        return a.product.name.localeCompare(b.product.name);
      case "recommended":
      default: {
        if (query) {
          if (b.relevance !== a.relevance) return b.relevance - a.relevance;
        }
        if ((b.product.isFeatured ? 1 : 0) !== (a.product.isFeatured ? 1 : 0)) {
          return (b.product.isFeatured ? 1 : 0) - (a.product.isFeatured ? 1 : 0);
        }
        return b.product.createdAt.getTime() - a.product.createdAt.getTime();
      }
    }
  });

  return withScore.map((entry) => entry.product);
}

export function getRelatedProducts(product: Product, candidates: Product[], limit = 4) {
  const ranked = candidates
    .filter((candidate) => candidate.id !== product.id && candidate.isActive)
    .map((candidate) => {
      let score = 0;
      if (candidate.categoryId === product.categoryId) score += 50;
      if (candidate.isFeatured) score += 15;

      const priceDistance = Math.abs(candidate.priceCents - product.priceCents);
      score += Math.max(0, 20 - Math.floor(priceDistance / 500));

      return { candidate, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.candidate.createdAt.getTime() - a.candidate.createdAt.getTime();
    });

  return ranked.slice(0, limit).map((entry) => entry.candidate);
}

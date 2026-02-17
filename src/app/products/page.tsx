import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { products, categories, type Product, type Category } from "@/db/schema";
import { eq, and, ilike, or } from "drizzle-orm";
import { ProductGrid } from "@/components/products/ProductGrid";
import { filterAndSortProducts, ProductSortOption } from "@/lib/discovery";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shop All Products",
  description:
    "Browse our collection of authentic Nepali handcrafted products - traditional wear, handmade jewelry, Himalayan teas, and wellness items.",
};

export const revalidate = 60;

type Props = {
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: ProductSortOption;
    min?: string;
    max?: string;
  }>;
};

const SORT_OPTIONS: { label: string; value: ProductSortOption }[] = [
  { label: "Recommended", value: "recommended" },
  { label: "Newest", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Name: A-Z", value: "name_asc" },
];

function toCents(raw: string | undefined) {
  if (!raw) return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.floor(num * 100);
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  let allProducts: Product[] = [];
  let allCategories: Category[] = [];

  try {
    allCategories = await db.select().from(categories).orderBy(categories.position);

    const conditions = [eq(products.isActive, true)];

    if (params.category) {
      const cat = allCategories.find((c) => c.slug === params.category);
      if (cat) {
        conditions.push(eq(products.categoryId, cat.id));
      }
    }

    if (params.q) {
      conditions.push(
        or(
          ilike(products.name, `%${params.q}%`),
          ilike(products.description, `%${params.q}%`)
        )!
      );
    }

    allProducts = await db
      .select()
      .from(products)
      .where(and(...conditions));
  } catch {
    allProducts = [];
    allCategories = [];
  }

  const activeCategory = params.category;
  const minPriceCents = toCents(params.min);
  const maxPriceCents = toCents(params.max);
  const activeSort = SORT_OPTIONS.find((s) => s.value === params.sort)
    ? (params.sort as ProductSortOption)
    : "recommended";

  const visibleProducts = filterAndSortProducts(allProducts, {
    query: params.q,
    minPriceCents,
    maxPriceCents,
    sort: activeSort,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-semibold text-foreground">
          {activeCategory
            ? allCategories.find((c) => c.slug === activeCategory)?.name || "Products"
            : "All Products"}
        </h1>
        <p className="mt-2 text-muted">
          {visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}
        </p>
      </div>

      <form className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-3 rounded-lg border border-stone-200 bg-white p-4">
        <input
          type="text"
          name="q"
          defaultValue={params.q || ""}
          placeholder="Search products"
          className="rounded-md border border-stone-300 px-3 py-2 text-sm"
        />
        <select
          name="sort"
          defaultValue={activeSort}
          className="rounded-md border border-stone-300 px-3 py-2 text-sm"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <input
          type="number"
          step="0.01"
          min="0"
          name="min"
          defaultValue={params.min || ""}
          placeholder="Min price"
          className="rounded-md border border-stone-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          name="max"
          defaultValue={params.max || ""}
          placeholder="Max price"
          className="rounded-md border border-stone-300 px-3 py-2 text-sm"
        />

        {activeCategory && <input type="hidden" name="category" value={activeCategory} />}

        <div className="md:col-span-4 flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
          >
            Apply Filters
          </button>
          <Link
            href={activeCategory ? `/products?category=${activeCategory}` : "/products"}
            className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Reset
          </Link>
          {(minPriceCents || maxPriceCents) && (
            <p className="text-xs text-muted">
              Price range:{" "}
              {minPriceCents ? formatPrice(minPriceCents) : "$0.00"} -{" "}
              {maxPriceCents ? formatPrice(maxPriceCents) : "Any"}
            </p>
          )}
        </div>
      </form>

      {/* Category Filters */}
      {allCategories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          <Link
            href="/products"
            className={`px-4 py-2 text-sm rounded-full border transition-colors ${
              !activeCategory
                ? "bg-foreground text-white border-foreground"
                : "bg-white text-muted border-stone-300 hover:border-stone-400"
            }`}
          >
            All
          </Link>
          {allCategories.map((cat) => (
            (() => {
              const qs = new URLSearchParams();
              qs.set("category", cat.slug);
              if (params.q) qs.set("q", params.q);
              if (params.sort) qs.set("sort", params.sort);
              if (params.min) qs.set("min", params.min);
              if (params.max) qs.set("max", params.max);
              const href = `/products?${qs.toString()}`;

              return (
            <Link
              key={cat.id}
              href={href}
              className={`px-4 py-2 text-sm rounded-full border transition-colors ${
                activeCategory === cat.slug
                  ? "bg-foreground text-white border-foreground"
                  : "bg-white text-muted border-stone-300 hover:border-stone-400"
              }`}
            >
              {cat.name}
            </Link>
              );
            })()
          ))}
        </div>
      )}

      {/* Product Grid */}
      <ProductGrid products={visibleProducts} />
    </div>
  );
}

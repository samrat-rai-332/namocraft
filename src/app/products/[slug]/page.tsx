import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { productBundles, productReviews, products, wishlistItems, type Product } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { formatPrice } from "@/lib/utils";
import { getRelatedProducts } from "@/lib/discovery";
import { computeBundleSavingsCents } from "@/lib/merchandising";
import { AddToCartButton } from "@/components/products/AddToCartButton";
import { ProductGrid } from "@/components/products/ProductGrid";
import { WishlistButton } from "@/components/products/WishlistButton";
import { ProductViewTracker } from "@/components/products/ProductViewTracker";
import { BackInStockForm } from "@/components/products/BackInStockForm";
import { ProductReviews, type ProductReviewView } from "@/components/products/ProductReviews";
import { Badge } from "@/components/ui/Badge";
import { ArrowLeft, Check, Truck } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/constants";
import { auth } from "@/lib/auth";

export const revalidate = 60;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);

    if (!product) return { title: "Product Not Found" };

    return {
      title: product.metaTitle || product.name,
      description: product.metaDescription || product.description.slice(0, 160),
      openGraph: {
        title: product.name,
        description: product.description.slice(0, 160),
        images: [{ url: product.imageUrl }],
      },
    };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  const userEmail = session?.user?.email?.toLowerCase() || "";
  let product: Product | undefined;
  let relatedProducts: Product[] = [];
  let bundleProducts: Array<Product & { bundleDiscountPercent: number }> = [];
  let approvedReviews: ProductReviewView[] = [];
  let isWishlisted = false;

  try {
    const [found] = await db
      .select()
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);
    product = found;

    if (product) {
      const bundleRows = await db
        .select()
        .from(productBundles)
        .where(eq(productBundles.primaryProductId, product.id));

      if (bundleRows.length > 0) {
        const bundledIds = bundleRows.map((row) => row.bundledProductId);
        const mappedProducts = await db
          .select()
          .from(products)
          .where(inArray(products.id, bundledIds));

        bundleProducts = mappedProducts
          .map((p) => {
            const row = bundleRows.find((b) => b.bundledProductId === p.id);
            if (!row || !row.isActive) return null;
            return {
              ...p,
              bundleDiscountPercent: row.bundleDiscountPercent,
            };
          })
          .filter((p): p is Product & { bundleDiscountPercent: number } => Boolean(p));
      }

      const candidates = await db
        .select()
        .from(products)
        .where(eq(products.isActive, true))
        .limit(32);

      relatedProducts = getRelatedProducts(product, candidates, 4);

      const reviewRows = await db
        .select()
        .from(productReviews)
        .where(and(eq(productReviews.productId, product.id), eq(productReviews.status, "approved")))
        .orderBy(desc(productReviews.createdAt))
        .limit(20);

      approvedReviews = reviewRows.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        body: review.body,
        customerEmail: review.customerEmail,
        verifiedPurchase: review.verifiedPurchase,
        createdAt: review.createdAt.toISOString(),
      }));

      if (userEmail) {
        const [savedItem] = await db
          .select()
          .from(wishlistItems)
          .where(and(eq(wishlistItems.customerEmail, userEmail), eq(wishlistItems.productId, product.id)))
          .limit(1);
        isWishlisted = Boolean(savedItem);
      }
    }
  } catch {
    notFound();
  }

  if (!product) notFound();

  const features: string[] = product.features ? JSON.parse(product.features) : [];
  const hasComparePrice =
    product.comparePriceCents && product.comparePriceCents > product.priceCents;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <ProductViewTracker
        id={product.id}
        name={product.name}
        priceCents={product.priceCents}
      />
      {/* Breadcrumb */}
      <Link
        href="/products"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Shop
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
        {/* Product Image */}
        <div className="aspect-square relative bg-stone-100 rounded-lg overflow-hidden">
          <Image
            src={product.imageUrl}
            alt={product.imageAlt || product.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
          />
          {hasComparePrice && (
            <div className="absolute top-4 left-4">
              <Badge variant="sale">Sale</Badge>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          <h1 className="text-2xl md:text-3xl font-semibold text-foreground">
            {product.name}
          </h1>

          {/* Price */}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-foreground">
              {formatPrice(product.priceCents)}
            </span>
            {hasComparePrice && (
              <span className="text-lg text-stone-400 line-through">
                {formatPrice(product.comparePriceCents!)}
              </span>
            )}
          </div>

          {/* Description */}
          <div className="mt-6 text-muted leading-relaxed whitespace-pre-line">
            {product.description}
          </div>

          {/* Features */}
          {features.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-foreground mb-3">
                Why You&apos;ll Love It
              </h3>
              <ul className="space-y-2">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-muted">
                    <Check className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Shipping note */}
          <div className="mt-6 flex items-center gap-2 text-sm text-muted">
            <Truck className="w-4 h-4" />
            Free shipping on orders over {formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}
          </div>

          {/* Add to Cart */}
          <div className="mt-8 pt-6 border-t border-stone-200">
            {Number(product.inventoryQty || 0) > 0 ? (
              <AddToCartButton product={product} />
            ) : (
              <BackInStockForm productId={product.id} defaultEmail={userEmail} />
            )}

            <div className="mt-3">
              <WishlistButton productId={product.id} productName={product.name} productPriceCents={product.priceCents} initiallySaved={isWishlisted} />
            </div>
          </div>
        </div>
      </div>

      {bundleProducts.length > 0 && (
        <section className="mt-14 rounded-xl border border-stone-200 bg-stone-50 p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Bundle & Save</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bundleProducts.map((bundleProduct) => {
              const savings = computeBundleSavingsCents(
                bundleProduct.priceCents,
                bundleProduct.bundleDiscountPercent
              );
              return (
                <Link
                  key={bundleProduct.id}
                  href={`/products/${bundleProduct.slug}`}
                  className="rounded-lg border border-stone-200 bg-white p-4 hover:shadow-sm transition-shadow"
                >
                  <p className="text-sm font-medium text-foreground">{bundleProduct.name}</p>
                  <p className="mt-1 text-sm text-stone-600">
                    Save {bundleProduct.bundleDiscountPercent}% ({formatPrice(savings)}) when bought together
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <section className="mt-20">
          <h2 className="text-xl font-semibold text-foreground mb-8">
            Recommended For You
          </h2>
          <ProductGrid products={relatedProducts} />
        </section>
      )}

      <ProductReviews
        productId={product.id}
        reviews={approvedReviews}
        canSubmit={Boolean(session?.user?.email)}
      />
    </div>
  );
}

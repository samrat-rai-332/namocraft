import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import type { Product } from "@/db/schema";

export function ProductCard({ product }: { product: Product }) {
  const hasComparePrice =
    product.comparePriceCents && product.comparePriceCents > product.priceCents;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block bg-white rounded-lg border border-stone-200 overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-square relative bg-stone-100 overflow-hidden">
        <Image
          src={product.imageUrl}
          alt={product.imageAlt || product.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        {hasComparePrice && (
          <div className="absolute top-3 left-3">
            <Badge variant="sale">Sale</Badge>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-sm font-medium text-foreground group-hover:text-accent transition-colors line-clamp-2">
          {product.name}
        </h3>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-base font-semibold text-foreground">
            {formatPrice(product.priceCents)}
          </span>
          {hasComparePrice && (
            <span className="text-sm text-stone-400 line-through">
              {formatPrice(product.comparePriceCents!)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

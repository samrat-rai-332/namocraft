import Link from "next/link";
import Image from "next/image";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products, wishlistItems } from "@/db/schema";
import { requireUser } from "@/lib/auth-access";
import { formatPrice } from "@/lib/utils";

export const metadata = {
  title: "My Wishlist",
};

export default async function AccountWishlistPage() {
  const session = await requireUser();
  const email = session.user.email?.toLowerCase();
  if (!email) {
    return null;
  }

  const rows = await db
    .select({
      wishlistId: wishlistItems.id,
      productId: products.id,
      productName: products.name,
      productSlug: products.slug,
      productImageUrl: products.imageUrl,
      productImageAlt: products.imageAlt,
      productPriceCents: products.priceCents,
      createdAt: wishlistItems.createdAt,
    })
    .from(wishlistItems)
    .innerJoin(products, eq(wishlistItems.productId, products.id))
    .where(and(eq(wishlistItems.customerEmail, email), eq(products.isActive, true)));

  async function removeWishlistItemAction(formData: FormData) {
    "use server";

    const authSession = await requireUser();
    const authEmail = authSession.user.email?.toLowerCase();
    const wishlistId = Number(formData.get("wishlistId"));

    if (!authEmail || !Number.isInteger(wishlistId) || wishlistId <= 0) {
      return;
    }

    await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.id, wishlistId), eq(wishlistItems.customerEmail, authEmail)));

    revalidatePath("/account/wishlist");
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-foreground">My Wishlist</h1>
          <p className="mt-1 text-sm text-muted">Save favorites and come back later.</p>
        </div>
        <Link href="/account" className="text-sm text-accent hover:text-accent-hover">
          Back to My Account
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-muted">
          Your wishlist is empty.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((item) => (
            <div key={item.wishlistId} className="rounded-lg border border-stone-200 bg-white p-3">
              <Link href={`/products/${item.productSlug}`}>
                <div className="relative aspect-square overflow-hidden rounded-md bg-stone-100">
                  <Image
                    src={item.productImageUrl}
                    alt={item.productImageAlt || item.productName}
                    fill
                    className="object-cover"
                  />
                </div>
                <p className="mt-3 text-sm font-medium text-foreground">{item.productName}</p>
                <p className="mt-1 text-sm text-stone-600">{formatPrice(item.productPriceCents)}</p>
              </Link>
              <form action={removeWishlistItemAction} className="mt-3">
                <input type="hidden" name="wishlistId" value={item.wishlistId} />
                <button
                  type="submit"
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Remove
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

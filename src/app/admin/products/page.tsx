import Link from "next/link";
import { revalidatePath } from "next/cache";
import { and, desc, eq, isNull, count, lt } from "drizzle-orm";
import { db } from "@/db";
import { backInStockAlerts, products } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";
import { sendBackInStockAlertEmail } from "@/lib/notifications";
import { Plus } from "lucide-react";

export const metadata = { title: "Admin Products" };

export default async function AdminProductsPage() {
  await requireAdmin();

  const productRows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      priceCents: products.priceCents,
      costCents: products.costCents,
      inventoryQty: products.inventoryQty,
      imageUrl: products.imageUrl,
      updatedAt: products.updatedAt,
      isActive: products.isActive,
      isFeatured: products.isFeatured,
    })
    .from(products)
    .orderBy(desc(products.updatedAt))
    .limit(300);

  const [totalCount] = await db.select({ v: count() }).from(products);
  const [activeCount] = await db.select({ v: count() }).from(products).where(eq(products.isActive, true));
  const [lowStockCount] = await db.select({ v: count() }).from(products).where(and(eq(products.isActive, true), lt(products.inventoryQty, 10)));

  async function updateInventoryAction(formData: FormData) {
    "use server";
    await requireAdmin();

    const productId = Number(formData.get("productId"));
    const qty = Number(formData.get("inventoryQty"));
    if (!Number.isInteger(productId) || !Number.isInteger(qty)) return;

    const safeQty = Math.max(0, Math.min(100000, qty));
    const [existingProduct] = await db
      .select({ id: products.id, name: products.name, slug: products.slug, inventoryQty: products.inventoryQty })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!existingProduct) return;

    await db.update(products).set({ inventoryQty: safeQty, updatedAt: new Date() }).where(eq(products.id, productId));

    if ((existingProduct.inventoryQty || 0) <= 0 && safeQty > 0) {
      const pendingAlerts = await db.select().from(backInStockAlerts).where(and(eq(backInStockAlerts.productId, productId), isNull(backInStockAlerts.notifiedAt)));
      for (const alert of pendingAlerts) {
        await sendBackInStockAlertEmail({ email: alert.email, productName: existingProduct.name, productSlug: existingProduct.slug });
      }
      await db.update(backInStockAlerts).set({ notifiedAt: new Date() }).where(and(eq(backInStockAlerts.productId, productId), isNull(backInStockAlerts.notifiedAt)));
    }

    revalidatePath("/admin/products");
  }

  async function toggleActiveAction(formData: FormData) {
    "use server";
    await requireAdmin();
    const productId = Number(formData.get("productId"));
    const isActive = formData.get("isActive") === "true";
    if (!Number.isInteger(productId)) return;
    await db.update(products).set({ isActive, updatedAt: new Date() }).where(eq(products.id, productId));
    revalidatePath("/admin/products");
    revalidatePath("/products");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Products</h1>
          <p className="text-sm text-stone-500 mt-1">Manage your product catalog</p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 flex items-center justify-between">
          <p className="text-sm text-stone-600">Total Products</p>
          <p className="text-xl font-bold text-stone-900">{totalCount?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 flex items-center justify-between">
          <p className="text-sm text-stone-600">Active</p>
          <p className="text-xl font-bold text-green-600">{activeCount?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 flex items-center justify-between">
          <p className="text-sm text-stone-600">Low Stock (&lt;10)</p>
          <p className={`text-xl font-bold ${lowStockCount?.v ? "text-red-600" : "text-green-600"}`}>{lowStockCount?.v || 0}</p>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Updated</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {productRows.map((product) => (
                <tr key={product.id} className="border-b border-stone-50 last:border-b-0 hover:bg-stone-50/50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <img src={product.imageUrl} alt="" className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">{product.name}</p>
                        <p className="text-xs text-stone-400">/{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm text-stone-900">{formatPrice(product.priceCents)}</td>
                  <td className="px-5 py-3">
                    <form action={toggleActiveAction} className="inline">
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="isActive" value={product.isActive ? "false" : "true"} />
                      <button type="submit" className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${product.isActive ? "bg-green-50 text-green-700 hover:bg-green-100" : "bg-stone-100 text-stone-500 hover:bg-stone-200"}`}>
                        {product.isActive ? "Active" : "Inactive"}
                      </button>
                    </form>
                  </td>
                  <td className="px-5 py-3">
                    <form action={updateInventoryAction} className="flex items-center gap-2">
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="number" name="inventoryQty" defaultValue={product.inventoryQty ?? 0} min={0} className={`w-20 rounded-md border px-2 py-1.5 text-sm ${(product.inventoryQty ?? 0) < 10 ? "border-red-300 bg-red-50" : "border-stone-300"}`} />
                      <button type="submit" className="rounded-md border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50">Save</button>
                    </form>
                  </td>
                  <td className="px-5 py-3 text-sm text-stone-500">{product.updatedAt.toLocaleDateString()}</td>
                  <td className="px-5 py-3">
                    <Link href={`/admin/products/${product.id}/edit`} className="text-sm font-medium text-amber-700 hover:text-amber-800">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}

              {productRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-stone-400">
                    No products found.{" "}
                    <Link href="/admin/products/new" className="text-amber-700 hover:underline">Add your first product</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

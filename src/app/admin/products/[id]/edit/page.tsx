import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { slugify } from "@/lib/utils";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: PageProps) {
  await requireAdmin();
  const { id } = await params;
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product) notFound();

  const categoryRows = await db.select().from(categories);

  let features: string[] = [];
  try { features = product.features ? JSON.parse(product.features) : []; } catch { features = []; }

  async function updateProductAction(formData: FormData) {
    "use server";
    await requireAdmin();

    const name = String(formData.get("name") || "").trim().slice(0, 255);
    const description = String(formData.get("description") || "").trim();
    const featuresRaw = String(formData.get("features") || "").trim();
    const priceDollars = parseFloat(String(formData.get("price") || "0"));
    const costDollars = parseFloat(String(formData.get("cost") || "0"));
    const comparePriceDollars = parseFloat(String(formData.get("comparePrice") || "0"));
    const categoryId = Number(formData.get("categoryId") || 0) || null;
    const inventoryQty = Number(formData.get("inventoryQty") || 0);
    const isFeatured = formData.get("isFeatured") === "on";
    const isActive = formData.get("isActive") === "on";
    const metaTitle = String(formData.get("metaTitle") || "").trim().slice(0, 255) || null;
    const metaDescription = String(formData.get("metaDescription") || "").trim() || null;
    const imageFile = formData.get("image") as File | null;

    if (!name || !description || priceDollars <= 0) return;

    let imageUrl = product.imageUrl;
    if (imageFile && imageFile.size > 0) {
      const result = await uploadToCloudinary({
        file: imageFile,
        folder: `${process.env.CLOUDINARY_DEFAULT_FOLDER || "products"}/products`,
      });
      if (result.success && result.secureUrl) imageUrl = result.secureUrl;
    }

    const slug = slugify(name);
    const featuresJson = featuresRaw
      ? JSON.stringify(featuresRaw.split("\n").map((f) => f.trim()).filter(Boolean))
      : null;

    await db.update(products).set({
      name,
      slug,
      description,
      features: featuresJson,
      priceCents: Math.round(priceDollars * 100),
      costCents: costDollars > 0 ? Math.round(costDollars * 100) : null,
      comparePriceCents: comparePriceDollars > 0 ? Math.round(comparePriceDollars * 100) : null,
      categoryId,
      imageUrl,
      inventoryQty: Math.max(0, inventoryQty),
      isFeatured,
      isActive,
      metaTitle,
      metaDescription,
      updatedAt: new Date(),
    }).where(eq(products.id, productId));

    revalidatePath("/admin/products");
    revalidatePath(`/products/${product.slug}`);
    revalidatePath("/products");
    redirect("/admin/products");
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Edit Product</h1>
        <p className="text-sm text-stone-500 mt-1">{product.name}</p>
      </div>

      <form action={updateProductAction} className="space-y-6">
        <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide">Basic Info</h2>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Product Name *</label>
            <input name="name" required defaultValue={product.name} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Description *</label>
            <textarea name="description" required rows={4} defaultValue={product.description} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Features (one per line)</label>
            <textarea name="features" rows={3} defaultValue={features.join("\n")} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Category</label>
            <select name="categoryId" defaultValue={product.categoryId ?? ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none">
              <option value="">No category</option>
              {categoryRows.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide">Pricing</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Price ($) *</label>
              <input name="price" type="number" step="0.01" min="0.01" required defaultValue={(product.priceCents / 100).toFixed(2)} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Cost ($)</label>
              <input name="cost" type="number" step="0.01" min="0" defaultValue={product.costCents ? (product.costCents / 100).toFixed(2) : ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Compare Price ($)</label>
              <input name="comparePrice" type="number" step="0.01" min="0" defaultValue={product.comparePriceCents ? (product.comparePriceCents / 100).toFixed(2) : ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide">Image & Inventory</h2>
          {product.imageUrl && (
            <div className="mb-3">
              <img src={product.imageUrl} alt={product.name} className="w-32 h-32 rounded-lg object-cover border border-stone-200" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Replace Image</label>
            <input name="image" type="file" accept="image/*" className="w-full text-sm text-stone-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-amber-50 file:text-amber-800 hover:file:bg-amber-100" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Inventory Qty</label>
              <input name="inventoryQty" type="number" min="0" defaultValue={product.inventoryQty ?? 0} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isFeatured" defaultChecked={product.isFeatured ?? false} className="rounded border-stone-300 text-amber-600 focus:ring-amber-500" />
              <span className="text-sm text-stone-700">Featured product</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isActive" defaultChecked={product.isActive ?? true} className="rounded border-stone-300 text-amber-600 focus:ring-amber-500" />
              <span className="text-sm text-stone-700">Active</span>
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-5">
          <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide">SEO</h2>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Meta Title</label>
            <input name="metaTitle" defaultValue={product.metaTitle ?? ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Meta Description</label>
            <textarea name="metaDescription" rows={2} defaultValue={product.metaDescription ?? ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" className="rounded-lg bg-amber-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 transition-colors">
            Save Changes
          </button>
          <a href="/admin/products" className="rounded-lg border border-stone-300 px-6 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors">
            Cancel
          </a>
        </div>
      </form>
    </div>
  );
}

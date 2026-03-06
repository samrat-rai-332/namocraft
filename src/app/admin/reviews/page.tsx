import { count, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { productReviews, products } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";

const REVIEW_STATUS_OPTIONS = ["pending", "approved", "rejected"];

export const metadata = { title: "Admin Reviews" };

export default async function AdminReviewsPage() {
  await requireAdmin();

  const reviews = await db
    .select({
      id: productReviews.id,
      productId: productReviews.productId,
      productName: products.name,
      customerEmail: productReviews.customerEmail,
      rating: productReviews.rating,
      title: productReviews.title,
      body: productReviews.body,
      status: productReviews.status,
      moderationNotes: productReviews.moderationNotes,
      verifiedPurchase: productReviews.verifiedPurchase,
      createdAt: productReviews.createdAt,
    })
    .from(productReviews)
    .innerJoin(products, eq(productReviews.productId, products.id))
    .orderBy(desc(productReviews.createdAt))
    .limit(200);

  const [totalReviews] = await db.select({ v: count() }).from(productReviews);
  const [pendingCount] = await db.select({ v: count() }).from(productReviews).where(eq(productReviews.status, "pending"));
  const [approvedCount] = await db.select({ v: count() }).from(productReviews).where(eq(productReviews.status, "approved"));

  async function updateReviewStatusAction(formData: FormData) {
    "use server";
    await requireAdmin();

    const reviewId = Number(formData.get("reviewId"));
    const status = String(formData.get("status") || "").toLowerCase();
    const moderationNotes = String(formData.get("moderationNotes") || "").trim().slice(0, 1000);
    if (!Number.isInteger(reviewId) || !REVIEW_STATUS_OPTIONS.includes(status)) return;

    await db.update(productReviews).set({ status, moderationNotes: moderationNotes || null, updatedAt: new Date() }).where(eq(productReviews.id, reviewId));
    revalidatePath("/admin/reviews");
    revalidatePath("/products");
  }

  const statusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-amber-50 text-amber-700";
      case "approved": return "bg-green-50 text-green-700";
      case "rejected": return "bg-red-50 text-red-700";
      default: return "bg-stone-100 text-stone-600";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Reviews</h1>
        <p className="text-sm text-stone-500 mt-1">Moderate customer product reviews.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Total Reviews</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{totalReviews?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Pending</p>
          <p className={`mt-1 text-2xl font-bold ${pendingCount?.v ? "text-amber-600" : "text-green-600"}`}>{pendingCount?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Approved</p>
          <p className="mt-1 text-2xl font-bold text-green-600">{approvedCount?.v || 0}</p>
        </div>
      </div>

      <div className="space-y-4">
        {reviews.map((review) => (
          <form key={review.id} action={updateReviewStatusAction} className="rounded-xl border border-stone-200 bg-white p-5">
            <input type="hidden" name="reviewId" value={review.id} />
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <p className="text-sm font-semibold text-stone-900">{review.productName}</p>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={`text-sm ${i < review.rating ? "text-amber-500" : "text-stone-300"}`}>&#9733;</span>
                    ))}
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColor(review.status)}`}>{review.status}</span>
                  {review.verifiedPurchase && <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">Verified</span>}
                </div>
                <p className="text-xs text-stone-500">{review.customerEmail} &middot; {review.createdAt.toLocaleString()}</p>
                {review.title && <p className="mt-2 text-sm font-medium text-stone-800">{review.title}</p>}
                <p className="mt-1 text-sm text-stone-600 whitespace-pre-wrap">{review.body}</p>
              </div>

              <div className="w-full lg:w-72 space-y-3 shrink-0">
                <select name="status" defaultValue={review.status} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none">
                  {REVIEW_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <textarea name="moderationNotes" defaultValue={review.moderationNotes || ""} rows={2} placeholder="Moderation notes..." className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
                <button type="submit" className="w-full rounded-lg bg-stone-900 px-3 py-2.5 text-sm font-medium text-white hover:bg-stone-800 transition-colors">Save</button>
              </div>
            </div>
          </form>
        ))}
        {reviews.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-400">No reviews submitted yet.</div>
        )}
      </div>
    </div>
  );
}

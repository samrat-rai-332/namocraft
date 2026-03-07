import { count, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { returnRequests } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { sendReturnStatusEmail } from "@/lib/notifications";

const RETURN_STATUS_OPTIONS = ["requested", "approved", "rejected", "received", "refunded"];

export const metadata = { title: "Admin Returns" };

export default async function AdminReturnsPage() {
  await requireAdmin();

  const requests = await db.select().from(returnRequests).orderBy(desc(returnRequests.requestedAt)).limit(200);

  const [totalReturns] = await db.select({ v: count() }).from(returnRequests);
  const [pendingCount] = await db.select({ v: count() }).from(returnRequests).where(eq(returnRequests.status, "requested"));
  const [approvedCount] = await db.select({ v: count() }).from(returnRequests).where(eq(returnRequests.status, "approved"));
  const [refundedCount] = await db.select({ v: count() }).from(returnRequests).where(eq(returnRequests.status, "refunded"));

  async function updateReturnStatusAction(formData: FormData) {
    "use server";
    await requireAdmin();

    const requestId = Number(formData.get("requestId"));
    const status = String(formData.get("status") || "").toLowerCase();
    const adminNotes = String(formData.get("adminNotes") || "").trim().slice(0, 1000);
    if (!Number.isInteger(requestId) || !RETURN_STATUS_OPTIONS.includes(status)) return;

    const [existing] = await db.select().from(returnRequests).where(eq(returnRequests.id, requestId)).limit(1);
    if (!existing) return;

    await db.update(returnRequests).set({
      status,
      adminNotes: adminNotes || null,
      resolvedAt: ["approved", "rejected", "refunded"].includes(status) ? new Date() : null,
    }).where(eq(returnRequests.id, requestId));

    if (existing.status !== status) {
      await sendReturnStatusEmail({
        email: existing.customerEmail,
        requestId: existing.id,
        orderId: existing.orderId,
        status: status as "approved" | "rejected" | "received" | "refunded" | "requested",
        adminNotes: adminNotes || null,
      });
    }

    revalidatePath("/admin/returns");
  }

  const statusColor = (status: string) => {
    switch (status) {
      case "requested": return "bg-amber-50 text-amber-700";
      case "approved": return "bg-blue-50 text-blue-700";
      case "rejected": return "bg-red-50 text-red-700";
      case "received": return "bg-purple-50 text-purple-700";
      case "refunded": return "bg-green-50 text-green-700";
      default: return "bg-stone-100 text-stone-600";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Returns</h1>
        <p className="text-sm text-stone-500 mt-1">Review and process customer return requests.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Total</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{totalReturns?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Pending</p>
          <p className={`mt-1 text-2xl font-bold ${pendingCount?.v ? "text-amber-600" : "text-green-600"}`}>{pendingCount?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Approved</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{approvedCount?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Refunded</p>
          <p className="mt-1 text-2xl font-bold text-green-600">{refundedCount?.v || 0}</p>
        </div>
      </div>

      <div className="space-y-4">
        {requests.map((request) => (
          <form key={request.id} action={updateReturnStatusAction} className="rounded-xl border border-stone-200 bg-white p-5">
            <input type="hidden" name="requestId" value={request.id} />
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <p className="text-sm font-semibold text-stone-900">Return #{request.id}</p>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColor(request.status)}`}>{request.status}</span>
                </div>
                <p className="text-xs text-stone-500">Order #{request.orderId} &middot; {request.customerEmail} &middot; {request.requestedAt.toLocaleString()}</p>
                <div className="mt-3 rounded-lg bg-stone-50 p-3">
                  <p className="text-xs font-medium text-stone-400 uppercase tracking-wide mb-1">Reason</p>
                  <p className="text-sm text-stone-700 whitespace-pre-wrap">{request.reason}</p>
                </div>
              </div>

              <div className="w-full lg:w-72 space-y-3 shrink-0">
                <select name="status" defaultValue={request.status} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none">
                  {RETURN_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <textarea name="adminNotes" defaultValue={request.adminNotes || ""} rows={2} placeholder="Internal notes..." className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
                <button type="submit" className="w-full rounded-lg bg-stone-900 px-3 py-2.5 text-sm font-medium text-white hover:bg-stone-800 transition-colors">Save</button>
              </div>
            </div>
          </form>
        ))}
        {requests.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-400">No return requests yet.</div>
        )}
      </div>
    </div>
  );
}

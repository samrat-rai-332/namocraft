import { asc, count, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { shippingRules } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-access";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Admin Shipping Rules" };

export default async function AdminShippingRulesPage() {
  await requireAdmin();

  const rules = await db.select().from(shippingRules).orderBy(asc(shippingRules.priority), desc(shippingRules.createdAt));
  const [totalRules] = await db.select({ v: count() }).from(shippingRules);
  const [activeRules] = await db.select({ v: count() }).from(shippingRules).where(eq(shippingRules.isActive, true));

  async function createShippingRuleAction(formData: FormData) {
    "use server";
    await requireAdmin();

    const name = String(formData.get("name") || "").trim().slice(0, 100);
    const minSubtotalCents = Number(formData.get("minSubtotalCents"));
    const maxSubtotalRaw = String(formData.get("maxSubtotalCents") || "").trim();
    const maxSubtotalCents = maxSubtotalRaw ? Number(maxSubtotalRaw) : null;
    const minItemCount = Number(formData.get("minItemCount"));
    const shippingCents = Number(formData.get("shippingCents"));
    const priority = Number(formData.get("priority"));

    if (!name || !Number.isFinite(minSubtotalCents) || !Number.isFinite(minItemCount) || !Number.isFinite(shippingCents) || !Number.isFinite(priority)) return;

    await db.insert(shippingRules).values({
      name,
      minSubtotalCents: Math.max(0, Math.floor(minSubtotalCents)),
      maxSubtotalCents: maxSubtotalCents !== null && Number.isFinite(maxSubtotalCents) ? Math.max(0, Math.floor(maxSubtotalCents)) : null,
      minItemCount: Math.max(0, Math.floor(minItemCount)),
      shippingCents: Math.max(0, Math.floor(shippingCents)),
      priority: Math.max(0, Math.floor(priority)),
      isActive: true,
    });

    revalidatePath("/admin/shipping");
  }

  async function updateRuleStateAction(formData: FormData) {
    "use server";
    await requireAdmin();

    const ruleId = Number(formData.get("ruleId"));
    const isActive = String(formData.get("isActive") || "") === "true";
    if (!Number.isInteger(ruleId) || ruleId <= 0) return;

    await db.update(shippingRules).set({ isActive }).where(eq(shippingRules.id, ruleId));
    revalidatePath("/admin/shipping");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Shipping Rules</h1>
        <p className="text-sm text-stone-500 mt-1">Configure optimized shipping rates by subtotal and item count.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 flex items-center justify-between">
          <p className="text-sm text-stone-600">Total Rules</p>
          <p className="text-xl font-bold text-stone-900">{totalRules?.v || 0}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 flex items-center justify-between">
          <p className="text-sm text-stone-600">Active Rules</p>
          <p className="text-xl font-bold text-green-600">{activeRules?.v || 0}</p>
        </div>
      </div>

      <form action={createShippingRuleAction} className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wide mb-4">Add New Rule</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">Rule Name</label>
            <input name="name" placeholder="e.g. Free shipping over $50" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">Min Subtotal (cents)</label>
            <input name="minSubtotalCents" type="number" min={0} placeholder="0" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">Max Subtotal (optional)</label>
            <input name="maxSubtotalCents" type="number" min={0} placeholder="No max" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">Min Item Count</label>
            <input name="minItemCount" type="number" min={0} placeholder="0" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">Shipping Fee (cents)</label>
            <input name="shippingCents" type="number" min={0} placeholder="500" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">Priority (lower wins)</label>
            <input name="priority" type="number" min={0} placeholder="100" defaultValue={100} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none" required />
          </div>
        </div>
        <button type="submit" className="mt-4 rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 transition-colors">
          Create Rule
        </button>
      </form>

      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] text-left">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-5 py-3">Rule</th>
                <th className="px-5 py-3">Subtotal Range</th>
                <th className="px-5 py-3">Min Items</th>
                <th className="px-5 py-3">Shipping</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">State</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id} className="border-b border-stone-50 last:border-b-0 hover:bg-stone-50/50 transition-colors">
                  <td className="px-5 py-3 text-sm font-medium text-stone-900">{rule.name}</td>
                  <td className="px-5 py-3 text-sm text-stone-600">
                    {formatPrice(rule.minSubtotalCents)} – {rule.maxSubtotalCents !== null ? formatPrice(rule.maxSubtotalCents) : "No max"}
                  </td>
                  <td className="px-5 py-3 text-sm text-stone-600">{rule.minItemCount}</td>
                  <td className="px-5 py-3 text-sm font-medium text-stone-900">{formatPrice(rule.shippingCents)}</td>
                  <td className="px-5 py-3 text-sm text-stone-600">{rule.priority}</td>
                  <td className="px-5 py-3">
                    <form action={updateRuleStateAction} className="inline">
                      <input type="hidden" name="ruleId" value={rule.id} />
                      <input type="hidden" name="isActive" value={rule.isActive ? "false" : "true"} />
                      <button type="submit" className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${rule.isActive ? "bg-green-50 text-green-700 hover:bg-green-100" : "bg-stone-100 text-stone-500 hover:bg-stone-200"}`}>
                        {rule.isActive ? "Active" : "Inactive"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {rules.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-stone-400">No shipping rules configured yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

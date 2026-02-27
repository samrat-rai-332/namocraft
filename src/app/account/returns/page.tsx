import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { returnRequests } from "@/db/schema";
import { requireUser } from "@/lib/auth-access";

export const metadata = {
  title: "My Returns",
};

export default async function AccountReturnsPage() {
  const session = await requireUser();
  const email = session.user.email?.toLowerCase() || "";

  const requests = await db
    .select()
    .from(returnRequests)
    .where(eq(returnRequests.customerEmail, email))
    .orderBy(desc(returnRequests.requestedAt))
    .limit(30);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-foreground">My Returns</h1>
          <p className="mt-1 text-sm text-muted">Track your return requests and status updates.</p>
        </div>
        <Link href="/account" className="text-sm text-accent hover:text-accent-hover">
          Back to My Account
        </Link>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Request</th>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Reason</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.id} className="border-b border-stone-100 last:border-b-0">
                <td className="px-4 py-3 text-sm font-medium text-foreground">#{req.id}</td>
                <td className="px-4 py-3 text-sm text-stone-600">#{req.orderId}</td>
                <td className="px-4 py-3 text-sm capitalize text-stone-700">{req.status}</td>
                <td className="px-4 py-3 text-sm text-stone-500">{req.requestedAt.toLocaleDateString()}</td>
                <td className="px-4 py-3 text-sm text-stone-600 max-w-sm truncate">{req.reason}</td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted">
                  No return requests yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

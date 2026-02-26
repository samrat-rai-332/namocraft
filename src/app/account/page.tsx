import Link from "next/link";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { loyaltyAccounts, orders, referralCodes } from "@/db/schema";
import { requireUser } from "@/lib/auth-access";
import { toReferralCode } from "@/lib/loyalty";
import { formatPrice } from "@/lib/utils";
import { SITE_URL } from "@/lib/constants";
import { AvatarUpload } from "@/components/account/AvatarUpload";
import { EmailChangeForm } from "@/components/account/EmailChangeForm";

export const metadata = {
  title: "My Account",
};

export default async function AccountPage() {
  const session = await requireUser();
  const userEmail = session.user.email || "";

  const [user] = await db.select().from(users).where(eq(users.id, session.user.id)).limit(1);
  const [loyaltyAccount] = await db
    .select()
    .from(loyaltyAccounts)
    .where(eq(loyaltyAccounts.email, userEmail.toLowerCase()))
    .limit(1);
  const [referralCode] = await db
    .select()
    .from(referralCodes)
    .where(eq(referralCodes.ownerEmail, userEmail.toLowerCase()))
    .limit(1);

  const orderRows = userEmail
    ? await db
        .select()
        .from(orders)
        .where(eq(orders.customerEmail, userEmail.toLowerCase()))
        .orderBy(desc(orders.createdAt))
        .limit(20)
    : [];

  async function updateProfileAction(formData: FormData) {
    "use server";

    const authSession = await requireUser();
    const nextName = String(formData.get("name") || "")
      .trim()
      .slice(0, 120);

    await db
      .update(users)
      .set({ name: nextName || null })
      .where(eq(users.id, authSession.user.id));

    revalidatePath("/account");
  }

  async function createReferralCodeAction() {
    "use server";

    const authSession = await requireUser();
    const email = authSession.user.email?.toLowerCase();
    if (!email) return;

    const [existing] = await db
      .select()
      .from(referralCodes)
      .where(eq(referralCodes.ownerEmail, email))
      .limit(1);

    if (!existing) {
      await db.insert(referralCodes).values({
        ownerEmail: email,
        code: toReferralCode(email),
        isActive: true,
      });
    }

    revalidatePath("/account");
  }

  const referralShareLink = referralCode
    ? `${SITE_URL}/products?ref=${encodeURIComponent(referralCode.code)}`
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-semibold text-foreground">My Account</h1>
        <p className="mt-2 text-sm text-muted">Manage your profile and review recent orders.</p>
        <Link href="/account/returns" className="mt-3 inline-block text-sm text-accent hover:text-accent-hover">
          View Return Requests
        </Link>
        <Link href="/account/wishlist" className="mt-1 ml-4 inline-block text-sm text-accent hover:text-accent-hover">
          View Wishlist
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-stone-200 bg-white p-5 h-fit">
          <h2 className="text-lg font-semibold text-foreground mb-4">Profile</h2>

          <div className="mb-5">
            <AvatarUpload currentImage={user?.image || null} userName={user?.name || null} />
          </div>

          <form action={updateProfileAction} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                defaultValue={user?.name || ""}
                className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1">
                Email
              </label>
              <EmailChangeForm currentEmail={userEmail} />
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-800 transition-colors"
            >
              Save Profile
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-200">
            <h3 className="text-sm font-semibold text-foreground mb-2">Loyalty</h3>
            <p className="text-sm text-stone-700">
              Points balance: <span className="font-semibold">{loyaltyAccount?.pointsBalance || 0}</span>
            </p>
            <p className="text-xs text-muted mt-1 capitalize">
              Tier: {loyaltyAccount?.tier || "bronze"}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-stone-200">
            <h3 className="text-sm font-semibold text-foreground mb-2">Referral Program</h3>
            {referralCode ? (
              <>
                <p className="text-xs text-muted">Your referral code</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{referralCode.code}</p>
                {referralShareLink && (
                  <p className="mt-2 text-xs text-muted break-all">{referralShareLink}</p>
                )}
              </>
            ) : (
              <form action={createReferralCodeAction}>
                <button
                  type="submit"
                  className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Generate Referral Code
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-foreground mb-4">Recent Orders</h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Order</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 font-semibold">Total</th>
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {orderRows.map((order) => (
                  <tr key={order.id} className="border-b border-stone-100 last:border-b-0">
                    <td className="py-3 pr-3 text-sm font-medium text-foreground">#{order.id}</td>
                    <td className="py-3 pr-3 text-sm capitalize text-stone-600">{order.status}</td>
                    <td className="py-3 pr-3 text-sm text-foreground">{formatPrice(order.totalCents)}</td>
                    <td className="py-3 pr-3 text-sm text-stone-500">
                      {order.createdAt.toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-3 text-sm">
                      <Link
                        href={`/account/orders/${order.id}`}
                        className="text-accent hover:text-accent-hover font-medium"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}

                {orderRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-sm text-muted text-center">
                      No orders found for this account yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

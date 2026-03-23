import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { AdminCreateAdmin } from "./AdminCreateAdmin";

export const metadata = {
  title: "Clients & Users",
};

export default async function AdminClientsPage() {
  const session = await auth();
  if (!session?.user?.email || !isAdminEmail(session.user.email)) {
    redirect("/auth/signin");
  }

  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      role: users.role,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  const totalUsers = allUsers.length;
  const adminCount = allUsers.filter(
    (u) => u.role === "admin" || isAdminEmail(u.email)
  ).length;

  // Compute effective role for display
  const usersWithEffectiveRole = allUsers.map((u) => ({
    ...u,
    effectiveRole: u.role === "admin" || isAdminEmail(u.email) ? "admin" : "user",
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Clients & Users</h1>
          <p className="text-sm text-stone-500 mt-1">
            {totalUsers} registered users &middot; {adminCount} admin{adminCount !== 1 ? "s" : ""}
          </p>
        </div>
        <AdminCreateAdmin />
      </div>

      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500 border-b border-stone-200">
              <tr>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Verified</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {usersWithEffectiveRole.map((u) => (
                <tr key={u.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {u.image ? (
                        <img
                          src={u.image}
                          alt={u.name || "User"}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">
                          {u.name?.[0]?.toUpperCase() || u.email?.[0]?.toUpperCase() || "?"}
                        </div>
                      )}
                      <span className="text-sm font-medium text-stone-900 truncate max-w-[160px]">
                        {u.name || "—"}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm text-stone-600">{u.email}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                        u.effectiveRole === "admin"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {u.effectiveRole}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-stone-500">
                    {u.emailVerified ? (
                      <span className="text-green-600">Yes</span>
                    ) : (
                      <span className="text-stone-400">No</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm text-stone-500">
                    {u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
              {usersWithEffectiveRole.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-stone-400">
                    No users found.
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

import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { AdminCategoriesClient } from "./AdminCategoriesClient";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const session = await auth();
  if (!session?.user?.email || !isAdminEmail(session.user.email)) {
    redirect("/auth/signin");
  }

  const cats = await db
    .select()
    .from(categories)
    .orderBy(desc(categories.position), desc(categories.createdAt));

  // Count products per category
  const counts = await db
    .select({
      categoryId: products.categoryId,
      count: sql<number>`count(*)::int`,
    })
    .from(products)
    .where(sql`${products.categoryId} IS NOT NULL`)
    .groupBy(products.categoryId);

  const productCounts: Record<number, number> = {};
  for (const row of counts) {
    if (row.categoryId) productCounts[row.categoryId] = row.count;
  }

  return (
    <AdminCategoriesClient
      initialCategories={cats.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
      }))}
      productCounts={productCounts}
    />
  );
}

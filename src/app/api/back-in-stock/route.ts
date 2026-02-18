import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { backInStockAlerts } from "@/db/schema";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const productId = Number(body?.productId);
  const email = String(body?.email || "").trim().toLowerCase();

  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(backInStockAlerts)
    .where(
      and(
        eq(backInStockAlerts.productId, productId),
        eq(backInStockAlerts.email, email),
        isNull(backInStockAlerts.notifiedAt)
      )
    )
    .limit(1);

  if (!existing) {
    await db.insert(backInStockAlerts).values({
      productId,
      email,
    });
  }

  return NextResponse.json({ success: true });
}

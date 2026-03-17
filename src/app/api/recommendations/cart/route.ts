import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { rankCartUpsells } from "@/lib/merchandising";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cartProductIds = Array.isArray(body?.cartProductIds)
      ? body.cartProductIds.map(Number).filter((x: number) => Number.isInteger(x) && x > 0)
      : [];

    const cartCategoryIds = cartProductIds.length
      ? (
          await db
            .select({ categoryId: products.categoryId })
            .from(products)
            .where(and(eq(products.isActive, true), inArray(products.id, cartProductIds)))
        )
            .map((row) => row.categoryId)
            .filter((categoryId): categoryId is number => typeof categoryId === "number")
      : [];

    const allActiveProducts = await db
      .select()
      .from(products)
      .where(eq(products.isActive, true));

    const suggestions = rankCartUpsells({
      allProducts: allActiveProducts,
      cartProductIds,
      cartCategoryIds,
      limit: 4,
    });

    return NextResponse.json({ products: suggestions });
  } catch (err) {
    logger.error("recommendations.cart_failed", err);
    return NextResponse.json({ error: "Failed to load recommendations" }, { status: 500 });
  }
}

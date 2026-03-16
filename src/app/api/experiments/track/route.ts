import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { experimentEvents } from "@/db/schema";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const experimentKey = String(body?.experimentKey || "").trim().slice(0, 100);
    const variant = String(body?.variant || "").trim().slice(0, 20);
    const eventType = String(body?.eventType || "").trim().slice(0, 50);
    const source = String(body?.source || "").trim().slice(0, 80);
    const visitorId = String(body?.visitorId || "").trim().slice(0, 100);

    if (!experimentKey || !variant || !eventType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    await db.insert(experimentEvents).values({
      experimentKey,
      variant,
      eventType,
      source: source || null,
      visitorId: visitorId || null,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error("experiments.track_failed", err);
    return NextResponse.json({ error: "Failed to track experiment event" }, { status: 500 });
  }
}

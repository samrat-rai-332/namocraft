import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { logger } from "@/lib/logger";
import { trackMarketingEvent } from "@/lib/marketing";
import { sendNewsletterWelcomeEmail } from "@/lib/notifications";
import { trackServerLead } from "@/lib/meta-capi";

export async function POST(req: NextRequest) {
  try {
    const { email, source } = await req.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email required" }, { status: 400 });
    }

    const sanitizedEmail = email.trim().toLowerCase().slice(0, 255);

    await db
      .insert(subscribers)
      .values({ email: sanitizedEmail, source: source || "footer" })
      .onConflictDoNothing();

    await trackMarketingEvent({
      event: "newsletter_subscribed",
      email: sanitizedEmail,
      source: source || "footer",
    });

    await sendNewsletterWelcomeEmail({
      email: sanitizedEmail,
      source: source || "footer",
    });

    // Facebook Conversions API – Lead event
    await trackServerLead({
      email: sanitizedEmail,
      source: source || "footer",
      req,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error("subscribe.failed", err);
    return NextResponse.json(
      { error: "Failed to subscribe" },
      { status: 500 }
    );
  }
}

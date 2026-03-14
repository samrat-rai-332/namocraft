import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "@/lib/logger";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { SITE_NAME } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const email = req.nextUrl.searchParams.get("email");

  if (!token || !email) {
    return new NextResponse(renderPage("Invalid unsubscribe link."), {
      status: 400,
      headers: { "Content-Type": "text/html" },
    });
  }

  const sanitized = email.trim().toLowerCase();

  if (!verifyUnsubscribeToken(sanitized, token)) {
    return new NextResponse(renderPage("This unsubscribe link is invalid or expired."), {
      status: 403,
      headers: { "Content-Type": "text/html" },
    });
  }

  try {
    await db
      .update(subscribers)
      .set({ isActive: false })
      .where(eq(subscribers.email, sanitized));

    logger.info("unsubscribe.success", { email: sanitized });

    return new NextResponse(
      renderPage("You have been unsubscribed. You will no longer receive marketing emails from us."),
      { status: 200, headers: { "Content-Type": "text/html" } }
    );
  } catch (err) {
    logger.error("unsubscribe.failed", err, { email: sanitized });
    return new NextResponse(renderPage("Something went wrong. Please try again later."), {
      status: 500,
      headers: { "Content-Type": "text/html" },
    });
  }
}

function renderPage(message: string) {
  const escaped = message
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe - ${SITE_NAME}</title></head>
<body style="margin:0;padding:0;background:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<div style="max-width:480px;margin:80px auto;text-align:center;padding:40px 24px;background:#fff;border:1px solid #e4e4e7;border-radius:12px;">
  <h1 style="font-size:20px;font-weight:600;color:#18181b;margin:0 0 16px;">${SITE_NAME}</h1>
  <p style="font-size:15px;color:#3f3f46;line-height:1.6;margin:0;">${escaped}</p>
</div>
</body>
</html>`;
}

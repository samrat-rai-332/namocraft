import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { eq, and, gt } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { otpTokens } from "@/db/schema";
import { sendEmail } from "@/lib/resend";
import { SITE_NAME } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const email = String(body?.email || "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    // Always return success to prevent email enumeration
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return NextResponse.json({ success: true });
    }

    // Rate limit
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentTokens = await db
      .select()
      .from(otpTokens)
      .where(
        and(
          eq(otpTokens.email, email),
          eq(otpTokens.purpose, "password_reset"),
          gt(otpTokens.createdAt, tenMinAgo)
        )
      );

    if (recentTokens.length >= 3) {
      return NextResponse.json({ success: true }); // Silent rate limit
    }

    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(otpTokens).values({
      email,
      code,
      purpose: "password_reset",
      expiresAt,
    });

    await sendEmail({
      to: email,
      subject: `${SITE_NAME} - Password Reset Code`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #1c1917;">Reset Your Password</h2>
          <p style="color: #57534e;">You requested a password reset. Your verification code is:</p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #1c1917; background: #fafaf9; padding: 12px 24px; border-radius: 8px; border: 1px solid #e7e5e4;">${code}</span>
          </div>
          <p style="color: #78716c; font-size: 14px;">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
        </div>
      `,
      text: `Your ${SITE_NAME} password reset code is: ${code}. It expires in 10 minutes.`,
      emailType: "transactional",
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { eq, and, gt } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { otpTokens } from "@/db/schema";
import { sendEmail } from "@/lib/resend";
import { SITE_NAME } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const newEmail = String(body?.newEmail || "").trim().toLowerCase();

    if (!newEmail || !newEmail.includes("@") || newEmail.length > 255) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    if (newEmail === session.user.email.toLowerCase()) {
      return NextResponse.json({ error: "Same as current email" }, { status: 400 });
    }

    // Check if email is already in use
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, newEmail))
      .limit(1);

    if (existing) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    // Rate limit: max 3 OTPs per email per 10 minutes
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentTokens = await db
      .select()
      .from(otpTokens)
      .where(
        and(
          eq(otpTokens.email, session.user.email.toLowerCase()),
          eq(otpTokens.purpose, "email_change"),
          gt(otpTokens.createdAt, tenMinAgo)
        )
      );

    if (recentTokens.length >= 3) {
      return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    }

    // Generate 6-digit OTP
    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.insert(otpTokens).values({
      email: session.user.email.toLowerCase(),
      code,
      purpose: "email_change",
      newEmail,
      expiresAt,
    });

    // Send OTP to OLD email for verification
    await sendEmail({
      to: session.user.email,
      subject: `${SITE_NAME} - Email Change Verification Code`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #1c1917;">Verify Your Email Change</h2>
          <p style="color: #57534e;">You requested to change your email to <strong>${newEmail}</strong>.</p>
          <p style="color: #57534e;">Your verification code is:</p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #1c1917; background: #fafaf9; padding: 12px 24px; border-radius: 8px; border: 1px solid #e7e5e4;">${code}</span>
          </div>
          <p style="color: #78716c; font-size: 14px;">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
        </div>
      `,
      text: `Your ${SITE_NAME} email change verification code is: ${code}. It expires in 10 minutes.`,
      emailType: "transactional",
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { eq, and, isNull } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { otpTokens } from "@/db/schema";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const code = String(body?.code || "").trim();

    if (!code || code.length !== 6) {
      return NextResponse.json({ error: "Invalid code" }, { status: 400 });
    }

    // Find the latest valid OTP for this user
    const [token] = await db
      .select()
      .from(otpTokens)
      .where(
        and(
          eq(otpTokens.email, session.user.email.toLowerCase()),
          eq(otpTokens.code, code),
          eq(otpTokens.purpose, "email_change"),
          isNull(otpTokens.usedAt)
        )
      )
      .limit(1);

    if (!token) {
      return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
    }

    if (new Date() > token.expiresAt) {
      return NextResponse.json({ error: "Code has expired" }, { status: 400 });
    }

    if (!token.newEmail) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }

    // Check new email is still available
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, token.newEmail))
      .limit(1);

    if (existingUser) {
      return NextResponse.json({ error: "Email is already in use" }, { status: 409 });
    }

    // Mark token as used
    await db
      .update(otpTokens)
      .set({ usedAt: new Date() })
      .where(eq(otpTokens.id, token.id));

    // Update user email
    await db
      .update(users)
      .set({ email: token.newEmail })
      .where(eq(users.id, session.user.id));

    return NextResponse.json({ success: true, newEmail: token.newEmail });
  } catch {
    return NextResponse.json({ error: "Failed to verify OTP" }, { status: 500 });
  }
}

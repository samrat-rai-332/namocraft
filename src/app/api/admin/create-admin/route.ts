import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { hashPassword } from "@/lib/password";
import { sendEmail } from "@/lib/resend";
import { SITE_NAME, SITE_URL } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email || !isAdminEmail(session.user.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const email = String(body?.email || "").trim().toLowerCase();
    const name = String(body?.name || "").trim().slice(0, 120);

    if (!email || !email.includes("@") || email.length > 255) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    // Check if user already exists
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    // Generate random password
    const tempPassword = randomBytes(12).toString("base64url").slice(0, 16);
    const passwordHash = hashPassword(tempPassword);

    if (existing) {
      // Update existing user to admin role
      await db
        .update(users)
        .set({
          role: "admin",
          name: name || existing.name,
          passwordHash: existing.passwordHash || passwordHash,
        })
        .where(eq(users.id, existing.id));
    } else {
      // Create new admin user
      await db.insert(users).values({
        email,
        name: name || email.split("@")[0],
        passwordHash,
        role: "admin",
        emailVerified: new Date(),
      });
    }

    // Send invite email with credentials
    await sendEmail({
      to: email,
      subject: `${SITE_NAME} - Admin Access Granted`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #1c1917;">Welcome to ${SITE_NAME} Admin</h2>
          <p style="color: #57534e;">You've been granted admin access by ${session.user.name || session.user.email}.</p>
          <div style="background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 8px; padding: 20px; margin: 24px 0;">
            <p style="margin: 0 0 8px; color: #57534e; font-size: 14px;"><strong>Email:</strong> ${email}</p>
            <p style="margin: 0 0 8px; color: #57534e; font-size: 14px;"><strong>Temporary Password:</strong></p>
            <code style="display: block; background: #1c1917; color: #fafaf9; padding: 10px 16px; border-radius: 6px; font-size: 16px; letter-spacing: 1px;">${tempPassword}</code>
          </div>
          <p style="color: #57534e;">Sign in at <a href="${SITE_URL}/auth/signin" style="color: #92400e;">${SITE_URL}/auth/signin</a> and change your password after logging in.</p>
          <p style="color: #78716c; font-size: 13px; margin-top: 24px;">If you weren't expecting this, please ignore this email.</p>
        </div>
      `,
      text: `You've been granted admin access to ${SITE_NAME}. Email: ${email}, Temporary Password: ${tempPassword}. Sign in at ${SITE_URL}/auth/signin`,
      emailType: "transactional",
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to create admin" }, { status: 500 });
  }
}

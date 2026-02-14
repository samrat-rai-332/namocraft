import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { sendContactReceivedEmail } from "@/lib/notifications";
import { trackServerContact } from "@/lib/meta-capi";

export async function POST(req: NextRequest) {
  try {
    const { name, email, subject, message } = await req.json();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and message are required" },
        { status: 400 }
      );
    }

    if (typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email required" }, { status: 400 });
    }

    logger.info("contact_form.submitted", {
      name: String(name).slice(0, 255),
      email: String(email).slice(0, 255),
      subject: String(subject || "").slice(0, 255),
      message: String(message).slice(0, 2000),
    });

    await sendContactReceivedEmail({
      email: String(email),
      name: String(name).slice(0, 255),
      subject: String(subject || "").slice(0, 255) || null,
    });

    // Facebook Conversions API – Contact event
    const nameParts = String(name).trim().split(/\s+/);
    await trackServerContact({
      email: String(email).trim().toLowerCase(),
      firstName: nameParts[0],
      lastName: nameParts.length > 1 ? nameParts.slice(1).join(" ") : undefined,
      req,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error("contact_form.failed", err);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}

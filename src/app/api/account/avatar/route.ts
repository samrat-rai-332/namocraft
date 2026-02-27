import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { uploadToCloudinary } from "@/lib/cloudinary";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File must be under 5MB" }, { status: 400 });
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Only JPEG, PNG, WebP, or GIF allowed" }, { status: 400 });
    }

    const result = await uploadToCloudinary({
      file,
      folder: "namo-craft/avatars",
      publicId: `avatar-${session.user.id}`,
      resourceType: "image",
    });

    if (!result.success || !result.secureUrl) {
      return NextResponse.json({ error: result.error || "Upload failed" }, { status: 502 });
    }

    // Update user image in DB
    await db
      .update(users)
      .set({ image: result.secureUrl })
      .where(eq(users.id, session.user.id));

    return NextResponse.json({ success: true, url: result.secureUrl });
  } catch {
    return NextResponse.json({ error: "Failed to upload" }, { status: 500 });
  }
}

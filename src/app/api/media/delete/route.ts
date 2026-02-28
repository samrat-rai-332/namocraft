import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const email = session?.user?.email?.toLowerCase() || null;

    if (!email || !isAdminEmail(email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const publicId = String(body?.publicId || "").trim();
    const resourceTypeRaw = String(body?.resourceType || "image").trim().toLowerCase();
    const resourceType = ["image", "video", "raw"].includes(resourceTypeRaw)
      ? (resourceTypeRaw as "image" | "video" | "raw")
      : "image";

    if (!publicId) {
      return NextResponse.json({ error: "publicId is required" }, { status: 400 });
    }

    const result = await deleteFromCloudinary({ publicId, resourceType });
    if (!result.success) {
      return NextResponse.json({ error: result.error || "Delete failed" }, { status: 502 });
    }

    return NextResponse.json({ success: true, result: result.result || "ok" });
  } catch (err) {
    logger.error("media.delete_failed", err);
    return NextResponse.json({ error: "Failed to delete media" }, { status: 500 });
  }
}

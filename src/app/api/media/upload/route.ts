import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";

const MAX_BYTES = 25 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const email = session?.user?.email?.toLowerCase() || null;

    if (!email || !isAdminEmail(email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Invalid file size" }, { status: 400 });
    }

    const defaultFolder = process.env.CLOUDINARY_DEFAULT_FOLDER || "namo-craft";
    const folderRaw = String(form.get("folder") || defaultFolder).trim();
    const folder = folderRaw.replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 120);

    const publicIdRaw = String(form.get("publicId") || "").trim();
    const publicId = publicIdRaw
      ? publicIdRaw.replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 160)
      : undefined;

    const resourceTypeRaw = String(form.get("resourceType") || "auto").trim().toLowerCase();
    const resourceType = ["image", "video", "raw", "auto"].includes(resourceTypeRaw)
      ? (resourceTypeRaw as "image" | "video" | "raw" | "auto")
      : "auto";

    const result = await uploadToCloudinary({
      file,
      folder: folder || undefined,
      publicId,
      resourceType,
    });

    if (!result.success || !result.secureUrl || !result.publicId || !result.resourceType) {
      return NextResponse.json(
        { error: result.error || "Upload failed" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      url: result.secureUrl,
      publicId: result.publicId,
      resourceType: result.resourceType,
      format: result.format || null,
      width: result.width || null,
      height: result.height || null,
      bytes: result.bytes || null,
    });
  } catch (err) {
    logger.error("media.upload_failed", err);
    return NextResponse.json({ error: "Failed to upload media" }, { status: 500 });
  }
}

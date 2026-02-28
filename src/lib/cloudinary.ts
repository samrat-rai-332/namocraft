import crypto from "node:crypto";

type UploadResult = {
  success: boolean;
  secureUrl?: string;
  publicId?: string;
  resourceType?: string;
  format?: string;
  width?: number;
  height?: number;
  bytes?: number;
  error?: string;
};

type UploadOptions = {
  file: File;
  folder?: string;
  publicId?: string;
  resourceType?: "image" | "video" | "raw" | "auto";
};

type DestroyOptions = {
  publicId: string;
  resourceType?: "image" | "video" | "raw";
};

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret };
}

function signParams(params: Record<string, string>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto.createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex");
}

export async function uploadToCloudinary(input: UploadOptions): Promise<UploadResult> {
  const cfg = getCloudinaryConfig();
  if (!cfg) {
    return { success: false, error: "cloudinary_not_configured" };
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const resourceType = input.resourceType || "auto";

  const signatureParams: Record<string, string> = {
    timestamp,
  };

  if (input.folder) {
    signatureParams.folder = input.folder;
  }

  if (input.publicId) {
    signatureParams.public_id = input.publicId;
  }

  const signature = signParams(signatureParams, cfg.apiSecret);

  const form = new FormData();
  form.set("file", input.file);
  form.set("api_key", cfg.apiKey);
  form.set("timestamp", timestamp);
  form.set("signature", signature);

  if (input.folder) {
    form.set("folder", input.folder);
  }

  if (input.publicId) {
    form.set("public_id", input.publicId);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${cfg.cloudName}/${resourceType}/upload`;
  const res = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    return {
      success: false,
      error: data?.error?.message || "cloudinary_upload_failed",
    };
  }

  return {
    success: true,
    secureUrl: data.secure_url,
    publicId: data.public_id,
    resourceType: data.resource_type,
    format: data.format,
    width: data.width,
    height: data.height,
    bytes: data.bytes,
  };
}

export async function deleteFromCloudinary(input: DestroyOptions) {
  const cfg = getCloudinaryConfig();
  if (!cfg) {
    return { success: false, error: "cloudinary_not_configured" };
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const resourceType = input.resourceType || "image";
  const signature = signParams(
    {
      public_id: input.publicId,
      timestamp,
    },
    cfg.apiSecret
  );

  const form = new FormData();
  form.set("public_id", input.publicId);
  form.set("api_key", cfg.apiKey);
  form.set("timestamp", timestamp);
  form.set("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${cfg.cloudName}/${resourceType}/destroy`;
  const res = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    return { success: false, error: data?.error?.message || "cloudinary_delete_failed" };
  }

  return { success: data.result === "ok" || data.result === "not found", result: data.result };
}

"use client";

import { useState, useRef } from "react";
import { Camera } from "lucide-react";

interface AvatarUploadProps {
  currentImage: string | null;
  userName: string | null;
}

export function AvatarUpload({ currentImage, userName }: AvatarUploadProps) {
  const [image, setImage] = useState(currentImage);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);

      const res = await fetch("/api/account/avatar", { method: "POST", body: form });
      const data = await res.json();

      if (data.success && data.url) {
        setImage(data.url);
        // Force page refresh to update header avatar
        window.location.reload();
      } else {
        alert(data.error || "Upload failed");
      }
    } catch {
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const initials = userName?.[0]?.toUpperCase() || "U";

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative group cursor-pointer"
        disabled={uploading}
      >
        {image ? (
          <img
            src={image}
            alt={userName || "Avatar"}
            className="w-20 h-20 rounded-full object-cover border-2 border-stone-200"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-amber-700 text-white flex items-center justify-center text-2xl font-bold">
            {initials}
          </div>
        )}
        <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Camera className="w-5 h-5 text-white" />
        </div>
        {uploading && (
          <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleUpload}
        className="hidden"
      />
      <p className="text-xs text-muted">Click to change photo</p>
    </div>
  );
}

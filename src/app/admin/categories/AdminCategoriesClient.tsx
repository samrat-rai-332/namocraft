"use client";

import { useState, useRef } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  X,
  Upload,
  GripVertical,
  FolderOpen,
} from "lucide-react";

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  position: number | null;
  createdAt: string;
}

interface Props {
  initialCategories: CategoryRow[];
  productCounts: Record<number, number>;
}

export function AdminCategoriesClient({
  initialCategories,
  productCounts,
}: Props) {
  const [cats, setCats] = useState(initialCategories);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [position, setPosition] = useState(0);
  const [imgUploading, setImgUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function openCreate() {
    setName("");
    setDescription("");
    setImageUrl("");
    setPosition(0);
    setEditing(null);
    setCreating(true);
  }

  function openEdit(cat: CategoryRow) {
    setName(cat.name);
    setDescription(cat.description || "");
    setImageUrl(cat.imageUrl || "");
    setPosition(cat.position || 0);
    setEditing(cat);
    setCreating(true);
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("folder", "namo-craft/categories");
      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (data.success && data.url) setImageUrl(data.url);
      else alert(data.error || "Upload failed");
    } catch {
      alert("Upload failed");
    } finally {
      setImgUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSave() {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const payload = { name, description, imageUrl, position };
      if (editing) {
        const res = await fetch(`/api/categories/${editing.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.category) {
          setCats((prev) =>
            prev.map((c) =>
              c.id === editing.id
                ? { ...c, ...data.category, createdAt: c.createdAt }
                : c
            )
          );
          closeForm();
        } else {
          alert(data.error || "Failed to update");
        }
      } else {
        const res = await fetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.category) {
          setCats((prev) => [
            { ...data.category, createdAt: data.category.createdAt || new Date().toISOString() },
            ...prev,
          ]);
          closeForm();
        } else {
          alert(data.error || "Failed to create");
        }
      }
    } catch {
      alert("Failed to save category");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    const count = productCounts[id] || 0;
    const msg = count > 0
      ? `This category has ${count} product(s). Delete anyway?`
      : "Delete this category?";
    if (!confirm(msg)) return;
    try {
      await fetch(`/api/categories/${id}`, { method: "DELETE" });
      setCats((prev) => prev.filter((c) => c.id !== id));
    } catch {
      alert("Failed to delete");
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Categories</h1>
          <p className="text-sm text-stone-500 mt-1">
            {cats.length} categor{cats.length === 1 ? "y" : "ies"} &middot;
            Organize your products
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Category
        </button>
      </div>

      {/* Category list */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        {cats.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <FolderOpen className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <p className="text-sm text-stone-400">
              No categories yet. Create your first one!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {cats.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-stone-50 transition-colors"
              >
                <GripVertical className="w-4 h-4 text-stone-300 shrink-0" />
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                    <FolderOpen className="w-5 h-5 text-amber-600" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-stone-900">
                    {cat.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    {cat.description && (
                      <p className="text-xs text-stone-400 truncate max-w-xs">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-medium text-stone-700">
                    {productCounts[cat.id] || 0}
                  </span>
                  <p className="text-[10px] text-stone-400">products</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(cat)}
                    className="p-2 text-stone-400 hover:text-amber-700 transition-colors"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="p-2 text-stone-400 hover:text-red-600 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900">
                {editing ? "Edit Category" : "New Category"}
              </h3>
              <button
                onClick={closeForm}
                className="p-1.5 text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Pashmina Shawls"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of this category"
                  rows={2}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Image
                </label>
                {imageUrl ? (
                  <div className="relative rounded-lg overflow-hidden group">
                    <img
                      src={imageUrl}
                      alt=""
                      className="w-full h-32 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={imgUploading}
                    className="w-full h-24 rounded-lg border-2 border-dashed border-stone-300 hover:border-amber-400 flex flex-col items-center justify-center gap-1 text-stone-400 hover:text-amber-600 transition-colors"
                  >
                    {imgUploading ? (
                      <div className="w-5 h-5 border-2 border-stone-400 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-5 h-5" />
                        <span className="text-xs font-medium">
                          Upload image
                        </span>
                      </>
                    )}
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Sort Position
                </label>
                <input
                  type="number"
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                  className="w-24 rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none"
                />
                <p className="text-[10px] text-stone-400 mt-1">
                  Higher number = shown first
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-stone-200">
              <button
                onClick={closeForm}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={loading || !name.trim()}
                className="rounded-lg bg-amber-700 px-5 py-2 text-sm font-medium text-white hover:bg-amber-800 transition-colors disabled:opacity-50"
              >
                {loading
                  ? "Saving..."
                  : editing
                  ? "Update"
                  : "Create Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

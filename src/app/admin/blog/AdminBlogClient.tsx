"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  X,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  ImageIcon,
  Link2,
  Minus,
  Code,
  Upload,
  Search,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  Undo2,
  Redo2,
} from "lucide-react";

interface BlogPostRow {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  authorEmail: string;
  authorName: string | null;
  status: string;
  metaTitle: string | null;
  metaDescription: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  initialPosts: BlogPostRow[];
}

/* ── Component ──────────────────────────────────────────────────── */
export function AdminBlogClient({ initialPosts }: Props) {
  const [posts, setPosts] = useState(initialPosts);
  const [editing, setEditing] = useState<BlogPostRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const editorRef = useRef<HTMLDivElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  /* ── WYSIWYG helpers ──────────────────────────────────────────── */
  const exec = useCallback((cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
  }, []);

  const formatBlock = useCallback(
    (tag: string) => {
      exec("formatBlock", tag);
    },
    [exec]
  );

  const insertLink = useCallback(() => {
    const url = prompt("Enter URL:");
    if (url) exec("createLink", url);
  }, [exec]);

  const insertInlineImage = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const form = new FormData();
      form.set("file", file);
      form.set("folder", "namo-craft/blog");
      try {
        const res = await fetch("/api/media/upload", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (data.success && data.url) {
          exec("insertImage", data.url);
        } else {
          alert(data.error || "Upload failed");
        }
      } catch {
        alert("Upload failed");
      }
    };
    input.click();
  }, [exec]);

  /* ── Cover image upload ───────────────────────────────────────── */
  const [coverUploading, setCoverUploading] = useState(false);

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("folder", "namo-craft/blog");
      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (data.success && data.url) {
        setCoverImageUrl(data.url);
      } else {
        alert(data.error || "Upload failed");
      }
    } catch {
      alert("Upload failed");
    } finally {
      setCoverUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  }

  /* ── CRUD ─────────────────────────────────────────────────────── */
  function openCreate() {
    setTitle("");
    setExcerpt("");
    setCoverImageUrl("");
    setStatus("draft");
    setMetaTitle("");
    setMetaDescription("");
    setEditing(null);
    setCreating(true);
  }

  function openEdit(post: BlogPostRow) {
    setTitle(post.title);
    setExcerpt(post.excerpt || "");
    setCoverImageUrl(post.coverImageUrl || "");
    setStatus(post.status as "draft" | "published");
    setMetaTitle(post.metaTitle || "");
    setMetaDescription(post.metaDescription || "");
    setEditing(post);
    setCreating(true);
  }

  /* Set editor content when opening the form */
  useEffect(() => {
    if (!creating || !editorRef.current) return;
    if (editing) {
      editorRef.current.innerHTML = editing.content;
    } else {
      editorRef.current.innerHTML = "";
    }
  }, [creating, editing]);

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  function getEditorContent(): string {
    return editorRef.current?.innerHTML || "";
  }

  async function handleSave() {
    const content = getEditorContent();
    if (!title.trim() || !content.trim()) return;
    setLoading(true);
    try {
      const payload = {
        title,
        excerpt,
        content,
        coverImageUrl,
        status,
        metaTitle,
        metaDescription,
      };

      if (editing) {
        const res = await fetch(`/api/blog/${editing.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.post) {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === editing.id
                ? {
                    ...p,
                    ...data.post,
                    publishedAt: data.post.publishedAt || null,
                    createdAt: data.post.createdAt || p.createdAt,
                    updatedAt: data.post.updatedAt || p.updatedAt,
                  }
                : p
            )
          );
          closeForm();
        }
      } else {
        const res = await fetch("/api/blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (data.post) {
          setPosts((prev) => [
            {
              ...data.post,
              publishedAt: data.post.publishedAt || null,
              createdAt: data.post.createdAt || new Date().toISOString(),
              updatedAt: data.post.updatedAt || new Date().toISOString(),
            },
            ...prev,
          ]);
          closeForm();
        }
      }
    } catch {
      alert("Failed to save post");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this post?")) return;
    try {
      await fetch(`/api/blog/${id}`, { method: "DELETE" });
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      alert("Failed to delete");
    }
  }

  const publishedCount = posts.filter((p) => p.status === "published").length;
  const draftCount = posts.filter((p) => p.status === "draft").length;

  /* ── Toolbar button ───────────────────────────────────────────── */
  const TB = ({
    icon: Icon,
    label,
    onClick,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    onClick: () => void;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="p-1.5 rounded hover:bg-stone-200 text-stone-600 hover:text-stone-900 transition-colors"
    >
      <Icon className="w-4 h-4" />
    </button>
  );

  /* ── Render ───────────────────────────────────────────────────── */
  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Blog Posts</h1>
          <p className="text-sm text-stone-500 mt-1">
            {posts.length} total &middot; {publishedCount} published &middot;{" "}
            {draftCount} draft
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Post
        </button>
      </div>

      {/* Post list */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        {posts.length === 0 ? (
          <div className="px-5 py-16 text-center text-sm text-stone-400">
            No blog posts yet. Create your first one!
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-stone-50 transition-colors"
              >
                {post.coverImageUrl ? (
                  <img
                    src={post.coverImageUrl}
                    alt=""
                    className="w-16 h-12 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-16 h-12 rounded-lg bg-stone-100 flex items-center justify-center shrink-0 text-xl">
                    📝
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-stone-900 truncate">
                    {post.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        post.status === "published"
                          ? "bg-green-100 text-green-700"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {post.status}
                    </span>
                    <span className="text-xs text-stone-400">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                    {post.authorName && (
                      <span className="text-xs text-stone-400">
                        by {post.authorName}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(post)}
                    className="p-2 text-stone-400 hover:text-amber-700 transition-colors"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(post.id)}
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

      {/* ── Full-screen WYSIWYG editor ────────────────────────────── */}
      {creating && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-stone-200 shrink-0">
            <h3 className="text-lg font-semibold text-stone-900">
              {editing ? "Edit Post" : "New Blog Post"}
            </h3>
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setStatus("draft")}
                  className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                    status === "draft"
                      ? "bg-stone-900 text-white border-stone-900"
                      : "border-stone-300 text-stone-500 hover:bg-stone-50"
                  }`}
                >
                  <EyeOff className="w-3 h-3" />
                  Draft
                </button>
                <button
                  type="button"
                  onClick={() => setStatus("published")}
                  className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                    status === "published"
                      ? "bg-green-600 text-white border-green-600"
                      : "border-stone-300 text-stone-500 hover:bg-stone-50"
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  Publish
                </button>
              </div>
              <button
                onClick={handleSave}
                disabled={loading || !title.trim()}
                className="rounded-lg bg-amber-700 px-5 py-2 text-sm font-medium text-white hover:bg-amber-800 transition-colors disabled:opacity-50"
              >
                {loading ? "Saving..." : editing ? "Update" : "Create"}
              </button>
              <button
                onClick={closeForm}
                className="p-2 text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Editor layout */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left: editor panel */}
            <div className="flex-1 flex flex-col overflow-y-auto border-r border-stone-200">
              <div className="p-5 space-y-4">
                {/* Title */}
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Post title"
                  className="w-full text-2xl font-bold text-stone-900 outline-none placeholder:text-stone-300 border-b border-stone-100 pb-3"
                />

                {/* Excerpt */}
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short excerpt / summary (optional)"
                  className="w-full text-sm text-stone-600 outline-none placeholder:text-stone-300"
                />

                {/* Cover image upload */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-stone-400 mb-2">
                    Cover Image
                  </label>
                  {coverImageUrl ? (
                    <div className="relative rounded-lg overflow-hidden group">
                      <img
                        src={coverImageUrl}
                        alt="Cover"
                        className="w-full h-48 object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => coverInputRef.current?.click()}
                          className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setCoverImageUrl("")}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverUploading}
                      className="w-full h-36 rounded-lg border-2 border-dashed border-stone-300 hover:border-amber-400 flex flex-col items-center justify-center gap-2 text-stone-400 hover:text-amber-600 transition-colors"
                    >
                      {coverUploading ? (
                        <div className="w-5 h-5 border-2 border-stone-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Upload className="w-6 h-6" />
                          <span className="text-sm font-medium">
                            Upload cover image
                          </span>
                          <span className="text-xs">
                            JPEG, PNG, WebP, GIF &middot; Max 25MB
                          </span>
                        </>
                      )}
                    </button>
                  )}
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </div>

                {/* Formatting toolbar */}
                <div className="sticky top-0 z-10 flex items-center gap-0.5 border border-stone-200 rounded-lg px-2 py-1.5 bg-white shadow-sm flex-wrap">
                  <TB
                    icon={Undo2}
                    label="Undo"
                    onClick={() => exec("undo")}
                  />
                  <TB
                    icon={Redo2}
                    label="Redo"
                    onClick={() => exec("redo")}
                  />
                  <div className="w-px h-5 bg-stone-300 mx-1" />
                  <TB
                    icon={Bold}
                    label="Bold"
                    onClick={() => exec("bold")}
                  />
                  <TB
                    icon={Italic}
                    label="Italic"
                    onClick={() => exec("italic")}
                  />
                  <TB
                    icon={Underline}
                    label="Underline"
                    onClick={() => exec("underline")}
                  />
                  <TB
                    icon={Strikethrough}
                    label="Strikethrough"
                    onClick={() => exec("strikeThrough")}
                  />
                  <div className="w-px h-5 bg-stone-300 mx-1" />
                  <TB
                    icon={Heading1}
                    label="Heading 1"
                    onClick={() => formatBlock("h2")}
                  />
                  <TB
                    icon={Heading2}
                    label="Heading 2"
                    onClick={() => formatBlock("h3")}
                  />
                  <TB
                    icon={Heading3}
                    label="Heading 3"
                    onClick={() => formatBlock("h4")}
                  />
                  <div className="w-px h-5 bg-stone-300 mx-1" />
                  <TB
                    icon={List}
                    label="Bullet list"
                    onClick={() => exec("insertUnorderedList")}
                  />
                  <TB
                    icon={ListOrdered}
                    label="Numbered list"
                    onClick={() => exec("insertOrderedList")}
                  />
                  <TB
                    icon={Quote}
                    label="Blockquote"
                    onClick={() => formatBlock("blockquote")}
                  />
                  <div className="w-px h-5 bg-stone-300 mx-1" />
                  <TB
                    icon={AlignLeft}
                    label="Align left"
                    onClick={() => exec("justifyLeft")}
                  />
                  <TB
                    icon={AlignCenter}
                    label="Align center"
                    onClick={() => exec("justifyCenter")}
                  />
                  <div className="w-px h-5 bg-stone-300 mx-1" />
                  <TB
                    icon={Link2}
                    label="Insert link"
                    onClick={insertLink}
                  />
                  <TB
                    icon={ImageIcon}
                    label="Upload image"
                    onClick={insertInlineImage}
                  />
                  <TB
                    icon={Minus}
                    label="Horizontal rule"
                    onClick={() => exec("insertHorizontalRule")}
                  />
                  <div className="w-px h-5 bg-stone-300 mx-1" />
                  <TB
                    icon={Code}
                    label="Normal paragraph"
                    onClick={() => formatBlock("p")}
                  />
                </div>

                {/* WYSIWYG editable area */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="wysiwyg-editor w-full min-h-[400px] rounded-lg border border-stone-200 px-5 py-4 text-base leading-relaxed outline-none focus:border-amber-500"
                  style={{ wordBreak: "break-word" }}
                />

                <p className="text-[11px] text-stone-400">
                  Select text and click toolbar buttons to format. What you see
                  is what readers will see.
                </p>
              </div>
            </div>

            {/* Right: SEO & settings panel */}
            <div className="w-80 shrink-0 flex flex-col overflow-y-auto bg-stone-50">
              <div className="p-5 space-y-6">
                {/* SEO Meta Fields */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Search className="w-4 h-4 text-stone-400" />
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      SEO Settings
                    </h4>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-500 mb-1">
                        Meta Title
                      </label>
                      <input
                        type="text"
                        value={metaTitle}
                        onChange={(e) => setMetaTitle(e.target.value)}
                        placeholder={title || "Custom page title for search engines"}
                        maxLength={255}
                        className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
                      />
                      <p className="text-[10px] text-stone-400 mt-1">
                        {metaTitle.length}/60 recommended
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-500 mb-1">
                        Meta Description
                      </label>
                      <textarea
                        value={metaDescription}
                        onChange={(e) => setMetaDescription(e.target.value)}
                        placeholder={
                          excerpt ||
                          "Custom description shown in search results"
                        }
                        maxLength={500}
                        rows={3}
                        className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-amber-500 resize-none"
                      />
                      <p className="text-[10px] text-stone-400 mt-1">
                        {metaDescription.length}/160 recommended
                      </p>
                    </div>
                  </div>

                  {/* SEO Preview card */}
                  <div className="mt-4 rounded-lg border border-stone-200 bg-white p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-400 mb-2">
                      Search Preview
                    </p>
                    <p className="text-sm font-medium text-blue-700 truncate">
                      {metaTitle || title || "Page Title"}
                    </p>
                    <p className="text-xs text-green-700 truncate mt-0.5">
                      namocraft.us.kg/blog/...
                    </p>
                    <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                      {metaDescription || excerpt || "Page description will appear here..."}
                    </p>
                  </div>
                </div>

                {/* OG Image preview */}
                {coverImageUrl && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                      Social Share Image
                    </h4>
                    <div className="rounded-lg border border-stone-200 overflow-hidden">
                      <img
                        src={coverImageUrl}
                        alt="OG preview"
                        className="w-full h-auto aspect-[1200/630] object-cover"
                      />
                      <div className="bg-white p-2">
                        <p className="text-xs font-medium text-stone-900 truncate">
                          {metaTitle || title || "Title"}
                        </p>
                        <p className="text-[10px] text-stone-500 truncate">
                          {metaDescription || excerpt || "Description"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Post info */}
                {editing && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                      Post Info
                    </h4>
                    <div className="space-y-1 text-xs text-stone-500">
                      <p>
                        Created:{" "}
                        {new Date(editing.createdAt).toLocaleDateString()}
                      </p>
                      <p>
                        Updated:{" "}
                        {new Date(editing.updatedAt).toLocaleDateString()}
                      </p>
                      {editing.publishedAt && (
                        <p>
                          Published:{" "}
                          {new Date(editing.publishedAt).toLocaleDateString()}
                        </p>
                      )}
                      <p>Author: {editing.authorName || editing.authorEmail}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WYSIWYG editor styles */}
      <style jsx global>{`
        .wysiwyg-editor h1 { font-size: 2em; font-weight: 700; margin: 0.67em 0; }
        .wysiwyg-editor h2 { font-size: 1.5em; font-weight: 600; margin: 0.75em 0 0.5em; }
        .wysiwyg-editor h3 { font-size: 1.25em; font-weight: 600; margin: 0.75em 0 0.5em; }
        .wysiwyg-editor h4 { font-size: 1.1em; font-weight: 600; margin: 0.75em 0 0.5em; }
        .wysiwyg-editor p { margin: 0.5em 0; }
        .wysiwyg-editor ul { list-style: disc; padding-left: 1.5em; margin: 0.5em 0; }
        .wysiwyg-editor ol { list-style: decimal; padding-left: 1.5em; margin: 0.5em 0; }
        .wysiwyg-editor li { margin: 0.25em 0; }
        .wysiwyg-editor blockquote { border-left: 3px solid #d6d3d1; padding-left: 1em; color: #78716c; margin: 0.75em 0; }
        .wysiwyg-editor a { color: #92400e; text-decoration: underline; }
        .wysiwyg-editor img { max-width: 100%; height: auto; border-radius: 8px; margin: 0.75em 0; }
        .wysiwyg-editor hr { border: none; border-top: 1px solid #e7e5e4; margin: 1.5em 0; }
        .wysiwyg-editor strong { font-weight: 700; }
        .wysiwyg-editor em { font-style: italic; }
        .wysiwyg-editor [contenteditable]:empty:before { content: "Start writing your blog post..."; color: #d6d3d1; }
      `}</style>
    </div>
  );
}

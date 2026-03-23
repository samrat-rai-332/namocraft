"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

interface Cat {
  id: number;
  name: string;
}

export function CategorySelect({ categories }: { categories: Cat[] }) {
  const [cats, setCats] = useState(categories);
  const [selected, setSelected] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleQuickCreate() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (data.category) {
        setCats((prev) => [...prev, data.category]);
        setSelected(String(data.category.id));
        setNewName("");
        setShowCreate(false);
      } else {
        alert(data.error || "Failed to create category");
      }
    } catch {
      alert("Failed to create category");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-1">
        Category
      </label>
      <div className="flex items-center gap-2">
        <select
          name="categoryId"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="flex-1 rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none"
        >
          <option value="">No category</option>
          {cats.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          className="shrink-0 flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
          title="Create new category"
        >
          <Plus className="w-4 h-4" />
          New
        </button>
      </div>

      {showCreate && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Category name"
            className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleQuickCreate();
              }
            }}
          />
          <button
            type="button"
            onClick={handleQuickCreate}
            disabled={creating || !newName.trim()}
            className="rounded-lg bg-amber-700 px-3 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50 transition-colors"
          >
            {creating ? "..." : "Add"}
          </button>
        </div>
      )}
    </div>
  );
}

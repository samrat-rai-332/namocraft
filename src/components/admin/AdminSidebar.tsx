"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  DollarSign,
  Home,
  Package,
  Plus,
  RotateCcw,
  ShoppingCart,
  Star,
  Truck,
  X,
  Menu,
  Users,
  FileText,
  FolderOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: Home },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderOpen },
  { href: "/admin/products/new", label: "Add Product", icon: Plus },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/profitability", label: "Profitability", icon: DollarSign },
  { href: "/admin/returns", label: "Returns", icon: RotateCcw },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/clients", label: "Clients & Users", icon: Users },
  { href: "/admin/blog", label: "Blog", icon: FileText },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  const sidebar = (
    <nav className="flex flex-col h-full">
      <div className="p-5 border-b border-stone-200">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-700 text-white flex items-center justify-center text-sm font-bold">
            N
          </div>
          <div>
            <p className="text-sm font-semibold text-stone-900">Namo Craft</p>
            <p className="text-[11px] text-stone-500">Admin Panel</p>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
        <p className="px-3 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-stone-400">
          Menu
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-stone-200">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs text-stone-500 hover:text-stone-700 transition-colors"
        >
          <span>&larr;</span>
          <span>Back to Store</span>
        </Link>
      </div>
    </nav>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-50 bg-white border border-stone-200 rounded-lg p-2 shadow-sm"
        aria-label="Open admin menu"
      >
        <Menu className="w-5 h-5 text-stone-700" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 bg-white shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-600"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-stone-200 h-screen sticky top-0">
        {sidebar}
      </aside>
    </>
  );
}

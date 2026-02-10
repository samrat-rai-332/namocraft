import { auth, signOut } from "@/lib/auth";
import Link from "next/link";
import Image from "next/image";
import { User, LogOut, Shield, CircleUserRound } from "lucide-react";

export async function UserMenu() {
  const session = await auth();

  if (!session?.user) {
    return (
      <Link
        href="/auth/signin"
        className="p-2 text-stone-600 hover:text-foreground transition-colors"
        aria-label="Sign in"
      >
        <User className="w-5 h-5" />
      </Link>
    );
  }

  return (
    <div className="relative group">
      <button
        className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-stone-200 transition-all cursor-pointer"
        aria-label="Account menu"
      >
        {session.user.image ? (
          <Image
            src={session.user.image}
            alt={session.user.name || "User"}
            width={28}
            height={28}
            className="rounded-full"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center text-xs font-medium">
            {session.user.name?.[0]?.toUpperCase() || "U"}
          </div>
        )}
      </button>

      {/* Dropdown */}
      <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-stone-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
        <div className="px-4 py-3 border-b border-stone-100">
          <p className="text-sm font-medium text-foreground truncate">
            {session.user.name}
          </p>
          <p className="text-xs text-muted truncate">{session.user.email}</p>
          {session.user.isAdmin && (
            <p className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
              Admin
            </p>
          )}
        </div>
        <div className="py-1">
          <Link
            href="/account"
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-foreground transition-colors"
          >
            <CircleUserRound className="w-4 h-4" />
            My Account
          </Link>
          {session.user.isAdmin && (
            <Link
              href="/admin"
              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-foreground transition-colors"
            >
              <Shield className="w-4 h-4" />
              Admin Dashboard
            </Link>
          )}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-foreground transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Leaf,
  LayoutDashboard,
  Users,
  ShoppingCart,
  Sliders,
  Wallet,
  LogOut,
  ShoppingBag,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

const adminNav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/agents", label: "Agents & Downlines", icon: Users },
  { href: "/admin/orders", label: "Orders & Triggers", icon: ShoppingCart },
  { href: "/admin/commissions", label: "Commission Rules", icon: Sliders },
  { href: "/admin/withdrawals", label: "Withdrawals", icon: Wallet },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F9F6]">
        <div className="text-sm font-bold text-agri-700 animate-pulse">Loading Admin Panel...</div>
      </div>
    );
  }

  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F9F6] p-6 text-center">
        <div className="agri-card max-w-md p-8 space-y-4">
          <ShieldCheck className="h-10 w-10 text-agri-700 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">Admin Access Required</h1>
          <p className="text-sm text-slate-500">
            Sign in with the Super Admin account (<code className="font-mono">admin@agrinexxa.in</code> /{" "}
            <code className="font-mono">admin123</code>) to manage agents, commissions, and payouts.
          </p>
          <Link href="/login?next=/admin" className="agri-btn-primary w-full">
            Go to Admin Sign In
          </Link>
        </div>
      </div>
    );
  }

  const Sidebar = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#164E2E] via-[#114025] to-[#0B2D1A] text-white">
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-emerald-200">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold block leading-none">Agri Nexxa</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Admin Console
            </span>
          </div>
        </Link>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/80">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {adminNav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "bg-white text-agri-950 shadow-sm"
                  : "text-emerald-50/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              <item.icon className={`h-4 w-4 ${active ? "text-agri-700" : "text-emerald-300"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-white/10"
        >
          <ShoppingBag className="h-4 w-4 text-emerald-300" />
          View Storefront
        </Link>
        <button
          onClick={async () => {
            await logout();
            router.push("/");
          }}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F9F6]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen shadow-xl">
        {Sidebar}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{Sidebar}</div>
          <div
            className="flex-1 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-agri-100 bg-white/95 backdrop-blur px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-500">Agri Nexxa Operations</span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-agri-50 border border-agri-200 px-3 py-1 text-xs font-bold text-agri-800">
              {user.role.replace("_", " ")}
            </span>
            <span className="hidden sm:inline text-sm font-bold text-slate-800">{user.name}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

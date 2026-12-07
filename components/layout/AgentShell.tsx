"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Leaf,
  LayoutDashboard,
  Network,
  TrendingUp,
  Wallet,
  UserCircle,
  LogOut,
  ShoppingBag,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useWeb3 } from "@/components/providers/Web3Provider";
import { shortenAddress } from "@/lib/web3";
import { BecomeAgentModal } from "@/components/modals/BecomeAgentModal";

const navItems = [
  { href: "/agent/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/agent/network", label: "My Network", icon: Network },
  { href: "/agent/earnings", label: "Earnings", icon: TrendingUp },
  { href: "/agent/withdrawals", label: "Withdrawals", icon: Wallet },
  { href: "/agent/profile", label: "Profile", icon: UserCircle },
];

export function AgentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { account, connectWallet, disconnectWallet } = useWeb3();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6FAF7]">
        <div className="text-sm font-bold text-agri-700 animate-pulse">Loading Agent Portal...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6FAF7] p-6 text-center">
        <div className="agri-card max-w-md p-8 space-y-4">
          <Leaf className="h-10 w-10 text-agri-600 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">Agent Portal Sign In</h1>
          <p className="text-sm text-slate-500">
            Please sign in to access your multi-level network, commissions, and payouts.
          </p>
          <Link href={`/login?next=${pathname}`} className="agri-btn-primary w-full">
            Sign In to Continue
          </Link>
        </div>
      </div>
    );
  }

  if (!user.agent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6FAF7] p-6 text-center">
        <div className="agri-card max-w-md p-8 space-y-4">
          <Sparkles className="h-10 w-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">Activate Your Agent Account</h1>
          <p className="text-sm text-slate-600">
            You&apos;re signed in as <strong>{user.name}</strong>. Upgrade to an Agri Nexxa Agent in
            one click to unlock your referral code and 10-level earnings!
          </p>
          <button onClick={() => setJoinOpen(true)} className="agri-btn-primary w-full">
            Become an Agent Now
          </button>
          <Link href="/" className="block text-xs font-semibold text-slate-500 hover:text-agri-700">
            Back to Storefront
          </Link>
        </div>
        <BecomeAgentModal open={joinOpen} onClose={() => setJoinOpen(false)} />
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#1E663B] via-[#175530] to-[#0F3D22] text-white">
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-emerald-200">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight block leading-none">
              Agri Nexxa
            </span>
            <span className="text-[10px] font-semibold text-emerald-200/80 uppercase tracking-wider">
              Agent Portal
            </span>
          </div>
        </Link>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/80">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-4">
        <div className="rounded-xl bg-white/10 border border-white/10 px-3.5 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
            Your Referral Code
          </p>
          <p className="font-mono text-sm font-extrabold text-white mt-0.5">
            {user.agent.referralCode}
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "bg-white text-agri-900 shadow-sm"
                  : "text-emerald-50/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              <item.icon className={`h-4 w-4 ${active ? "text-agri-700" : "text-emerald-200"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-emerald-100 hover:bg-white/10 transition"
        >
          <ShoppingBag className="h-4 w-4 text-emerald-200" />
          Back to Store
        </Link>
        <button
          onClick={async () => {
            await logout();
            router.push("/");
          }}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/20 transition"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F9F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen shadow-xl">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-agri-100 bg-white/95 backdrop-blur px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-4 text-sm font-semibold text-slate-500">
              <Link href="/" className="hover:text-agri-700">Home</Link>
              <Link href="/products" className="hover:text-agri-700">Products</Link>
              <Link href="/orders" className="hover:text-agri-700">Orders</Link>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={account ? disconnectWallet : connectWallet}
              className="inline-flex items-center gap-1.5 rounded-full border border-agri-200 bg-agri-50 px-3 py-1.5 text-xs font-bold text-agri-800 hover:bg-agri-100 transition"
            >
              <Wallet className="h-3.5 w-3.5 text-agri-600" />
              {account ? shortenAddress(account) : "Connect Web3"}
            </button>

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-100">
              <span className="hidden sm:inline text-sm font-bold text-slate-700">
                Welcome back, {user.name.split(" ")[0]}!
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-agri-600 text-xs font-bold text-white">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

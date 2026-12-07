"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Leaf,
  ShoppingCart,
  User,
  Wallet,
  Search,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Sparkles,
  Package,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { useWeb3 } from "@/components/providers/Web3Provider";
import { shortenAddress } from "@/lib/web3";
import { BecomeAgentModal } from "@/components/modals/BecomeAgentModal";

export function StoreNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { account, isDemoWallet, connectWallet, disconnectWallet, connecting } = useWeb3();

  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [agentModalOpen, setAgentModalOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/products${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`);
  };

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/products", label: "Products" },
    ...(user ? [{ href: "/orders", label: "My Orders" }] : []),
    ...(user?.agent ? [{ href: "/agent/dashboard", label: "Agent Portal" }] : []),
    ...(user && ["ADMIN", "SUPER_ADMIN"].includes(user.role)
      ? [{ href: "/admin", label: "Admin" }]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-agri-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-agri-500 to-agri-700 text-white shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-agri-800">
                Agri <span className="text-agri-600">Nexxa</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-agri-500">
                Shop • Share • Earn
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-agri-50 text-agri-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-agri-700"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden lg:flex flex-1 max-w-xs items-center relative"
          >
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search seeds, fertilizers..."
              className="w-full rounded-full border border-slate-200 bg-slate-50/80 py-2 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-agri-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-agri-500/15"
            />
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Become Agent CTA for logged-in customers */}
            {user && !user.agent && !["ADMIN", "SUPER_ADMIN"].includes(user.role) && (
              <button
                onClick={() => setAgentModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Become an Agent
              </button>
            )}

            {/* Web3 Wallet Connect Pill */}
            {account ? (
              <button
                onClick={disconnectWallet}
                title="Click to disconnect Web3 wallet"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-agri-200 bg-agri-50 px-3 py-1.5 text-xs font-semibold text-agri-800 hover:bg-agri-100 transition"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <Wallet className="h-3.5 w-3.5 text-agri-600" />
                <span>{shortenAddress(account)}</span>
                {isDemoWallet && (
                  <span className="rounded bg-agri-200/70 px-1 text-[10px] font-bold text-agri-900">
                    DEMO
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={connectWallet}
                disabled={connecting}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-agri-300 hover:bg-agri-50 hover:text-agri-800 transition"
              >
                <Wallet className="h-3.5 w-3.5 text-agri-600" />
                {connecting ? "Connecting..." : "Connect Web3"}
              </button>
            )}

            {/* Cart Button */}
            <Link
              href="/cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-agri-300 hover:text-agri-700 transition"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-agri-600 px-1 text-[11px] font-bold text-white shadow">
                  {count}
                </span>
              )}
            </Link>

            {/* User Menu or Login */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:border-agri-300 transition"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-agri-100 text-xs font-bold text-agri-800">
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="hidden md:inline max-w-[100px] truncate">{user.name.split(" ")[0]}</span>
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl z-50"
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <div className="border-b border-slate-100 px-3 py-2 mb-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email || user.mobile}</p>
                      <span className="mt-1 inline-block rounded-full bg-agri-50 px-2 py-0.5 text-[10px] font-bold uppercase text-agri-700">
                        {user.role.replace("_", " ")}
                      </span>
                    </div>

                    {user.agent ? (
                      <Link
                        href="/agent/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-agri-50 hover:text-agri-800"
                      >
                        <LayoutDashboard className="h-4 w-4 text-agri-600" />
                        Agent Dashboard
                      </Link>
                    ) : (
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          setAgentModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50"
                      >
                        <Sparkles className="h-4 w-4 text-amber-600" />
                        Become an Agent (1-Click)
                      </button>
                    )}

                    <Link
                      href="/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-agri-50 hover:text-agri-800"
                    >
                      <Package className="h-4 w-4 text-agri-600" />
                      My Orders
                    </Link>

                    {["ADMIN", "SUPER_ADMIN"].includes(user.role) && (
                      <Link
                        href="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-agri-50 hover:text-agri-800"
                      >
                        <ShieldCheck className="h-4 w-4 text-agri-600" />
                        Admin Panel
                      </Link>
                    )}

                    <button
                      onClick={async () => {
                        setUserMenuOpen(false);
                        await logout();
                        router.push("/");
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="agri-btn-primary !px-4 !py-2 !rounded-xl"
              >
                <User className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-2">
            <form onSubmit={handleSearch} className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search agricultural products..."
                className="agri-input !pl-9"
              />
            </form>
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-agri-50"
                >
                  {link.label}
                </Link>
              ))}
              <button
                onClick={account ? disconnectWallet : connectWallet}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-agri-700 hover:bg-agri-50"
              >
                <Wallet className="h-4 w-4" />
                {account ? `Web3: ${shortenAddress(account)} (Disconnect)` : "Connect Web3 Wallet"}
              </button>
            </div>
          </div>
        )}
      </header>

      <BecomeAgentModal
        open={agentModalOpen}
        onClose={() => setAgentModalOpen(false)}
      />
    </>
  );
}

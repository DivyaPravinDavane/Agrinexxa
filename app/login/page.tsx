"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Leaf, ArrowRight, ShieldCheck, Users, User } from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { useAuth } from "@/components/providers/AuthProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const { refreshUser } = useAuth();

  const [identifier, setIdentifier] = useState("divya@gmail.com");
  const [password, setPassword] = useState("agent123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const doLogin = async (id: string, pw: string, defaultRedirect: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: id, password: pw }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message || "Invalid credentials");
        return;
      }
      await refreshUser();
      if (nextUrl) {
        router.push(nextUrl);
      } else if (["ADMIN", "SUPER_ADMIN"].includes(data.user.role)) {
        router.push("/admin");
      } else if (data.user.agent) {
        router.push("/agent/dashboard");
      } else {
        router.push(defaultRedirect);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doLogin(identifier, password, "/");
  };

  return (
    <div className="mx-auto max-w-md w-full px-4 py-12">
      <div className="agri-card p-7 sm:p-8">
        <div className="text-center mb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-sm mb-3">
            <Leaf className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Welcome Back</h1>
          <p className="text-sm text-slate-500 mt-1">Sign in to your Agri Nexxa account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Email or Mobile Number
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="divya@gmail.com or 9823456789"
              className="agri-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="agri-input"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="w-full agri-btn-primary !py-3">
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Instant Demo Accounts */}
        <div className="mt-6 pt-6 border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-3">
            One-Click Demo Logins
          </p>
          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => doLogin("divya@gmail.com", "agent123", "/agent/dashboard")}
              className="flex items-center justify-between rounded-xl border border-agri-200 bg-agri-50/60 px-3.5 py-2.5 text-xs font-bold text-agri-900 hover:bg-agri-100 transition"
            >
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-agri-600" />
                Top Agent (Divya Davane)
              </span>
              <span className="font-mono text-[10px] text-agri-700">AGR-DIVYA</span>
            </button>
            <button
              type="button"
              onClick={() => doLogin("admin@agrinexxa.in", "admin123", "/admin")}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 transition"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-agri-700" />
                Super Admin (Sneha Kulkarni)
              </span>
              <span className="text-[10px] text-slate-500">Admin Panel</span>
            </button>
            <button
              type="button"
              onClick={() => doLogin("farmer@agrinexxa.in", "agent123", "/")}
              className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition"
            >
              <span className="flex items-center gap-2">
                <User className="h-4 w-4 text-amber-600" />
                Customer (Test 1-Click Agent Upgrade)
              </span>
              <span className="text-[10px] text-amber-700">Customer</span>
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          New to Agri Nexxa?{" "}
          <Link href="/register" className="font-bold text-agri-700 hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

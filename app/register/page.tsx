"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Leaf, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { useAuth } from "@/components/providers/AuthProvider";
import { useWeb3 } from "@/components/providers/Web3Provider";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refFromUrl = searchParams.get("ref") || "";
  const { refreshUser } = useAuth();
  const { account } = useWeb3();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState(refFromUrl);
  const [referrerName, setReferrerName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = referralCode ? `?code=${encodeURIComponent(referralCode)}` : "";
    fetch(`/api/referral/lookup${q}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.referrer) {
          setReferrerName(d.referrer.name);
          if (!referralCode && d.code) setReferralCode(d.code);
        } else {
          setReferrerName(null);
        }
      })
      .catch(() => {});
  }, [referralCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mobile,
          email,
          password,
          referralCode: referralCode.trim() || undefined,
          walletAddress: account || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message || "Registration failed.");
        return;
      }
      await refreshUser();
      router.push("/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md w-full px-4 py-10">
      <div className="agri-card p-7 sm:p-8">
        <div className="text-center mb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-sm mb-3">
            <Leaf className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Create Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Shop agri products & upgrade to Agent in 1 click
          </p>
        </div>

        {referrerName && (
          <div className="mb-5 flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              Referred by <strong className="font-extrabold">{referrerName}</strong> ({referralCode})
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ramesh Patil"
              className="agri-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="9876543210"
              className="agri-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ramesh@example.com"
              className="agri-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="agri-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-agri-600" />
              Referral Code (Optional)
            </label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder="e.g. AGR-DIVYA"
              className="agri-input font-mono uppercase"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="w-full agri-btn-primary !py-3">
            {loading ? "Creating Account..." : "Create Account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-agri-700 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}

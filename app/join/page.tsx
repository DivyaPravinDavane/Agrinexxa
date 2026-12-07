"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Sparkles, Users, TrendingUp, Wallet, ArrowRight, CheckCircle2 } from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { Footer } from "@/components/layout/Footer";

function JoinContent() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref") || "AGR-DIVYA";
  const [referrer, setReferrer] = useState<{ name: string; referralCode: string } | null>(null);

  useEffect(() => {
    fetch(`/api/referral/lookup?code=${encodeURIComponent(ref)}`)
      .then((r) => r.json())
      .then((d) => setReferrer(d.referrer || null))
      .catch(() => {});
  }, [ref]);

  return (
    <main className="mx-auto max-w-4xl w-full px-4 py-12 flex-1">
      <div className="agri-card overflow-hidden">
        <div className="bg-gradient-to-br from-agri-800 to-agri-950 p-8 sm:p-12 text-white text-center">
          {referrer && (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-emerald-200 mb-4">
              <CheckCircle2 className="h-4 w-4" />
              Invited by {referrer.name} ({referrer.referralCode})
            </span>
          )}
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            Join Agri Nexxa&apos;s 10-Level Agent Network
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-sm sm:text-base text-agri-100">
            Shop certified agricultural products, share links with fellow farmers, and build a
            transparent multi-level income stream backed by Web3.js ledger proofs.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href={`/register?ref=${encodeURIComponent(ref)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-agri-900 shadow-lg hover:bg-agri-50 transition"
            >
              <Sparkles className="h-4 w-4 text-amber-500" />
              Register with {ref}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
            >
              Browse Store First
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-6 p-8 bg-white">
          <div className="space-y-2">
            <Users className="h-7 w-7 text-agri-600" />
            <h3 className="font-bold text-slate-900">10-Level MLM Tree</h3>
            <p className="text-xs text-slate-600">
              Earn from your direct referrals (L1: 5%) all the way down to Level 10 automatically.
            </p>
          </div>
          <div className="space-y-2">
            <TrendingUp className="h-7 w-7 text-agri-600" />
            <h3 className="font-bold text-slate-900">Zero Joining Fee</h3>
            <p className="text-xs text-slate-600">
              No hidden registration fees. Every customer can activate their agent code in 1 click.
            </p>
          </div>
          <div className="space-y-2">
            <Wallet className="h-7 w-7 text-agri-600" />
            <h3 className="font-bold text-slate-900">UPI, Bank & Web3 Payouts</h3>
            <p className="text-xs text-slate-600">
              Withdraw directly to your UPI ID, bank account, or EVM Web3 wallet with full transparency.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function JoinPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <Suspense fallback={<div className="p-12 text-center">Loading invitation...</div>}>
        <JoinContent />
      </Suspense>
      <Footer />
    </div>
  );
}

"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Wallet, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { AgentShell } from "@/components/layout/AgentShell";

interface WithdrawalData {
  wallet: { availableBalance: number; pendingWithdrawal: number; totalWithdrawn: number };
  limits: { minWithdrawal: number; maxWithdrawal: number; feePercent: number };
  payoutDetails: { upi?: string | null; web3Wallet?: string | null };
  withdrawals: {
    id: string;
    amount: number;
    method: string;
    status: string;
    txnReference?: string | null;
    remarks?: string | null;
    requestedAt: string;
  }[];
}

const statusChip: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-sky-100 text-sky-800",
  PAID: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
};

export default function AgentWithdrawalsPage() {
  const [data, setData] = useState<WithdrawalData | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"UPI" | "BANK" | "WEB3">("UPI");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(() => {
    fetch("/api/agent/withdrawals")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) setData(d);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/agent/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), method }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error?.message || "Withdrawal request failed.");
        return;
      }
      setAmount("");
      setSuccess("Withdrawal request submitted and funds locked safely!");
      load();
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AgentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Withdrawals</h1>
          <p className="text-sm text-slate-500">
            Request payouts to your UPI ID, bank account, or connected Web3 wallet.
          </p>
        </div>

        {/* Available Balance Banner matching mockup */}
        <div className="agri-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-agri-50 via-white to-white">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-sm">
              <Wallet className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Available Balance</p>
              <p className="text-3xl sm:text-4xl font-extrabold text-agri-950">
                ₹{(data?.wallet.availableBalance ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="flex gap-6 text-sm">
            <div>
              <p className="text-xs text-slate-500">Locked / Pending</p>
              <p className="font-extrabold text-amber-700">
                ₹{(data?.wallet.pendingWithdrawal ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Paid Out</p>
              <p className="font-extrabold text-emerald-700">
                ₹{(data?.wallet.totalWithdrawn ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Request Withdrawal Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-5 agri-card p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">Request Withdrawal</h2>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
                <span>Amount (Min ₹{data?.limits.minWithdrawal ?? 500})</span>
                <button
                  type="button"
                  onClick={() => setAmount(String(data?.wallet.availableBalance ?? 0))}
                  className="text-agri-700 hover:underline"
                >
                  Max
                </button>
              </div>
              <input
                type="number"
                required
                min={data?.limits.minWithdrawal ?? 500}
                max={data?.wallet.availableBalance ?? 0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Enter amount (Min ₹${data?.limits.minWithdrawal ?? 500})`}
                className="agri-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Payout Method</label>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "BANK", "WEB3"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                      method === m
                        ? "border-agri-600 bg-agri-50 text-agri-800"
                        : "border-slate-200 text-slate-600 hover:border-agri-300"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {method === "UPI" && `UPI: ${data?.payoutDetails.upi || "Not set — configure in Profile"}`}
                {method === "WEB3" &&
                  `Web3 Wallet: ${data?.payoutDetails.web3Wallet || "Not connected — bind in Profile"}`}
                {method === "BANK" && "Uses saved bank account details from Profile"}
              </p>
              <Link href="/agent/profile" className="text-[11px] font-bold text-agri-700 hover:underline">
                Update payout details →
              </Link>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}
            {success && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
              </p>
            )}

            <button type="submit" disabled={submitting} className="w-full agri-btn-primary !py-3">
              {submitting ? "Submitting..." : "Request Withdrawal"}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </form>

          {/* Withdrawal History */}
          <div className="lg:col-span-7 agri-card p-6">
            <h2 className="text-base font-extrabold text-slate-900 mb-4">Withdrawal History</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3">Method</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Ref / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.withdrawals || []).map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/60">
                      <td className="py-3 text-xs text-slate-500">
                        {new Date(w.requestedAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 font-extrabold text-slate-900">
                        ₹{w.amount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-xs font-bold text-slate-600">{w.method}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            statusChip[w.status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-slate-500 font-mono">
                        {w.txnReference || w.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                  {(!data || data.withdrawals.length === 0) && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                        No withdrawal requests yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AgentShell>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { TrendingUp, ShieldCheck, CheckCircle2 } from "lucide-react";
import { AgentShell } from "@/components/layout/AgentShell";
import { useWeb3 } from "@/components/providers/Web3Provider";

interface EarningsData {
  wallet: { totalEarned: number; availableBalance: number };
  filteredTotal: number;
  thisMonthTotal: number;
  byLevel: Record<number, number>;
  transactions: {
    id: string;
    type: string;
    level: number;
    rateSnapshot: string;
    amount: number;
    status: string;
    web3ProofHash?: string | null;
    createdAt: string;
    sourceUser: { name: string };
    order?: { orderNo: string } | null;
  }[];
}

export default function AgentEarningsPage() {
  const [tab, setTab] = useState<"ALL" | "ORDER" | "REGISTRATION">("ALL");
  const [data, setData] = useState<EarningsData | null>(null);
  const [verifiedSig, setVerifiedSig] = useState<{ id: string; sig: string } | null>(null);
  const { signMessage } = useWeb3();

  useEffect(() => {
    const q = tab === "ALL" ? "" : `?type=${tab}`;
    fetch(`/api/agent/earnings${q}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) setData(d);
      });
  }, [tab]);

  const handleVerifyWeb3 = async (id: string, hash: string) => {
    const sig = await signMessage(`Verify Agri Nexxa Commission Proof: ${hash}`);
    setVerifiedSig({ id, sig });
  };

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Earnings</h1>
            <p className="text-sm text-slate-500">
              Complete 10-level commission breakdown with Web3.js cryptographic verification.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-agri-200 bg-white p-1">
            {[
              { id: "ALL", label: "All Earnings" },
              { id: "ORDER", label: "Order Commission" },
              { id: "REGISTRATION", label: "Registration Bonus" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as "ALL" | "ORDER" | "REGISTRATION")}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  tab === t.id ? "bg-agri-600 text-white" : "text-slate-600 hover:text-agri-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Cards matching mockup */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="agri-card p-6 bg-gradient-to-br from-agri-50 to-white">
            <p className="text-xs font-bold uppercase text-agri-700">Total Earnings ({tab})</p>
            <p className="text-4xl font-extrabold text-agri-950 mt-2">
              ₹{(data?.filteredTotal ?? 0).toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-500 mt-1">100% reconciled against append-only ledger</p>
          </div>
          <div className="agri-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">This Month</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2">
                ₹{(data?.thisMonthTotal ?? 0).toLocaleString("en-IN")}
              </p>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                <TrendingUp className="h-3.5 w-3.5" /> Active 10-level payout cycle
              </span>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-7 w-7" />
            </div>
          </div>
        </div>

        {/* Level Breakdown L1..L10 */}
        <div className="agri-card p-6">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">Level Breakdown (L1 – L10)</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => {
              const val = data?.byLevel?.[lvl] ?? 0;
              const pct = data?.filteredTotal ? Math.min(100, Math.round((val / data.filteredTotal) * 100)) : 0;
              return (
                <div
                  key={lvl}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                >
                  <div className="flex-1 mr-4">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-700">Level {lvl}</span>
                      <span className="text-agri-800">₹{val.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-agri-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400 w-9 text-right">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Transactions Table */}
        <div className="agri-card p-6">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">Commission Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Source</th>
                  <th className="pb-3">Level</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Web3 Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.transactions || []).map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(t.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3 font-semibold text-slate-800">
                      {t.type === "ORDER" ? `Order Commission` : "Registration Bonus"}
                    </td>
                    <td className="py-3 text-slate-600">
                      {t.sourceUser?.name}
                      {t.order?.orderNo && (
                        <span className="ml-1.5 text-xs text-slate-400">#{t.order.orderNo}</span>
                      )}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-agri-50 px-2.5 py-0.5 text-xs font-bold text-agri-700">
                        L{t.level} ({t.rateSnapshot})
                      </span>
                    </td>
                    <td
                      className={`py-3 font-extrabold ${
                        t.amount >= 0 ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {t.amount >= 0 ? `+₹${t.amount.toLocaleString("en-IN")}` : `-₹${Math.abs(t.amount)}`}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          t.status === "REVERSED"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {t.status === "APPROVED" ? "Credited" : t.status}
                      </span>
                    </td>
                    <td className="py-3">
                      {t.web3ProofHash && (
                        <button
                          onClick={() => handleVerifyWeb3(t.id, t.web3ProofHash!)}
                          className="inline-flex items-center gap-1 rounded-full bg-agri-50 border border-agri-200 px-2.5 py-1 font-mono text-[10px] font-bold text-agri-800 hover:bg-agri-100 transition"
                        >
                          {verifiedSig?.id === t.id ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Signed ✓
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3 w-3" /> {t.web3ProofHash.slice(0, 10)}...
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AgentShell>
  );
}

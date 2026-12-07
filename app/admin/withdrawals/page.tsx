"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Download, CheckCircle2, XCircle, Wallet } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { useWeb3 } from "@/components/providers/Web3Provider";
import { inrToEth } from "@/lib/web3";

interface AdminWithdrawal {
  id: string;
  amount: number;
  netAmount: number;
  method: string;
  status: string;
  txnReference?: string | null;
  remarks?: string | null;
  requestedAt: string;
  payoutSnapshot: { upi?: string; web3Wallet?: string };
  agent: {
    referralCode: string;
    user: { name: string; mobile: string; email?: string | null };
  };
}

const statusChip: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-sky-100 text-sky-800",
  PAID: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
};

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawal[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [toast, setToast] = useState("");
  const { sendDemoOrLivePayment } = useWeb3();

  const load = useCallback(() => {
    fetch("/api/admin/withdrawals")
      .then((r) => r.json())
      .then((d) => setWithdrawals(d.withdrawals || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (
    w: AdminWithdrawal,
    status: "APPROVED" | "PAID" | "REJECTED"
  ) => {
    setToast("");
    let txnReference = "";
    let remarks = "";

    if (status === "PAID") {
      if (w.method === "WEB3" && w.payoutSnapshot?.web3Wallet) {
        txnReference = await sendDemoOrLivePayment(
          w.payoutSnapshot.web3Wallet,
          inrToEth(w.netAmount)
        );
        remarks = "Paid on-chain via Web3.js";
      } else {
        txnReference = `UTR${Date.now().toString().slice(-10)}`;
        remarks = `Paid via ${w.method}`;
      }
    } else if (status === "REJECTED") {
      remarks = "Rejected by admin — funds released to available wallet balance";
    }

    const res = await fetch("/api/admin/withdrawals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        withdrawalId: w.id,
        status,
        txnReference,
        remarks,
      }),
    });
    if (res.ok) {
      setToast(`Withdrawal marked ${status}${txnReference ? ` (Ref: ${txnReference.slice(0, 14)}...)` : ""}.`);
      load();
    }
  };

  // PRD WD-06: CSV export of payout batch
  const exportCsv = () => {
    const headers = ["ID", "Agent", "Mobile", "Amount", "Method", "UPI/Wallet", "Status", "Ref"];
    const rows = withdrawals.map((w) => [
      w.id,
      w.agent.user.name,
      w.agent.user.mobile,
      w.netAmount,
      w.method,
      w.method === "WEB3" ? w.payoutSnapshot?.web3Wallet || "" : w.payoutSnapshot?.upi || "",
      w.status,
      w.txnReference || "",
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agrinexxa-withdrawals-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visible =
    filter === "ALL" ? withdrawals : withdrawals.filter((w) => w.status === filter);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Withdrawal Requests
            </h1>
            <p className="text-sm text-slate-500">
              Review agent payouts, disburse via UPI/Bank or Web3.js, or reject to release locked funds.
            </p>
          </div>
          <button onClick={exportCsv} className="agri-btn-outline">
            <Download className="h-4 w-4" /> Export Payout CSV
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {["ALL", "PENDING", "APPROVED", "PAID", "REJECTED"].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filter === st
                  ? "bg-agri-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-agri-300"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {toast && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            {toast}
          </div>
        )}

        <div className="agri-card p-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                <th className="pb-3">Agent</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Method & Destination</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Ref</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50/60">
                  <td className="py-3">
                    <p className="font-bold text-slate-900">{w.agent.user.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{w.agent.referralCode}</p>
                  </td>
                  <td className="py-3 font-extrabold text-slate-900">
                    ₹{w.amount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 text-xs">
                    <span className="font-bold text-agri-800">{w.method}</span>
                    <p className="font-mono text-slate-500 truncate max-w-[180px]">
                      {w.method === "WEB3"
                        ? w.payoutSnapshot?.web3Wallet || "No wallet"
                        : w.payoutSnapshot?.upi || "Bank"}
                    </p>
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        statusChip[w.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {w.status}
                    </span>
                  </td>
                  <td className="py-3 font-mono text-xs text-slate-500 max-w-[140px] truncate">
                    {w.txnReference || "—"}
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    {["PENDING", "APPROVED"].includes(w.status) && (
                      <>
                        {w.status === "PENDING" && (
                          <button
                            onClick={() => handleAction(w, "APPROVED")}
                            className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          onClick={() => handleAction(w, "PAID")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          {w.method === "WEB3" ? <Wallet className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          {w.method === "WEB3" ? "Pay via Web3" : "Mark Paid"}
                        </button>
                        <button
                          onClick={() => handleAction(w, "REJECTED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

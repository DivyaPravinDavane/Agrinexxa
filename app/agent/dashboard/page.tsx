"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Wallet,
  Trophy,
  Users,
  Clock,
  Copy,
  Check,
  MessageCircle,
  Send,
  Link2,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AgentShell } from "@/components/layout/AgentShell";

interface DashboardData {
  agent: { referralCode: string; status: string };
  wallet: {
    availableBalance: number;
    totalEarned: number;
    pendingWithdrawal: number;
    pendingCommission: number;
  };
  downlines: { total: number; counts: Record<number, number> };
  clicksCount: number;
  chartData: { month: string; earned: number; cumulative: number }[];
  recentCommissions: {
    id: string;
    type: string;
    level: number;
    amount: number;
    rateSnapshot: string;
    status: string;
    web3ProofHash?: string | null;
    createdAt: string;
    sourceUser: { name: string };
    order?: { orderNo: string } | null;
  }[];
}

export default function AgentDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/agent/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) setData(d);
      });
  }, []);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const refUrl = `${origin}/join?ref=${data?.agent?.referralCode || ""}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(refUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const stats = [
    {
      label: "Wallet Balance",
      value: `₹${(data?.wallet.availableBalance ?? 0).toLocaleString("en-IN")}`,
      icon: Wallet,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total Earnings",
      value: `₹${(data?.wallet.totalEarned ?? 0).toLocaleString("en-IN")}`,
      icon: Trophy,
      color: "bg-agri-50 text-agri-700",
    },
    {
      label: "Total Downline",
      value: String(data?.downlines.total ?? 0),
      icon: Users,
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "Pending Withdrawal",
      value: `₹${(data?.wallet.pendingWithdrawal ?? 0).toLocaleString("en-IN")}`,
      icon: Clock,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Agent Dashboard</h1>
            <p className="text-sm text-slate-500">
              Monitor your 10-level MLM earnings, downline growth, and Web3-verified commissions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/agent/withdrawals" className="agri-btn-primary">
              Withdraw Earnings
            </Link>
          </div>
        </div>

        {/* Stat Cards matching mockup */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, idx) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="agri-card p-5 flex items-center gap-4"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${s.color}`}>
                <s.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">{s.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{s.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Chart + Referral Link Row matching mockup */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 agri-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Earnings Overview</h2>
                <p className="text-xs text-slate-500">Cumulative commission growth (Last 6 Months)</p>
              </div>
              <span className="rounded-full bg-agri-50 px-3 py-1 text-xs font-bold text-agri-700">
                10-Level Active
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.chartData || []}>
                  <defs>
                    <linearGradient id="agriFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#247245" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#247245" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748B" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: number) => [`₹${val.toLocaleString("en-IN")}`, "Cumulative Earnings"]}
                    contentStyle={{ borderRadius: 12, borderColor: "#D1E7D8", fontSize: 12 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    stroke="#247245"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#agriFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Your Referral Link Card */}
          <div className="lg:col-span-5 agri-card p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Your Referral Link</h2>
              <p className="text-xs text-slate-500 mt-1">
                Share this link to recruit agents & customers into your Level 1 downline.
              </p>

              <div className="mt-4 flex items-center gap-2">
                <input
                  readOnly
                  value={refUrl}
                  className="agri-input !bg-slate-50 font-mono text-xs"
                />
                <button onClick={copyLink} className="agri-btn-primary shrink-0 !px-4">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="mt-5">
                <p className="text-xs font-bold text-slate-600 mb-2.5">Share via</p>
                <div className="flex items-center gap-3">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Join Agri Nexxa using my link and start earning: ${refUrl}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm hover:opacity-90 transition"
                    title="Share on WhatsApp"
                  >
                    <MessageCircle className="h-5 w-5" />
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(refUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#229ED9] text-white shadow-sm hover:opacity-90 transition"
                    title="Share on Telegram"
                  >
                    <Send className="h-5 w-5" />
                  </a>
                  <button
                    onClick={copyLink}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-agri-100 hover:text-agri-800 transition"
                    title="Copy Direct Link"
                  >
                    <Link2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-agri-50/80 border border-agri-100 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-agri-800">Level 1 Directs</p>
                <p className="text-lg font-extrabold text-agri-950">
                  {data?.downlines.counts?.[1] ?? 0} Members
                </p>
              </div>
              <Link
                href="/agent/network"
                className="inline-flex items-center gap-1 text-xs font-bold text-agri-700 hover:underline"
              >
                Explore Tree <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Commissions Table */}
        <div className="agri-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-slate-900">Recent Commissions</h2>
            <Link href="/agent/earnings" className="text-xs font-bold text-agri-700 hover:underline">
              View All Earnings →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Type</th>
                  <th className="pb-3">From Member</th>
                  <th className="pb-3">Level</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Web3 Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentCommissions || []).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3 font-semibold text-slate-800">
                      {c.type === "ORDER" ? `Order (${c.order?.orderNo || "Verified"})` : "Registration Bonus"}
                    </td>
                    <td className="py-3 text-slate-600">{c.sourceUser?.name}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-agri-50 px-2.5 py-0.5 text-xs font-bold text-agri-700">
                        L{c.level} ({c.rateSnapshot})
                      </span>
                    </td>
                    <td className="py-3 font-extrabold text-emerald-700">
                      {c.amount >= 0 ? `+₹${c.amount.toLocaleString("en-IN")}` : `-₹${Math.abs(c.amount)}`}
                    </td>
                    <td className="py-3">
                      {c.web3ProofHash ? (
                        <span
                          title={c.web3ProofHash}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {c.web3ProofHash.slice(0, 10)}...
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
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

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  ShoppingCart,
  IndianRupee,
  Wallet,
  Sliders,
  FileText,
  ArrowRight,
  Clock,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";

interface AdminOverview {
  stats: {
    totalAgents: number;
    totalOrders: number;
    totalRevenue: number;
    totalCommissions: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmount: number;
  };
  recentOrders: {
    id: string;
    orderNo: string;
    total: number;
    status: string;
    createdAt: string;
    user: { name: string; mobile: string };
  }[];
  auditLogs: {
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor: { name: string };
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) setData(d);
      });
  }, []);

  const kpis = [
    {
      label: "Total Agents",
      value: String(data?.stats.totalAgents ?? 0),
      icon: Users,
      color: "bg-agri-50 text-agri-700",
    },
    {
      label: "Total Orders",
      value: String(data?.stats.totalOrders ?? 0),
      icon: ShoppingCart,
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "Gross Order Revenue",
      value: `₹${(data?.stats.totalRevenue ?? 0).toLocaleString("en-IN")}`,
      icon: IndianRupee,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Pending Withdrawals",
      value: `₹${(data?.stats.pendingWithdrawalsAmount ?? 0).toLocaleString("en-IN")} (${
        data?.stats.pendingWithdrawalsCount ?? 0
      })`,
      icon: Wallet,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  const quickActions = [
    { href: "/admin/agents", title: "Manage Agents", desc: "Inspect downlines & suspend/activate", icon: Users },
    { href: "/admin/orders", title: "Manage Orders", desc: "Update statuses & trigger MLM payouts", icon: ShoppingCart },
    { href: "/admin/commissions", title: "Commission Rules", desc: "Configure 10-level order & signup rates", icon: Sliders },
    { href: "/admin/withdrawals", title: "Process Withdrawals", desc: "Approve, pay via UPI/Web3, or reject", icon: Wallet },
  ];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Real-time overview of Agri Nexxa&apos;s multi-level network, orders, and payouts.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} className="agri-card p-5 flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${k.color}`}>
                <k.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">{k.label}</p>
                <p className="text-xl font-extrabold text-slate-900 mt-0.5">{k.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions matching mockup */}
        <div>
          <h2 className="text-base font-extrabold text-slate-900 mb-3">Quick Actions</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((q) => (
              <Link
                key={q.href}
                href={q.href}
                className="agri-card p-5 group hover:border-agri-300 hover:shadow-card transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-50 text-agri-700 mb-3 group-hover:bg-agri-600 group-hover:text-white transition">
                    <q.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">{q.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{q.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-agri-700">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Orders */}
          <div className="lg:col-span-7 agri-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-slate-900">Recent Orders</h2>
              <Link href="/admin/orders" className="text-xs font-bold text-agri-700 hover:underline">
                Manage All →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentOrders || []).map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-bold text-slate-900">
                      #{o.orderNo} — <span className="font-medium text-slate-600">{o.user.name}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(o.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-slate-900">₹{o.total.toLocaleString("en-IN")}</p>
                    <span className="text-[11px] font-bold text-agri-700">{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Immutable Audit Log */}
          <div className="lg:col-span-5 agri-card p-6">
            <h2 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="h-4 w-4 text-agri-600" />
              Immutable Audit Log
            </h2>
            <div className="space-y-3">
              {(data?.auditLogs || []).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs"
                >
                  <p className="font-bold text-slate-800">{log.action.replace(/_/g, " ")}</p>
                  <p className="text-slate-500 mt-0.5 flex items-center justify-between">
                    <span>By {log.actor.name}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {new Date(log.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";

interface AdminOrder {
  id: string;
  orderNo: string;
  status: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  user: { name: string; mobile: string };
  items: { id: string; qty: number; product: { name: string } }[];
  _count: { commissions: number };
}

const statuses = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [toast, setToast] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/admin/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (orderId: string, status: string) => {
    setBusyId(orderId);
    setToast("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      });
      const d = await res.json();
      if (res.ok) {
        const c = d.commissionResult;
        if (c?.created) {
          setToast(`Order updated to ${status}. Credited ${c.created} multi-level commission(s)!`);
        } else if (c?.reversed) {
          setToast(`Order updated to ${status}. Reversed ${c.reversed} commission(s) automatically.`);
        } else {
          setToast(`Order updated to ${status}.`);
        }
        load();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Orders & Commission Triggers
            </h1>
            <p className="text-sm text-slate-500">
              Marking an order <strong>DELIVERED</strong> fires the 10-level MLM commission engine;{" "}
              <strong>CANCELLED/REFUNDED</strong> auto-reverses credited commissions.
            </p>
          </div>
          <button onClick={load} className="agri-btn-outline !px-3.5">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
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
                <th className="pb-3">Order #</th>
                <th className="pb-3">Customer</th>
                <th className="pb-3">Items</th>
                <th className="pb-3">Total</th>
                <th className="pb-3">Payment</th>
                <th className="pb-3">MLM Rows</th>
                <th className="pb-3">Status (Trigger)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60">
                  <td className="py-3 font-extrabold text-slate-900">#{o.orderNo}</td>
                  <td className="py-3">
                    <p className="font-semibold text-slate-800">{o.user.name}</p>
                    <p className="text-xs text-slate-400">{o.user.mobile}</p>
                  </td>
                  <td className="py-3 text-xs text-slate-600 max-w-[200px] truncate">
                    {o.items.map((i) => `${i.product.name} ×${i.qty}`).join(", ")}
                  </td>
                  <td className="py-3 font-extrabold text-slate-900">
                    ₹{o.total.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 text-xs font-bold text-slate-600">
                    {o.paymentMethod} ({o.paymentStatus})
                  </td>
                  <td className="py-3">
                    <span className="rounded-full bg-agri-50 px-2.5 py-0.5 text-xs font-bold text-agri-700">
                      {o._count.commissions} entries
                    </span>
                  </td>
                  <td className="py-3">
                    <select
                      disabled={busyId === o.id}
                      value={o.status}
                      onChange={(e) => updateStatus(o.id, e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-agri-500 focus:outline-none"
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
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

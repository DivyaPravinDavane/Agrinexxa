"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, CheckCircle2, Truck, Clock, XCircle, Wallet } from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/components/providers/AuthProvider";

interface OrderItem {
  id: string;
  qty: number;
  price: number;
  product: { name: string; slug: string; images: string[] };
}

interface Order {
  id: string;
  orderNo: string;
  status: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  web3TxHash?: string | null;
  createdAt: string;
  items: OrderItem[];
}

const statusStyles: Record<string, string> = {
  DELIVERED: "bg-emerald-100 text-emerald-800",
  SHIPPED: "bg-sky-100 text-sky-800",
  CONFIRMED: "bg-indigo-100 text-indigo-800",
  PLACED: "bg-amber-100 text-amber-800",
  CANCELLED: "bg-rose-100 text-rose-800",
  REFUNDED: "bg-slate-200 text-slate-700",
};

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      <main className="mx-auto max-w-5xl w-full px-4 py-8 sm:px-6 lg:px-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Orders</h1>
            <p className="text-sm text-slate-500">Track delivery status and payment receipts</p>
          </div>
          <Link href="/products" className="agri-btn-outline">
            Shop More
          </Link>
        </div>

        {authLoading || loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="agri-card h-28 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : !user ? (
          <div className="agri-card p-10 text-center space-y-4">
            <Package className="h-12 w-12 text-agri-300 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Sign in to view your orders</h2>
            <Link href="/login?next=/orders" className="agri-btn-primary">
              Sign In
            </Link>
          </div>
        ) : orders.length === 0 ? (
          <div className="agri-card p-10 text-center space-y-4">
            <Package className="h-12 w-12 text-agri-300 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">No orders yet</h2>
            <Link href="/products" className="agri-btn-primary">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const firstImg = order.items?.[0]?.product?.images?.[0] || "/images/organic-fertilizer.svg";
              const totalItems = order.items.reduce((s, i) => s + i.qty, 0);
              return (
                <div key={order.id} className="agri-card p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={firstImg}
                        alt=""
                        className="h-16 w-16 rounded-xl bg-agri-50 object-contain p-1.5 border border-agri-100"
                      />
                      <div>
                        <p className="text-base font-extrabold text-slate-900">Order #{order.orderNo}</p>
                        <p className="text-sm font-bold text-agri-700">
                          ₹{order.total.toLocaleString("en-IN")}{" "}
                          <span className="font-normal text-slate-500">
                            • {totalItems} {totalItems === 1 ? "item" : "items"} • {order.paymentMethod}
                          </span>
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                          statusStyles[order.status] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {order.status === "DELIVERED" && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {order.status === "SHIPPED" && <Truck className="h-3.5 w-3.5" />}
                        {order.status === "PLACED" && <Clock className="h-3.5 w-3.5" />}
                        {order.status === "CANCELLED" && <XCircle className="h-3.5 w-3.5" />}
                        {order.status}
                      </span>
                    </div>
                  </div>

                  {/* Items Summary */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                    {order.items.map((it) => (
                      <span
                        key={it.id}
                        className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {it.product.name} × {it.qty}
                      </span>
                    ))}
                  </div>

                  {order.web3TxHash && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-agri-700 bg-agri-50 rounded-xl px-3 py-2">
                      <Wallet className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-semibold">Web3 Tx:</span>
                      <span className="font-mono truncate">{order.web3TxHash}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trash2,
  Minus,
  Plus,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Wallet,
  CreditCard,
  Banknote,
  CheckCircle2,
} from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { Footer } from "@/components/layout/Footer";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useWeb3 } from "@/components/providers/Web3Provider";
import { inrToEth, shortenAddress } from "@/lib/web3";

export default function CartPage() {
  const router = useRouter();
  const { items, subtotal, updateQty, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const { account, connectWallet, sendDemoOrLivePayment } = useWeb3();

  const [deliveryOption, setDeliveryOption] = useState<"STANDARD" | "EXPRESS">("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "UPI" | "WEB3">("COD");
  const [address, setAddress] = useState({
    name: "",
    mobile: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState<{ orderNo: string; web3TxHash?: string | null } | null>(null);

  useEffect(() => {
    if (user) {
      setAddress({
        name: user.name || "",
        mobile: user.mobile || "",
        addressLine: user.addressLine || "14 Green Valley Apt, Kothrud",
        city: user.city || "Pune",
        state: user.state || "Maharashtra",
        pincode: user.pincode || "411001",
      });
    }
  }, [user]);

  const shipping = deliveryOption === "EXPRESS" ? 99 : 0;
  const total = subtotal + shipping;

  const handleCheckout = async () => {
    if (!user) {
      router.push("/login?next=/cart");
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    setError("");
    try {
      let web3TxHash: string | undefined;
      if (paymentMethod === "WEB3") {
        const wallet = account || (await connectWallet());
        if (!wallet) {
          setError("Please connect your Web3 wallet to pay with crypto.");
          setSubmitting(false);
          return;
        }
        // Treasury address for Agri Nexxa Web3 checkout
        web3TxHash = await sendDemoOrLivePayment(
          "0x90F8bf6A479f320ead074411a4B0e7944Ea8c9C1",
          inrToEth(total)
        );
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
          deliveryOption,
          paymentMethod,
          web3TxHash,
          address,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message || "Failed to place order.");
        return;
      }

      clearCart();
      setOrderSuccess({ orderNo: data.order.orderNo, web3TxHash });
    } catch {
      setError("Checkout failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreNavbar />
        <main className="flex-1 mx-auto max-w-xl w-full px-4 py-16 text-center">
          <div className="agri-card p-8 sm:p-10 space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">Order Placed Successfully!</h1>
            <p className="text-sm text-slate-600">
              Your order <span className="font-bold text-agri-800">#{orderSuccess.orderNo}</span> has been
              received. Multi-level commissions will be automatically credited up your upline chain upon delivery.
            </p>
            {orderSuccess.web3TxHash && (
              <div className="rounded-xl bg-agri-50 border border-agri-100 p-3 text-left">
                <p className="text-[11px] font-bold uppercase text-agri-700">Web3.js Payment Hash</p>
                <p className="font-mono text-xs text-slate-700 break-all mt-1">{orderSuccess.web3TxHash}</p>
              </div>
            )}
            <div className="pt-4 flex flex-wrap justify-center gap-3">
              <Link href="/orders" className="agri-btn-primary">
                View My Orders
              </Link>
              <Link href="/products" className="agri-btn-outline">
                Continue Shopping
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      <main className="mx-auto max-w-6xl w-full px-4 py-8 sm:px-6 lg:px-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Cart & Checkout</h1>
          <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-bold text-agri-700 hover:underline">
            <ArrowLeft className="h-4 w-4" /> Back to Shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="agri-card p-12 text-center space-y-4">
            <ShoppingBag className="h-12 w-12 text-agri-300 mx-auto" />
            <h2 className="text-xl font-bold text-slate-800">Your cart is empty</h2>
            <p className="text-sm text-slate-500">Add organic fertilizers, hybrid seeds, or irrigation kits to get started.</p>
            <Link href="/products" className="agri-btn-primary">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            {/* Left: Cart Items */}
            <div className="lg:col-span-7 agri-card p-6 space-y-5">
              <h2 className="text-lg font-bold text-slate-900">Your Cart ({items.length} items)</h2>
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div key={item.productId} className="py-4 flex items-center gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-20 w-20 rounded-xl bg-agri-50 object-contain p-2 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link href={`/products/${item.slug}`} className="font-bold text-slate-900 hover:text-agri-700 truncate block">
                        {item.name}
                      </Link>
                      <p className="text-sm font-extrabold text-agri-700 mt-0.5">₹{item.price}</p>
                      <div className="mt-2 inline-flex items-center rounded-lg border border-slate-200">
                        <button
                          onClick={() => updateQty(item.productId, item.qty - 1)}
                          className="p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold">{item.qty}</span>
                        <button
                          onClick={() => updateQty(item.productId, item.qty + 1)}
                          className="p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-slate-900">
                        ₹{(item.price * item.qty).toLocaleString("en-IN")}
                      </p>
                      <button
                        onClick={() => removeItem(item.productId)}
                        className="mt-2 text-slate-400 hover:text-rose-600 p-1"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery</span>
                  <span className="font-semibold">{shipping === 0 ? "Free" : `₹${shipping}`}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                  <span>Total Amount</span>
                  <span>₹{total.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

            {/* Right: Shipping, Delivery & Payment */}
            <div className="lg:col-span-5 space-y-5">
              {/* Shipping Address */}
              <div className="agri-card p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Shipping Address</h2>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Full Name"
                    value={address.name}
                    onChange={(e) => setAddress({ ...address, name: e.target.value })}
                    className="agri-input col-span-2"
                  />
                  <input
                    placeholder="Mobile Number"
                    value={address.mobile}
                    onChange={(e) => setAddress({ ...address, mobile: e.target.value })}
                    className="agri-input col-span-2"
                  />
                  <input
                    placeholder="Address Line"
                    value={address.addressLine}
                    onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
                    className="agri-input col-span-2"
                  />
                  <input
                    placeholder="City"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="agri-input"
                  />
                  <input
                    placeholder="State"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="agri-input"
                  />
                  <input
                    placeholder="Pincode"
                    value={address.pincode}
                    onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                    className="agri-input col-span-2"
                  />
                </div>
              </div>

              {/* Delivery Options */}
              <div className="agri-card p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Delivery Options</h2>
                <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 cursor-pointer hover:border-agri-300">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      checked={deliveryOption === "STANDARD"}
                      onChange={() => setDeliveryOption("STANDARD")}
                      className="text-agri-600 focus:ring-agri-500"
                    />
                    <span className="text-sm font-medium text-slate-800">Standard Delivery (3–5 days)</span>
                  </div>
                  <span className="text-sm font-bold text-emerald-700">₹0</span>
                </label>
                <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 cursor-pointer hover:border-agri-300">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      checked={deliveryOption === "EXPRESS"}
                      onChange={() => setDeliveryOption("EXPRESS")}
                      className="text-agri-600 focus:ring-agri-500"
                    />
                    <span className="text-sm font-medium text-slate-800">Express Delivery (1–2 days)</span>
                  </div>
                  <span className="text-sm font-bold text-slate-800">₹99</span>
                </label>
              </div>

              {/* Payment Method (COD, UPI, Web3.js) */}
              <div className="agri-card p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Payment Method</h2>

                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer hover:border-agri-300">
                  <input
                    type="radio"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />
                  <Banknote className="h-4 w-4 text-agri-600" />
                  <span className="text-sm font-semibold text-slate-800">Cash on Delivery (COD)</span>
                </label>

                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer hover:border-agri-300">
                  <input
                    type="radio"
                    checked={paymentMethod === "UPI"}
                    onChange={() => setPaymentMethod("UPI")}
                  />
                  <CreditCard className="h-4 w-4 text-agri-600" />
                  <span className="text-sm font-semibold text-slate-800">UPI / Online Payment</span>
                </label>

                <label className="flex items-start gap-3 rounded-xl border border-agri-200 bg-agri-50/50 p-3 cursor-pointer">
                  <input
                    type="radio"
                    checked={paymentMethod === "WEB3"}
                    onChange={() => setPaymentMethod("WEB3")}
                    className="mt-1"
                  />
                  <Wallet className="h-4 w-4 text-agri-700 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-agri-900">
                      Pay with Web3.js ({inrToEth(total)} ETH)
                    </p>
                    <p className="text-xs text-slate-600">
                      {account
                        ? `Connected: ${shortenAddress(account)}`
                        : "Connect MetaMask or Demo Wallet on checkout"}
                    </p>
                  </div>
                </label>

                {error && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                    {error}
                  </p>
                )}

                <button
                  onClick={handleCheckout}
                  disabled={submitting}
                  className="w-full agri-btn-primary !py-3.5 !text-base mt-2"
                >
                  {submitting
                    ? "Processing Order..."
                    : user
                    ? `Proceed to Checkout — ₹${total.toLocaleString("en-IN")}`
                    : "Sign In to Checkout"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Sprout,
  Leaf,
  Shield,
  Wrench,
  Droplets,
  ShoppingCart,
  Star,
  UserPlus,
  Share2,
  TrendingUp,
  Wallet,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { Footer } from "@/components/layout/Footer";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { BecomeAgentModal } from "@/components/modals/BecomeAgentModal";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  images: string[];
  category: { name: string; slug: string };
}

const categoryCards = [
  { name: "Seeds", slug: "seeds", icon: Sprout, color: "text-emerald-600 bg-emerald-50" },
  { name: "Fertilizers", slug: "fertilizers", icon: Leaf, color: "text-agri-600 bg-agri-50" },
  { name: "Pesticides", slug: "pesticides", icon: Shield, color: "text-teal-600 bg-teal-50" },
  { name: "Tools", slug: "tools", icon: Wrench, color: "text-amber-700 bg-amber-50" },
  { name: "Irrigation", slug: "irrigation", icon: Droplets, color: "text-sky-600 bg-sky-50" },
];

const howItWorks = [
  {
    step: "01",
    icon: UserPlus,
    title: "Join in One Click",
    desc: "Any customer becomes a verified Agri Nexxa agent instantly — no separate sign-up or joining fee.",
  },
  {
    step: "02",
    icon: Share2,
    title: "Share Products & Store",
    desc: "Share your unique ?ref=CODE link on WhatsApp or Telegram. A 30-day cookie locks your referral.",
  },
  {
    step: "03",
    icon: TrendingUp,
    title: "Earn Across 10 Levels",
    desc: "Earn automatic multi-level commissions on orders (up to 10 levels deep) and network sign-ups.",
  },
  {
    step: "04",
    icon: Wallet,
    title: "Withdraw via UPI or Web3",
    desc: "Track your append-only wallet ledger and withdraw earnings via UPI, Bank transfer, or Web3 wallet.",
  },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [calcOrderVal, setCalcOrderVal] = useState(10000);
  const { addItem } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => {
        setProducts((d.products || []).slice(0, 9));
        setDbCategories(d.categories || []);
      })
      .catch(() => {});
  }, []);

  const handleAdd = (p: Product) => {
    addItem({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      price: p.price,
      mrp: p.mrp,
      image: p.images?.[0] || "/images/organic-fertilizer.svg",
    });
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      <main className="flex-1">
        {/* Hero Section matching mockup */}
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-agri-100 bg-gradient-to-br from-[#EEF7F0] via-[#E5F3E8] to-[#D4EBD9] shadow-card">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="p-7 sm:p-10 lg:col-span-6 lg:p-12 z-10"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-agri-700 shadow-sm border border-agri-100">
                  <Sprout className="h-3.5 w-3.5 text-agri-600" />
                  Grow Together • 10-Level MLM + Web3 Verified
                </span>

                <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-agri-950 sm:text-5xl leading-[1.1]">
                  Agri Nexxa
                  <span className="block mt-1.5 text-2xl sm:text-3xl font-bold text-agri-700">
                    Shop • Share • Earn
                  </span>
                </h1>

                <p className="mt-4 max-w-lg text-base text-slate-600 leading-relaxed">
                  Turn your agricultural purchases into recurring earnings with our transparent
                  multi-level agent program. Quality farm inputs, 10-level commissions, and
                  Web3-verifiable payouts.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href="/products" className="agri-btn-primary !px-6 !py-3 !text-base">
                    Shop Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {user?.agent ? (
                    <Link href="/agent/dashboard" className="agri-btn-outline !px-6 !py-3 !text-base">
                      Open Agent Dashboard
                    </Link>
                  ) : user ? (
                    <button
                      onClick={() => setAgentModalOpen(true)}
                      className="agri-btn-outline !px-6 !py-3 !text-base"
                    >
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      Become an Agent
                    </button>
                  ) : (
                    <Link href="/join?ref=AGR-DIVYA" className="agri-btn-outline !px-6 !py-3 !text-base">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      Join Agent Network
                    </Link>
                  )}
                </div>

                {/* Quick Trust Stats */}
                <div className="mt-8 grid grid-cols-3 gap-4 border-t border-agri-200/70 pt-5 max-w-md">
                  <div>
                    <p className="text-xl font-extrabold text-agri-900">10 Levels</p>
                    <p className="text-xs font-medium text-slate-600">MLM Commission Depth</p>
                  </div>
                  <div>
                    <p className="text-xl font-extrabold text-agri-900">100%</p>
                    <p className="text-xs font-medium text-slate-600">Ledger Reconciled</p>
                  </div>
                  <div>
                    <p className="text-xl font-extrabold text-agri-900">Web3.js</p>
                    <p className="text-xs font-medium text-slate-600">On-Chain Proofs</p>
                  </div>
                </div>
              </motion.div>

              <div className="lg:col-span-6 relative h-64 sm:h-80 lg:h-full min-h-[320px]">
                <img
                  src="/images/hero-plant.svg"
                  alt="Agri Nexxa botanical seedling"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Shop by Category */}
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Shop by Category</h2>
              <p className="text-sm text-slate-500">Certified agricultural essentials for modern farms</p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-sm font-bold text-agri-700 hover:text-agri-800"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {(dbCategories.length > 0
              ? dbCategories.map((c) => ({
                  name: c.name,
                  slug: c.slug,
                  icon: c.name.toLowerCase().includes("bio") ? Leaf : Shield,
                  color: c.name.toLowerCase().includes("bio")
                    ? "text-agri-600 bg-agri-50"
                    : "text-teal-600 bg-teal-50",
                }))
              : categoryCards
            ).map((cat, i) => (
              <motion.div
                key={cat.slug}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={`/products?category=${cat.slug}`}
                  className="agri-card group flex flex-col items-center justify-center p-5 text-center transition hover:-translate-y-1 hover:border-agri-300 hover:shadow-card"
                >
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${cat.color} transition group-hover:scale-110`}
                  >
                    <cat.icon className="h-7 w-7" />
                  </div>
                  <span className="mt-3 text-sm font-bold text-slate-800 group-hover:text-agri-700">
                    {cat.name}
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Popular Products */}
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Popular Products</h2>
              <p className="text-sm text-slate-500">Shop for your farm or share to earn multi-level commissions</p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-sm font-bold text-agri-700 hover:text-agri-800"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, idx) => {
              const discount = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
              const isAdded = addedId === p.id;
              return (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  className="agri-card group overflow-hidden flex flex-col transition hover:shadow-card hover:border-agri-200"
                >
                  <Link href={`/products/${p.slug}`} className="relative block aspect-[4/3] bg-agri-50/60 overflow-hidden">
                    <img
                      src={p.images?.[0] || "/images/organic-fertilizer.svg"}
                      alt={p.name}
                      onError={(e) => {
                        e.currentTarget.src = "/images/organic-fertilizer.svg";
                      }}
                      className="h-full w-full object-contain p-4 transition duration-300 group-hover:scale-105"
                    />
                    {discount > 0 && (
                      <span className="absolute left-3 top-3 rounded-full bg-agri-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                        {discount}% OFF
                      </span>
                    )}
                    <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-agri-800 shadow-sm">
                      Earn ₹{Math.round(p.price * 0.05)}+
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-agri-700">{p.category?.name}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {p.rating} ({p.reviewCount})
                      </span>
                    </div>

                    <Link
                      href={`/products/${p.slug}`}
                      className="text-lg font-bold text-slate-900 group-hover:text-agri-700 transition"
                    >
                      {p.name}
                    </Link>

                    <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xl font-extrabold text-slate-900">₹{p.price}</span>
                        {p.mrp > p.price && (
                          <span className="ml-2 text-xs text-slate-400 line-through">₹{p.mrp}</span>
                        )}
                      </div>

                      <button
                        onClick={() => handleAdd(p)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                          isAdded
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-agri-600 text-white hover:bg-agri-700"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" /> Added
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="h-4 w-4" /> Add to Cart
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Animated How It Works Section (PRD 10.3) */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white border border-agri-100 p-7 sm:p-10 shadow-soft">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="rounded-full bg-agri-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-agri-700">
                Multi-Level Agent Program
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-slate-900">
                How Agri Nexxa MLM Works
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Zero-friction onboarding. Your customer account automatically becomes your 10-level earning engine.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {howItWorks.map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="relative rounded-2xl border border-agri-100 bg-agri-50/40 p-5"
                >
                  <span className="text-xs font-extrabold text-agri-500">STEP {item.step}</span>
                  <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-sm">
                    <item.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive 10-Level MLM Commission Simulator + Web3 Trust */}
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-agri-900 via-agri-800 to-agri-950 p-7 sm:p-10 text-white shadow-xl">
            <div className="grid gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5 space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Transparent 10-Level Payout Simulator
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  See How Multi-Level Commissions Flow Up Your Network
                </h2>
                <p className="text-sm text-agri-100/90 leading-relaxed">
                  Adjust an order value below to preview exact automatic payouts across Levels 1 to 10
                  (total 14.5% — protected by admin margin ceiling & Web3 keccak256 verification).
                </p>

                <div className="pt-2">
                  <div className="flex justify-between text-xs font-bold text-emerald-200 mb-2">
                    <span>Downline Order Amount</span>
                    <span className="text-base text-white">₹{calcOrderVal.toLocaleString("en-IN")}</span>
                  </div>
                  <input
                    type="range"
                    min={1000}
                    max={50000}
                    step={500}
                    value={calcOrderVal}
                    onChange={(e) => setCalcOrderVal(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[5, 3, 2, 1, 1, 0.5, 0.5, 0.5, 0.5, 0.5].map((rate, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center backdrop-blur-sm"
                  >
                    <p className="text-[11px] font-bold text-emerald-300">Level {idx + 1}</p>
                    <p className="text-lg font-extrabold text-white mt-0.5">
                      ₹{Math.round((calcOrderVal * rate) / 100).toLocaleString("en-IN")}
                    </p>
                    <p className="text-[10px] text-agri-200">{rate}% rate</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <BecomeAgentModal open={agentModalOpen} onClose={() => setAgentModalOpen(false)} />
    </div>
  );
}

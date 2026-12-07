"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Star,
  CheckCircle2,
  Share2,
  ShoppingCart,
  Minus,
  Plus,
  ChevronRight,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { Footer } from "@/components/layout/Footer";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { ShareEarnModal } from "@/components/modals/ShareEarnModal";

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  stock: number;
  rating: number;
  reviewCount: number;
  description: string;
  highlights: string[];
  images: string[];
  category: { name: string; slug: string };
}

export default function ProductDetailPage() {
  const params = useParams();
  const slug = String(params.slug || "");
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductDetail[]>([]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const { addItem } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/products/${slug}`)
      .then((r) => r.json())
      .then((d) => {
        setProduct(d.product || null);
        setRelated(d.related || []);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const refCode = user?.agent?.referralCode || "AGR-DIVYA";
  const shareUrl = `${origin}/products/${slug}?ref=${refCode}`;

  const handleAddToCart = () => {
    if (!product) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        mrp: product.mrp,
        image: product.images?.[0] || "/images/organic-fertilizer.svg",
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreNavbar />
        <div className="flex-1 mx-auto max-w-6xl w-full px-4 py-12">
          <div className="agri-card h-96 animate-pulse bg-slate-100" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreNavbar />
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Product not found</h1>
          <Link href="/products" className="mt-4 agri-btn-primary">
            Back to Catalog
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const discount =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />

      <main className="mx-auto max-w-6xl w-full px-4 py-8 sm:px-6 lg:px-8 flex-1">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-6">
          <Link href="/" className="hover:text-agri-700">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href={`/products?category=${product.category.slug}`} className="hover:text-agri-700">
            {product.category.name}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-agri-800">{product.name}</span>
        </nav>

        {/* Product Main Card matching mockup */}
        <div className="agri-card p-6 sm:p-8 grid gap-8 lg:grid-cols-12">
          {/* Left Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-square rounded-2xl bg-agri-50/70 border border-agri-100 flex items-center justify-center p-6">
              <img
                src={product.images?.[0] || "/images/organic-fertilizer.svg"}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.src = "/images/organic-fertilizer.svg";
                }}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`aspect-square rounded-xl border p-2 bg-agri-50/40 flex items-center justify-center ${
                    i === 0 ? "border-agri-500 ring-2 ring-agri-500/20" : "border-slate-200"
                  }`}
                >
                  <img
                    src={product.images?.[0] || "/images/organic-fertilizer.svg"}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right Info Panel */}
          <div className="lg:col-span-6 flex flex-col">
            <span className="inline-flex w-fit items-center rounded-full bg-agri-50 px-3 py-1 text-xs font-bold text-agri-700">
              {product.category.name}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{product.name}</h1>

            <div className="mt-2 flex items-center gap-2 text-sm">
              <div className="flex items-center gap-1 font-bold text-amber-600">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {product.rating}
              </div>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500">({product.reviewCount.toLocaleString()} reviews)</span>
              <span className="text-slate-400">•</span>
              <span className="font-semibold text-emerald-600">In Stock ({product.stock})</span>
            </div>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-4xl font-extrabold text-slate-900">₹{product.price}</span>
              {product.mrp > product.price && (
                <>
                  <span className="text-lg text-slate-400 line-through">₹{product.mrp}</span>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{product.description}</p>

            {/* Highlights */}
            <ul className="mt-5 space-y-2.5">
              {product.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="h-5 w-5 text-agri-600 shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            {/* Quantity Stepper */}
            <div className="mt-6 flex items-center gap-4">
              <span className="text-sm font-bold text-slate-700">Quantity</span>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-50 rounded-l-xl"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-slate-900">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-50 rounded-r-xl"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Action Buttons matching mockup (Prominent Share & Earn + Add to Cart) */}
            <div className="mt-6 space-y-3">
              <button
                onClick={() => setShareOpen(true)}
                className="w-full agri-btn-primary !py-3.5 !text-base"
              >
                <Share2 className="h-5 w-5" />
                Share & Earn (L1: ₹{Math.round(product.price * 0.05)} + 10 Levels)
              </button>

              <button
                onClick={handleAddToCart}
                className="w-full agri-btn-outline !py-3.5 !text-base"
              >
                {added ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Added to Cart!
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5 text-agri-700" /> Add to Cart — ₹
                    {(product.price * qty).toLocaleString("en-IN")}
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-agri-600" />
                Free Standard Delivery
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-agri-600" />
                Web3 Commission Verified
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-extrabold text-slate-900 mb-5">Related Products</h2>
            <div className="grid gap-5 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/products/${r.slug}`}
                  className="agri-card p-4 flex items-center gap-4 hover:border-agri-300 transition"
                >
                  <img
                    src={r.images?.[0] || "/images/organic-fertilizer.svg"}
                    alt={r.name}
                    className="h-16 w-16 rounded-xl bg-agri-50 object-contain p-1.5"
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{r.name}</p>
                    <p className="text-sm font-extrabold text-agri-700 mt-0.5">₹{r.price}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />

      <ShareEarnModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={product.name}
        shareUrl={shareUrl}
        estimatedCommission={product.price * 0.05}
      />
    </div>
  );
}

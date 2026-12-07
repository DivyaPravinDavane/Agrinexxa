"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, ShoppingCart, Star, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { Footer } from "@/components/layout/Footer";
import { useCart } from "@/components/providers/CartProvider";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  stock: number;
  rating: number;
  reviewCount: number;
  images: string[];
  category: { name: string; slug: string };
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState(initialCat);
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);
  const { addItem } = useCart();

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category && category !== "all") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    params.set("sort", sort);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setProducts(d.products || []);
        setCategories(d.categories || []);
      })
      .finally(() => setLoading(false));
  }, [category, search, sort]);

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
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex-1 w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Agricultural Catalog</h1>
          <p className="text-sm text-slate-500 mt-1">
            Shop certified agri products or share any item to earn up to 10-level commissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="agri-input !pl-9 !w-56"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="agri-input !w-auto"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => setCategory("all")}
          className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
            category === "all"
              ? "bg-agri-600 text-white shadow-sm"
              : "bg-white border border-slate-200 text-slate-600 hover:border-agri-300"
          }`}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.slug)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              category === c.slug
                ? "bg-agri-600 text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-agri-300"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="agri-card h-80 animate-pulse bg-slate-100/70" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="agri-card p-12 text-center">
          <p className="text-lg font-bold text-slate-800">No products found</p>
          <p className="text-sm text-slate-500 mt-1">Try clearing your search or selecting another category.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => {
            const discount = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
            const isAdded = addedId === p.id;
            return (
              <div
                key={p.id}
                className="agri-card group overflow-hidden flex flex-col transition hover:shadow-card"
              >
                <Link href={`/products/${p.slug}`} className="relative block aspect-[4/3] bg-agri-50/50">
                  <img
                    src={p.images?.[0] || "/images/organic-fertilizer.svg"}
                    alt={p.name}
                    onError={(e) => {
                      e.currentTarget.src = "/images/organic-fertilizer.svg";
                    }}
                    className="h-full w-full object-contain p-4 transition group-hover:scale-105"
                  />
                  {discount > 0 && (
                    <span className="absolute left-3 top-3 rounded-full bg-agri-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      {discount}% OFF
                    </span>
                  )}
                  <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-agri-800 shadow-sm">
                    L1 Earn ₹{Math.round(p.price * 0.05)}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-agri-700">{p.category?.name}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {p.rating}
                    </span>
                  </div>
                  <Link href={`/products/${p.slug}`} className="text-lg font-bold text-slate-900 hover:text-agri-700">
                    {p.name}
                  </Link>
                  <p className="text-xs text-slate-500 mt-1">In Stock: {p.stock} units</p>

                  <div className="mt-auto pt-4 flex items-center justify-between">
                    <div>
                      <span className="text-xl font-extrabold text-slate-900">₹{p.price}</span>
                      {p.mrp > p.price && (
                        <span className="ml-2 text-xs text-slate-400 line-through">₹{p.mrp}</span>
                      )}
                    </div>
                    <button
                      onClick={() => handleAdd(p)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        isAdded ? "bg-emerald-100 text-emerald-800" : "bg-agri-600 text-white hover:bg-agri-700"
                      }`}
                    >
                      {isAdded ? <CheckCircle2 className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                      {isAdded ? "Added" : "Add to Cart"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function ProductsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-slate-500">Loading catalog...</div>}>
        <ProductsContent />
      </Suspense>
      <Footer />
    </div>
  );
}

import Link from "next/link";
import { Leaf, ShieldCheck, Globe, Wallet } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-agri-100 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-agri-700 text-white">
                <Leaf className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold text-agri-900">Agri Nexxa</span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              India&apos;s customer-to-agent agricultural commerce & 10-level MLM referral
              platform with transparent Web3.js verifiable commission ledgers.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-3">Storefront</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/products" className="hover:text-agri-700">All Products</Link></li>
              <li><Link href="/products?category=fertilizers" className="hover:text-agri-700">Organic Fertilizers</Link></li>
              <li><Link href="/products?category=seeds" className="hover:text-agri-700">Hybrid Seeds</Link></li>
              <li><Link href="/products?category=irrigation" className="hover:text-agri-700">Drip Irrigation</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-3">MLM Agent Program</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/join?ref=AGR-DIVYA" className="hover:text-agri-700">Join via Referral</Link></li>
              <li><Link href="/agent/dashboard" className="hover:text-agri-700">Agent Dashboard</Link></li>
              <li><Link href="/agent/network" className="hover:text-agri-700">10-Level Downline Tree</Link></li>
              <li><Link href="/admin" className="hover:text-agri-700">Admin Console</Link></li>
            </ul>
          </div>

          <div className="rounded-2xl bg-agri-50/80 border border-agri-100 p-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-agri-800 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-agri-600" />
              Web3 & Ledger Trust
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every multi-level commission is stored in an append-only ledger and hashed with
              Web3.js <code className="font-mono text-agri-800">keccak256</code> for immutable auditability.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs font-semibold text-agri-700">
              <span className="inline-flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> Web3.js v4</span>
              <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> 10-Level MLM</span>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Agri Nexxa. All rights reserved.</p>
          <p>Next.js • React • Tailwind CSS • Framer Motion • Web3.js • Prisma</p>
        </div>
      </div>
    </footer>
  );
}

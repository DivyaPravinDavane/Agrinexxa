"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, UserPlus, Share2, TrendingUp, Wallet, CheckCircle2, Sparkles } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

interface BecomeAgentModalProps {
  open: boolean;
  onClose: () => void;
}

const steps = [
  { icon: UserPlus, title: "1. Join in 1 Click", desc: "Use your existing account — zero separate sign-up." },
  { icon: Share2, title: "2. Share Products", desc: "Share any agri product or store link on WhatsApp." },
  { icon: TrendingUp, title: "3. Earn 10 Levels", desc: "Earn commissions on orders & registrations up to L10." },
  { icon: Wallet, title: "4. Withdraw Anytime", desc: "Instant UPI, Bank, or Web3 crypto payouts." },
];

export function BecomeAgentModal({ open, onClose }: BecomeAgentModalProps) {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [accepted, setAccepted] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async () => {
    if (!accepted) {
      setError("Please accept the Agent Program Terms & Conditions.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/agent/join", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message || "Could not activate agent account.");
        return;
      }
      await refreshUser();
      onClose();
      router.push("/agent/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative z-10 w-full max-w-lg rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-agri-100"
          >
            <button
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-agri-100 text-agri-700">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Become an Agri Nexxa Agent</h3>
                <p className="text-xs font-medium text-agri-600">
                  Turn your network into a 10-level recurring income stream
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 my-5">
              {steps.map((s, idx) => (
                <motion.div
                  key={s.title}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  className="rounded-2xl border border-agri-100 bg-agri-50/50 p-3.5"
                >
                  <s.icon className="h-5 w-5 text-agri-600 mb-2" />
                  <p className="text-xs font-bold text-slate-900">{s.title}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{s.desc}</p>
                </motion.div>
              ))}
            </div>

            <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-agri-600 focus:ring-agri-500"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                I agree to the Agri Nexxa Direct Selling & Multi-Level Agent Terms. I understand
                commissions are earned on genuine product sales and verified registrations.
              </span>
            </label>

            {error && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-3">
              <button onClick={onClose} className="agri-btn-outline">
                Not Now
              </button>
              <button
                onClick={handleJoin}
                disabled={loading}
                className="agri-btn-primary"
              >
                <CheckCircle2 className="h-4 w-4" />
                {loading ? "Activating..." : "Activate Agent Account"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

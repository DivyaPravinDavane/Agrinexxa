"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Copy, Check, Share2, MessageCircle, Send, Sparkles } from "lucide-react";

interface ShareEarnModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  shareUrl: string;
  estimatedCommission?: number;
}

export function ShareEarnModal({
  open,
  onClose,
  title,
  shareUrl,
  estimatedCommission,
}: ShareEarnModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${title} on Agri Nexxa! Order directly using my verified link: ${shareUrl}`
  )}`;

  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(`Shop ${title} on Agri Nexxa & Grow Together!`)}`;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl border border-agri-100"
          >
            <button
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-100 text-agri-700">
                <Share2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Share & Earn</h3>
                <p className="text-xs text-slate-500">30-day referral cookie automatically tracks orders</p>
              </div>
            </div>

            {estimatedCommission !== undefined && (
              <div className="mb-4 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-agri-50 to-emerald-50 border border-agri-200/70 px-4 py-3">
                <Sparkles className="h-5 w-5 text-agri-600 shrink-0" />
                <p className="text-xs text-agri-900 leading-snug">
                  Earn up to <span className="font-extrabold">₹{estimatedCommission.toFixed(0)}</span> direct L1
                  commission (5%) + passive L2–L10 commissions when your network orders!
                </p>
              </div>
            )}

            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Your Referral Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="agri-input !bg-slate-50 font-mono text-xs"
              />
              <button
                onClick={handleCopy}
                className="agri-btn-primary shrink-0 !px-4"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white hover:opacity-95 transition"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-4 py-2.5 text-sm font-bold text-white hover:opacity-95 transition"
              >
                <Send className="h-4 w-4" />
                Telegram
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import { User, Wallet, CheckCircle2, Save } from "lucide-react";
import { AgentShell } from "@/components/layout/AgentShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { useWeb3 } from "@/components/providers/Web3Provider";

export default function AgentProfilePage() {
  const { user, refreshUser } = useAuth();
  const { account, connectWallet } = useWeb3();

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [payoutUpi, setPayoutUpi] = useState("");
  const [web3Wallet, setWeb3Wallet] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setCity(user.city || "");
      setPayoutUpi(user.agent?.payoutUpi || "");
      setWeb3Wallet(user.agent?.web3Wallet || user.walletAddress || "");
    }
  }, [user]);

  const handleBindConnectedWallet = async () => {
    const addr = account || (await connectWallet());
    if (addr) setWeb3Wallet(addr);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setError("");
    try {
      const res = await fetch("/api/agent/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, city, payoutUpi, web3Wallet }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error?.message || "Failed to update profile");
        return;
      }
      await refreshUser();
      setSavedMsg("Profile & payout details updated successfully!");
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AgentShell>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Profile</h1>
          <p className="text-sm text-slate-500">
            Manage personal details, UPI payout ID, and Web3 EVM wallet binding.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Personal Details */}
          <div className="agri-card p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-agri-100 text-agri-700">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Personal Details</h2>
                <p className="text-xs text-slate-500">
                  {user?.email || user?.mobile} • Referral Code:{" "}
                  <strong className="font-mono text-agri-700">{user?.agent?.referralCode}</strong>
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="agri-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="agri-input"
                />
              </div>
            </div>
          </div>

          {/* Payout & Web3 Details */}
          <div className="agri-card p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Payout & Web3 Wallet Details</h2>
                <p className="text-xs text-slate-500">Used when you withdraw MLM commissions</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">UPI ID</label>
              <input
                value={payoutUpi}
                onChange={(e) => setPayoutUpi(e.target.value)}
                placeholder="divya@okaxis"
                className="agri-input"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-600">
                  Web3.js EVM Wallet Address (Ethereum / Polygon)
                </label>
                <button
                  type="button"
                  onClick={handleBindConnectedWallet}
                  className="text-xs font-bold text-agri-700 hover:underline"
                >
                  Use Connected Wallet
                </button>
              </div>
              <input
                value={web3Wallet}
                onChange={(e) => setWeb3Wallet(e.target.value)}
                placeholder="0x..."
                className="agri-input font-mono text-xs"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}
            {savedMsg && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> {savedMsg}
              </p>
            )}

            <button type="submit" disabled={saving} className="agri-btn-primary">
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </AgentShell>
  );
}

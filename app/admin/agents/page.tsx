"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Search, Network, Ban, CheckCircle2, X } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";

interface AdminAgent {
  id: string;
  userId: string;
  name: string;
  mobile: string;
  email?: string | null;
  referralCode: string;
  status: string;
  payoutUpi?: string | null;
  web3Wallet?: string | null;
  level1Count: number;
  totalDownline: number;
  wallet: { availableBalance: number; totalEarned: number };
}

interface DownlineRow {
  userId: string;
  name: string;
  mobile: string;
  level: number;
  isAgent: boolean;
  status: string;
  orderCount: number;
}

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState<AdminAgent[]>([]);
  const [search, setSearch] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<{
    name: string;
    code: string;
    list: DownlineRow[];
  } | null>(null);

  const loadAgents = useCallback(() => {
    const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    fetch(`/api/admin/agents${q}`)
      .then((r) => r.json())
      .then((d) => setAgents(d.agents || []));
  }, [search]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const toggleStatus = async (agent: AdminAgent) => {
    const nextStatus = agent.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await fetch("/api/admin/agents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId: agent.id, status: nextStatus }),
    });
    loadAgents();
  };

  const inspectDownlines = async (agent: AdminAgent) => {
    const res = await fetch(`/api/admin/agents/${agent.id}/downlines`);
    const d = await res.json();
    setSelectedAgent({
      name: agent.name,
      code: agent.referralCode,
      list: d.list || [],
    });
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Manage Agents</h1>
            <p className="text-sm text-slate-500">
              Search agents, inspect any 10-level downline, or suspend/reactivate accounts.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, code..."
              className="agri-input !pl-9"
            />
          </div>
        </div>

        <div className="agri-card p-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                <th className="pb-3">Agent</th>
                <th className="pb-3">Code</th>
                <th className="pb-3">L1 / Total Downline</th>
                <th className="pb-3">Total Earned</th>
                <th className="pb-3">Wallet Bal</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="py-3">
                    <p className="font-bold text-slate-900">{a.name}</p>
                    <p className="text-xs text-slate-500">{a.mobile}</p>
                  </td>
                  <td className="py-3 font-mono text-xs font-bold text-agri-700">
                    {a.referralCode}
                  </td>
                  <td className="py-3 font-semibold text-slate-700">
                    {a.level1Count} direct / <span className="text-agri-700 font-bold">{a.totalDownline} total</span>
                  </td>
                  <td className="py-3 font-extrabold text-slate-900">
                    ₹{a.wallet.totalEarned.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 font-bold text-emerald-700">
                    ₹{a.wallet.availableBalance.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        a.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => inspectDownlines(a)}
                      className="inline-flex items-center gap-1 rounded-lg border border-agri-200 bg-agri-50 px-2.5 py-1.5 text-xs font-bold text-agri-800 hover:bg-agri-100"
                    >
                      <Network className="h-3.5 w-3.5" /> Downlines
                    </button>
                    <button
                      onClick={() => toggleStatus(a)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        a.status === "ACTIVE"
                          ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {a.status === "ACTIVE" ? (
                        <>
                          <Ban className="h-3.5 w-3.5" /> Suspend
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Activate
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Downline Inspection Modal */}
        {selectedAgent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[80vh] flex flex-col p-6 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {selectedAgent.name}&apos;s Downline Network
                  </h3>
                  <p className="text-xs font-mono text-agri-700">{selectedAgent.code}</p>
                </div>
                <button
                  onClick={() => setSelectedAgent(null)}
                  className="p-2 rounded-full hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="overflow-y-auto mt-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-slate-400 uppercase">
                      <th className="pb-2">Name</th>
                      <th className="pb-2">Mobile</th>
                      <th className="pb-2">Level</th>
                      <th className="pb-2">Orders</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedAgent.list.map((d) => (
                      <tr key={d.userId}>
                        <td className="py-2.5 font-bold text-slate-900">{d.name}</td>
                        <td className="py-2.5 font-mono text-slate-600">{d.mobile}</td>
                        <td className="py-2.5">
                          <span className="rounded-full bg-agri-50 px-2 py-0.5 font-bold text-agri-700">
                            L{d.level}
                          </span>
                        </td>
                        <td className="py-2.5 font-bold">{d.orderCount}</td>
                        <td className="py-2.5">{d.status}</td>
                      </tr>
                    ))}
                    {selectedAgent.list.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          No downline members yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

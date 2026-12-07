"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Network, List, Search, User, ChevronDown, ChevronRight } from "lucide-react";
import { AgentShell } from "@/components/layout/AgentShell";

interface DownlineMember {
  userId: string;
  name: string;
  mobile: string;
  level: number;
  isAgent: boolean;
  referralCode: string | null;
  status: string;
  orderCount: number;
  joinedAt: string;
}

interface TreeNode {
  userId: string;
  name: string;
  mobile: string;
  level: number;
  isAgent: boolean;
  referralCode: string | null;
  status: string;
  orderCount: number;
  children: TreeNode[];
}

function OrgTreeBranch({ node, isRoot = false }: { node: TreeNode; isRoot?: boolean }) {
  const [expanded, setExpanded] = useState(node.level < 2);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`relative flex flex-col items-center rounded-2xl border px-4 py-3 shadow-sm transition min-w-[140px] ${
          isRoot
            ? "bg-agri-700 text-white border-agri-800 shadow-md"
            : node.isAgent
            ? "bg-white text-slate-900 border-agri-200 hover:border-agri-400"
            : "bg-slate-50 text-slate-700 border-slate-200"
        }`}
      >
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-full mb-1.5 text-xs font-extrabold ${
            isRoot ? "bg-white/20 text-white" : "bg-agri-100 text-agri-800"
          }`}
        >
          {isRoot ? "YOU" : <User className="h-4 w-4" />}
        </div>
        <p className="text-xs font-extrabold text-center leading-tight">
          {isRoot ? `${node.name} (You)` : node.name}
        </p>
        <span
          className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            isRoot
              ? "bg-white/20 text-emerald-100"
              : "bg-agri-50 text-agri-700"
          }`}
        >
          {isRoot ? node.referralCode || "Root Agent" : `Level ${node.level} • ${node.isAgent ? "Agent" : "Customer"}`}
        </span>

        {hasChildren && (
          <button
            onClick={() => setExpanded((e) => !e)}
            className={`mt-1.5 inline-flex items-center gap-0.5 text-[10px] font-bold ${
              isRoot ? "text-emerald-200" : "text-agri-600"
            }`}
          >
            {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            {node.children.length} direct
          </button>
        )}
      </motion.div>

      {hasChildren && expanded && (
        <div className="flex flex-col items-center">
          <div className="h-6 w-0.5 bg-agri-300" />
          <div className="flex items-start gap-4 sm:gap-6 relative pt-4">
            {node.children.length > 1 && (
              <div className="absolute top-0 left-12 right-12 h-0.5 bg-agri-300" />
            )}
            {node.children.map((child) => (
              <div key={child.userId} className="flex flex-col items-center relative">
                <div className="h-4 w-0.5 bg-agri-300 -mt-4 mb-0" />
                <OrgTreeBranch node={child} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgentNetworkPage() {
  const [view, setView] = useState<"TREE" | "LIST">("TREE");
  const [level, setLevel] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState<{ total: number; counts: Record<number, number> }>({
    total: 0,
    counts: {},
  });
  const [list, setList] = useState<DownlineMember[]>([]);
  const [tree, setTree] = useState<TreeNode | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (level !== "all") params.set("level", level);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/agent/downlines?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setStats(d.stats);
          setList(d.list || []);
          setTree(d.tree || null);
        }
      });
  }, [level, search]);

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Network</h1>
            <p className="text-sm text-slate-500">
              Visual 10-level MLM hierarchy ({stats.total} total downline members)
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-agri-200 bg-white p-1">
            <button
              onClick={() => setView("TREE")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                view === "TREE" ? "bg-agri-600 text-white" : "text-slate-600 hover:text-agri-700"
              }`}
            >
              <Network className="h-4 w-4" />
              Tree View
            </button>
            <button
              onClick={() => setView("LIST")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                view === "LIST" ? "bg-agri-600 text-white" : "text-slate-600 hover:text-agri-700"
              }`}
            >
              <List className="h-4 w-4" />
              List View
            </button>
          </div>
        </div>

        {/* Level Tabs L1 to L10 */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setLevel("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              level === "all"
                ? "bg-agri-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:border-agri-300"
            }`}
          >
            All Levels ({stats.total})
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((l) => (
            <button
              key={l}
              onClick={() => {
                setLevel(String(l));
                setView("LIST");
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                level === String(l)
                  ? "bg-agri-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-agri-300"
              }`}
            >
              L{l} ({stats.counts?.[l] ?? 0})
            </button>
          ))}
        </div>

        {view === "TREE" ? (
          <div className="agri-card p-6 sm:p-10 overflow-x-auto bg-gradient-to-b from-white to-agri-50/40">
            {tree ? (
              <div className="min-w-max flex justify-center py-4">
                <OrgTreeBranch node={tree} isRoot />
              </div>
            ) : (
              <p className="text-center text-sm text-slate-500 py-12">Loading your network tree...</p>
            )}
          </div>
        ) : (
          <div className="agri-card p-6 space-y-4">
            <div className="relative max-w-xs">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or code..."
                className="agri-input !pl-9"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                    <th className="pb-3">Member</th>
                    <th className="pb-3">Mobile (Masked)</th>
                    <th className="pb-3">Level</th>
                    <th className="pb-3">Role / Code</th>
                    <th className="pb-3">Orders</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.map((m) => (
                    <tr key={m.userId} className="hover:bg-slate-50/60">
                      <td className="py-3 font-bold text-slate-900">{m.name}</td>
                      <td className="py-3 font-mono text-xs text-slate-500">{m.mobile}</td>
                      <td className="py-3">
                        <span className="rounded-full bg-agri-50 px-2.5 py-0.5 text-xs font-bold text-agri-700">
                          Level {m.level}
                        </span>
                      </td>
                      <td className="py-3 text-xs font-semibold text-slate-600">
                        {m.isAgent ? m.referralCode : "Customer"}
                      </td>
                      <td className="py-3 font-bold text-slate-800">{m.orderCount}</td>
                      <td className="py-3">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                        No downline members at this level yet. Share your referral link to grow!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AgentShell>
  );
}

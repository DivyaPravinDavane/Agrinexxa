"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Save } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";

interface Rule {
  id?: string;
  type: "ORDER" | "REGISTRATION";
  level: number;
  enabled: boolean;
  valueType: "PERCENT" | "FIXED";
  value: number;
}

export default function AdminCommissionsPage() {
  const [tab, setTab] = useState<"ORDER" | "REGISTRATION">("ORDER");
  const [orderRules, setOrderRules] = useState<Rule[]>([]);
  const [regRules, setRegRules] = useState<Rule[]>([]);
  const [triggerStatuses, setTriggerStatuses] = useState<string[]>(["DELIVERED"]);
  const [minWithdrawal, setMinWithdrawal] = useState(500);
  const [rateCeiling, setRateCeiling] = useState(15);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/commissions")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setOrderRules(d.orderRules || []);
          setRegRules(d.registrationRules || []);
          setTriggerStatuses(d.config?.triggerStatuses || ["DELIVERED"]);
          setMinWithdrawal(d.config?.minWithdrawal ?? 500);
          setRateCeiling(d.config?.rateCeilingPercent ?? 15);
        }
      });
  }, []);

  const currentRules = tab === "ORDER" ? orderRules : regRules;
  const setCurrentRules = tab === "ORDER" ? setOrderRules : setRegRules;

  const updateRule = (level: number, patch: Partial<Rule>) => {
    setCurrentRules((prev) =>
      prev.map((r) => (r.level === level ? { ...r, ...patch } : r))
    );
  };

  const totalOrderPct = orderRules
    .filter((r) => r.enabled && r.valueType === "PERCENT")
    .reduce((sum, r) => sum + Number(r.value || 0), 0);

  const toggleTrigger = (st: string) => {
    setTriggerStatuses((prev) =>
      prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/commissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rules: [...orderRules, ...regRules],
          triggerStatuses,
          minWithdrawal,
          rateCeilingPercent: rateCeiling,
        }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              10-Level Commission Settings
            </h1>
            <p className="text-sm text-slate-500">
              Configure Order & Registration payouts per level. Changes are audit-logged and apply
              to future orders without altering history.
            </p>
          </div>
          <button onClick={handleSave} disabled={saving} className="agri-btn-primary">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>

        {/* PRD 5.2 Margin-Ceiling Warning Banner */}
        {totalOrderPct > rateCeiling && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4 flex items-start gap-3 text-amber-900">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-extrabold text-sm">Margin Ceiling Exceeded!</p>
              <p>
                Sum of enabled Order Commission percentages is{" "}
                <strong>{totalOrderPct.toFixed(1)}%</strong>, which exceeds your configured ceiling
                of <strong>{rateCeiling}%</strong>. Review rates to protect product margins.
              </p>
            </div>
          </div>
        )}

        {saved && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Commission rules saved and audit-logged!
          </div>
        )}

        {/* Global Engine Controls */}
        <div className="agri-card p-6 grid sm:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-2">
              Order Commission Trigger Statuses
            </label>
            <div className="flex flex-wrap gap-2">
              {["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleTrigger(st)}
                  className={`rounded-full px-3 py-1 text-xs font-bold border transition ${
                    triggerStatuses.includes(st)
                      ? "bg-agri-600 text-white border-agri-600"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Minimum Withdrawal (₹)
            </label>
            <input
              type="number"
              value={minWithdrawal}
              onChange={(e) => setMinWithdrawal(Number(e.target.value))}
              className="agri-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Margin Warning Ceiling (%) — Current: {totalOrderPct.toFixed(1)}%
            </label>
            <input
              type="number"
              value={rateCeiling}
              onChange={(e) => setRateCeiling(Number(e.target.value))}
              className="agri-input"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex rounded-xl border border-agri-200 bg-white p-1">
          <button
            onClick={() => setTab("ORDER")}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === "ORDER" ? "bg-agri-600 text-white" : "text-slate-600"
            }`}
          >
            Order Commission (L1–L10)
          </button>
          <button
            onClick={() => setTab("REGISTRATION")}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === "REGISTRATION" ? "bg-agri-600 text-white" : "text-slate-600"
            }`}
          >
            Registration Commission (L1–L10)
          </button>
        </div>

        {/* 10-Row Level Table */}
        <div className="agri-card p-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400">
                <th className="pb-3">Level</th>
                <th className="pb-3">Enabled</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentRules.map((rule) => (
                <tr key={`${rule.type}-${rule.level}`}>
                  <td className="py-3 font-extrabold text-slate-900">Level {rule.level}</td>
                  <td className="py-3">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => updateRule(rule.level, { enabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-agri-600 focus:ring-agri-500"
                    />
                  </td>
                  <td className="py-3">
                    <select
                      value={rule.valueType}
                      onChange={(e) =>
                        updateRule(rule.level, {
                          valueType: e.target.value as "PERCENT" | "FIXED",
                        })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold"
                    >
                      <option value="PERCENT">Percentage (%)</option>
                      <option value="FIXED">Fixed (₹)</option>
                    </select>
                  </td>
                  <td className="py-3">
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={rule.value}
                      onChange={(e) => updateRule(rule.level, { value: Number(e.target.value) })}
                      className="agri-input !w-32"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

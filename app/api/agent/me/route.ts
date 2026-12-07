export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getAgentWalletSummary } from "@/lib/services/wallet";
import { getDownlineStatsByLevel } from "@/lib/services/referral";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Login required" } }, { status: 401 });
  }
  if (!user.agent) {
    return NextResponse.json({ error: { code: "NOT_AGENT", message: "Not enrolled in agent program" } }, { status: 403 });
  }

  const agentId = user.agent.id;
  const [wallet, downlines, recentCommissions, clicksCount, allComms] = await Promise.all([
    getAgentWalletSummary(agentId),
    getDownlineStatsByLevel(user.id),
    prisma.commissionTransaction.findMany({
      where: { beneficiaryAgentId: agentId },
      include: {
        sourceUser: { select: { name: true } },
        order: { select: { orderNo: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.referralClick.count({ where: { agentId } }),
    prisma.commissionTransaction.findMany({
      where: { beneficiaryAgentId: agentId, amount: { gt: 0 } },
      select: { amount: true, createdAt: true, type: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  // Aggregate last 6 months chart data
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyMap = new Map<string, number>();
  for (const m of ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]) {
    monthlyMap.set(m, 0);
  }
  let cumulative = 0;
  for (const c of allComms) {
    const label = monthNames[c.createdAt.getMonth()];
    monthlyMap.set(label, (monthlyMap.get(label) || 0) + c.amount);
  }

  const chartData = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => {
    const earned = monthlyMap.get(m) || 0;
    cumulative += earned;
    return { month: m, earned: Math.round(earned), cumulative: Math.round(cumulative) };
  });

  return NextResponse.json({
    agent: user.agent,
    wallet,
    downlines,
    clicksCount,
    chartData,
    recentCommissions,
  });
}

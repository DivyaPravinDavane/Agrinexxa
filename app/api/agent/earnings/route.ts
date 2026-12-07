export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getAgentWalletSummary } from "@/lib/services/wallet";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !user.agent) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Agent access required" } }, { status: 403 });
  }

  const typeFilter = req.nextUrl.searchParams.get("type"); // ORDER | REGISTRATION | ALL
  const where: Record<string, unknown> = { beneficiaryAgentId: user.agent.id };
  if (typeFilter === "ORDER" || typeFilter === "REGISTRATION") {
    where.type = typeFilter;
  }

  const [wallet, transactions, allForBreakdown] = await Promise.all([
    getAgentWalletSummary(user.agent.id),
    prisma.commissionTransaction.findMany({
      where,
      include: {
        sourceUser: { select: { name: true } },
        order: { select: { orderNo: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.commissionTransaction.findMany({
      where,
      select: { level: true, amount: true, status: true, createdAt: true },
    }),
  ]);

  const byLevel: Record<number, number> = {};
  for (let i = 1; i <= 10; i++) byLevel[i] = 0;

  let filteredTotal = 0;
  let thisMonthTotal = 0;
  const now = new Date();

  for (const t of allForBreakdown) {
    if (t.status !== "REVERSED" && t.amount > 0) {
      byLevel[t.level] = Number(((byLevel[t.level] || 0) + t.amount).toFixed(2));
      filteredTotal += t.amount;
      if (
        t.createdAt.getMonth() === now.getMonth() &&
        t.createdAt.getFullYear() === now.getFullYear()
      ) {
        thisMonthTotal += t.amount;
      }
    }
  }

  return NextResponse.json({
    wallet,
    filteredTotal: Number(filteredTotal.toFixed(2)),
    thisMonthTotal: Number(thisMonthTotal.toFixed(2)),
    byLevel,
    transactions,
  });
}

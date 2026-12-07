export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const [
    totalAgents,
    totalOrders,
    orderRevenueAgg,
    totalCommAgg,
    pendingWithdrawalsCount,
    pendingWithdrawalsAgg,
    recentOrders,
    auditLogs,
  ] = await Promise.all([
    prisma.agent.count(),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
      _sum: { total: true },
    }),
    prisma.commissionTransaction.aggregate({
      where: { status: { in: ["APPROVED", "PAID_OUT"] }, amount: { gt: 0 } },
      _sum: { amount: true },
    }),
    prisma.withdrawal.count({ where: { status: { in: ["PENDING", "APPROVED"] } } }),
    prisma.withdrawal.aggregate({
      where: { status: { in: ["PENDING", "APPROVED"] } },
      _sum: { amount: true },
    }),
    prisma.order.findMany({
      include: { user: { select: { name: true, mobile: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalAgents,
      totalOrders,
      totalRevenue: Number((orderRevenueAgg._sum.total ?? 0).toFixed(2)),
      totalCommissions: Number((totalCommAgg._sum.amount ?? 0).toFixed(2)),
      pendingWithdrawalsCount,
      pendingWithdrawalsAmount: Number((pendingWithdrawalsAgg._sum.amount ?? 0).toFixed(2)),
    },
    recentOrders,
    auditLogs,
  });
}

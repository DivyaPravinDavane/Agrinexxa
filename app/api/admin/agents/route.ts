export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getAgentWalletSummary } from "@/lib/services/wallet";
import { getDownlineStatsByLevel } from "@/lib/services/referral";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const search = req.nextUrl.searchParams.get("search")?.trim().toLowerCase();

  const agents = await prisma.agent.findMany({
    include: {
      user: { select: { id: true, name: true, mobile: true, email: true, city: true, createdAt: true } },
    },
    orderBy: { joinedAt: "desc" },
  });

  const filtered = search
    ? agents.filter(
        (a) =>
          a.user.name.toLowerCase().includes(search) ||
          a.user.mobile.includes(search) ||
          a.referralCode.toLowerCase().includes(search)
      )
    : agents;

  const enriched = await Promise.all(
    filtered.map(async (a) => {
      const [wallet, downlines] = await Promise.all([
        getAgentWalletSummary(a.id),
        getDownlineStatsByLevel(a.userId),
      ]);
      return {
        id: a.id,
        userId: a.userId,
        name: a.user.name,
        mobile: a.user.mobile,
        email: a.user.email,
        city: a.user.city,
        referralCode: a.referralCode,
        status: a.status,
        payoutUpi: a.payoutUpi,
        web3Wallet: a.web3Wallet,
        joinedAt: a.joinedAt,
        level1Count: downlines.counts[1] || 0,
        totalDownline: downlines.total,
        wallet,
      };
    })
  );

  return NextResponse.json({ agents: enriched });
}

export async function PATCH(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const body = await req.json();
  const { agentId, status } = body;
  if (!agentId || !["ACTIVE", "SUSPENDED"].includes(status)) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "Invalid agent status" } }, { status: 400 });
  }

  const before = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!before) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Agent not found" } }, { status: 404 });
  }

  const updated = await prisma.agent.update({
    where: { id: agentId },
    data: { status },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: status === "SUSPENDED" ? "SUSPEND_AGENT" : "ACTIVATE_AGENT",
      entityType: "Agent",
      entityId: agentId,
      beforeJson: JSON.stringify({ status: before.status }),
      afterJson: JSON.stringify({ status: updated.status }),
    },
  });

  return NextResponse.json({ agent: updated });
}

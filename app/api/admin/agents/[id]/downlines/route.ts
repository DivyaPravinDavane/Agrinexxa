export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getDownlineList, getDownlineStatsByLevel, getDownlineTree } from "@/lib/services/referral";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const agent = await prisma.agent.findUnique({
    where: { id: params.id },
    include: { user: { select: { id: true, name: true, mobile: true } } },
  });
  if (!agent) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Agent not found" } }, { status: 404 });
  }

  const [stats, list, tree] = await Promise.all([
    getDownlineStatsByLevel(agent.userId),
    getDownlineList(agent.userId, { maskContact: false }),
    getDownlineTree(agent.userId, 5, false),
  ]);

  return NextResponse.json({ agent, stats, list, tree });
}

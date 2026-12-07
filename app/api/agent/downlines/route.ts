export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDownlineList, getDownlineStatsByLevel, getDownlineTree } from "@/lib/services/referral";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !user.agent) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Agent access required" } }, { status: 403 });
  }

  const levelParam = req.nextUrl.searchParams.get("level");
  const search = req.nextUrl.searchParams.get("search") || undefined;
  const level = levelParam && levelParam !== "all" ? Number(levelParam) : undefined;

  const [stats, list, tree] = await Promise.all([
    getDownlineStatsByLevel(user.id),
    getDownlineList(user.id, { level, search, maskContact: true }),
    getDownlineTree(user.id, 4, true),
  ]);

  return NextResponse.json({ stats, list, tree });
}

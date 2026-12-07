export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { REF_COOKIE } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const codeParam = req.nextUrl.searchParams.get("code")?.trim();
  const cookieRef = req.cookies.get(REF_COOKIE)?.value;
  const code = (codeParam || cookieRef || "").toUpperCase();

  if (!code) {
    return NextResponse.json({ referrer: null });
  }

  const agent = await prisma.agent.findUnique({
    where: { referralCode: code },
    include: { user: { select: { name: true, city: true } } },
  });

  if (!agent || agent.status !== "ACTIVE") {
    return NextResponse.json({ referrer: null, code });
  }

  // Record referral click analytics
  await prisma.referralClick.create({
    data: {
      agentId: agent.id,
      userAgent: req.headers.get("user-agent")?.slice(0, 120) || null,
    },
  });

  return NextResponse.json({
    code: agent.referralCode,
    referrer: {
      name: agent.user.name,
      city: agent.user.city,
      referralCode: agent.referralCode,
    },
  });
}

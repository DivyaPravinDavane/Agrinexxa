export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, signSession, SESSION_COOKIE } from "@/lib/auth";
import { bindUserClosure, generateUniqueReferralCode } from "@/lib/services/referral";

// PRD AGT-01: One-click customer -> agent conversion
export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in first." } },
      { status: 401 }
    );
  }

  if (user.agent) {
    return NextResponse.json({ agent: user.agent, alreadyAgent: true });
  }

  const referralCode = await generateUniqueReferralCode(user.name);
  const newRole = ["ADMIN", "SUPER_ADMIN"].includes(user.role) ? user.role : "AGENT";

  const agent = await prisma.agent.create({
    data: {
      userId: user.id,
      referralCode,
      status: "ACTIVE",
      web3Wallet: user.walletAddress || null,
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { role: newRole },
  });

  // Ensure closure table rows exist for this user
  await bindUserClosure(user.id, user.referrerId);

  const token = await signSession({
    userId: user.id,
    role: newRole,
    name: user.name,
    email: user.email,
  });

  const res = NextResponse.json({ agent, role: newRole }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
      addressLine: user.addressLine,
      city: user.city,
      state: user.state,
      pincode: user.pincode,
      walletAddress: user.walletAddress,
      agent: user.agent
        ? {
            id: user.agent.id,
            referralCode: user.agent.referralCode,
            status: user.agent.status,
            payoutUpi: user.agent.payoutUpi,
            payoutBankJson: user.agent.payoutBankJson,
            web3Wallet: user.agent.web3Wallet,
            joinedAt: user.agent.joinedAt,
          }
        : null,
    },
  });
}

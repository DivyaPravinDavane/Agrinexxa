export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { isValidEvmAddress } from "@/lib/web3";

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Login required" } }, { status: 401 });
  }

  const body = await req.json();
  const web3Wallet = body.web3Wallet?.trim() || null;
  if (web3Wallet && !isValidEvmAddress(web3Wallet)) {
    return NextResponse.json(
      { error: { code: "INVALID_WALLET", message: "Invalid Ethereum/Polygon wallet address." } },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: body.name?.trim() || user.name,
      addressLine: body.addressLine ?? user.addressLine,
      city: body.city ?? user.city,
      state: body.state ?? user.state,
      pincode: body.pincode ?? user.pincode,
      walletAddress: web3Wallet ?? user.walletAddress,
    },
  });

  if (user.agent) {
    await prisma.agent.update({
      where: { id: user.agent.id },
      data: {
        payoutUpi: body.payoutUpi !== undefined ? body.payoutUpi.trim() : user.agent.payoutUpi,
        payoutBankJson:
          body.payoutBank !== undefined ? JSON.stringify(body.payoutBank) : user.agent.payoutBankJson,
        web3Wallet: web3Wallet ?? user.agent.web3Wallet,
      },
    });
  }

  const updated = await prisma.user.findUnique({
    where: { id: user.id },
    include: { agent: true },
  });

  return NextResponse.json({ user: updated });
}

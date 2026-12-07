export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { appendWalletLedger, getAgentWalletSummary } from "@/lib/services/wallet";
import { getSiteConfig } from "@/lib/services/commission";

const withdrawalSchema = z.object({
  amount: z.number().positive(),
  method: z.enum(["UPI", "BANK", "WEB3"]).default("UPI"),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user || !user.agent) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Agent access required" } }, { status: 403 });
  }

  const [wallet, withdrawals, config] = await Promise.all([
    getAgentWalletSummary(user.agent.id),
    prisma.withdrawal.findMany({
      where: { agentId: user.agent.id },
      orderBy: { requestedAt: "desc" },
    }),
    getSiteConfig(),
  ]);

  return NextResponse.json({
    wallet,
    withdrawals,
    limits: {
      minWithdrawal: config.minWithdrawal,
      maxWithdrawal: config.maxWithdrawal,
      feePercent: config.withdrawalFeePercent,
    },
    payoutDetails: {
      upi: user.agent.payoutUpi,
      bank: user.agent.payoutBankJson ? JSON.parse(user.agent.payoutBankJson) : null,
      web3Wallet: user.agent.web3Wallet || user.walletAddress,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !user.agent) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "Agent access required" } }, { status: 403 });
    }
    if (user.agent.status !== "ACTIVE") {
      return NextResponse.json(
        { error: { code: "AGENT_SUSPENDED", message: "Your agent account is currently suspended." } },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = withdrawalSchema.safeParse({
      amount: Number(body.amount),
      method: body.method || "UPI",
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Please enter a valid withdrawal amount." } },
        { status: 400 }
      );
    }

    const { amount, method } = parsed.data;
    const [wallet, config] = await Promise.all([
      getAgentWalletSummary(user.agent.id),
      getSiteConfig(),
    ]);

    if (amount < config.minWithdrawal) {
      return NextResponse.json(
        { error: { code: "BELOW_MIN", message: `Minimum withdrawal amount is â‚¹${config.minWithdrawal}.` } },
        { status: 400 }
      );
    }
    if (amount > config.maxWithdrawal) {
      return NextResponse.json(
        { error: { code: "ABOVE_MAX", message: `Maximum withdrawal per request is â‚¹${config.maxWithdrawal}.` } },
        { status: 400 }
      );
    }
    if (amount > wallet.availableBalance) {
      return NextResponse.json(
        { error: { code: "INSUFFICIENT_BALANCE", message: "Insufficient available wallet balance." } },
        { status: 400 }
      );
    }

    if (method === "UPI" && !user.agent.payoutUpi) {
      return NextResponse.json(
        { error: { code: "MISSING_PAYOUT", message: "Please save your UPI ID in Profile first." } },
        { status: 400 }
      );
    }
    if (method === "WEB3" && !(user.agent.web3Wallet || user.walletAddress)) {
      return NextResponse.json(
        { error: { code: "MISSING_WALLET", message: "Please connect & save your Web3 wallet address in Profile first." } },
        { status: 400 }
      );
    }

    const fee = Number(((amount * config.withdrawalFeePercent) / 100).toFixed(2));
    const netAmount = Number((amount - fee).toFixed(2));
    const payoutSnapshot = {
      method,
      upi: user.agent.payoutUpi,
      bank: user.agent.payoutBankJson ? JSON.parse(user.agent.payoutBankJson) : null,
      web3Wallet: user.agent.web3Wallet || user.walletAddress,
    };

    const withdrawal = await prisma.$transaction(async (tx) => {
      const w = await tx.withdrawal.create({
        data: {
          agentId: user.agent!.id,
          amount,
          fee,
          netAmount,
          method,
          status: "PENDING",
          payoutSnapshotJson: JSON.stringify(payoutSnapshot),
        },
      });

      // PRD WD-02: Lock amount immediately so it cannot be withdrawn twice
      await appendWalletLedger(tx, {
        agentId: user.agent!.id,
        entryType: "WITHDRAWAL_LOCK",
        amount: -amount,
        refType: "WITHDRAWAL",
        refId: w.id,
        note: `Withdrawal request #${w.id.slice(-6).toUpperCase()} (${method}) locked`,
      });

      return w;
    });

    return NextResponse.json({ withdrawal }, { status: 201 });
  } catch (err) {
    console.error("Withdrawal request error:", err);
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Failed to create withdrawal request" } },
      { status: 500 }
    );
  }
}

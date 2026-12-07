import { prisma } from "@/lib/db";

export async function getAgentWalletSummary(agentId: string) {
  const [ledgerSumAgg, pendingWithdrawals, totalCreditedAgg, totalReversedAgg, totalWithdrawnAgg] =
    await Promise.all([
      prisma.walletLedger.aggregate({
        where: { agentId },
        _sum: { amount: true },
      }),
      prisma.withdrawal.aggregate({
        where: { agentId, status: { in: ["PENDING", "APPROVED"] } },
        _sum: { amount: true },
      }),
      prisma.commissionTransaction.aggregate({
        where: { beneficiaryAgentId: agentId, status: { in: ["APPROVED", "PAID_OUT"] }, amount: { gt: 0 } },
        _sum: { amount: true },
      }),
      prisma.commissionTransaction.aggregate({
        where: { beneficiaryAgentId: agentId, status: "REVERSED" },
        _sum: { amount: true },
      }),
      prisma.withdrawal.aggregate({
        where: { agentId, status: "PAID" },
        _sum: { amount: true },
      }),
    ]);

  const availableBalance = Math.max(0, Number((ledgerSumAgg._sum.amount ?? 0).toFixed(2)));
  const pendingWithdrawal = Number((pendingWithdrawals._sum.amount ?? 0).toFixed(2));
  const totalEarned = Number(
    Math.max(
      0,
      (totalCreditedAgg._sum.amount ?? 0) + (totalReversedAgg._sum.amount ?? 0)
    ).toFixed(2)
  );
  const totalWithdrawn = Number((totalWithdrawnAgg._sum.amount ?? 0).toFixed(2));

  const pendingCommAgg = await prisma.commissionTransaction.aggregate({
    where: { beneficiaryAgentId: agentId, status: { in: ["PENDING", "ON_HOLD"] } },
    _sum: { amount: true },
  });

  return {
    availableBalance,
    pendingWithdrawal,
    pendingCommission: Number((pendingCommAgg._sum.amount ?? 0).toFixed(2)),
    totalEarned,
    totalWithdrawn,
  };
}

export async function appendWalletLedger(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  params: {
    agentId: string;
    entryType:
      | "COMMISSION_CREDIT"
      | "REVERSAL_DEBIT"
      | "WITHDRAWAL_LOCK"
      | "WITHDRAWAL_RELEASE"
      | "WITHDRAWAL_PAID"
      | "ADJUSTMENT";
    amount: number; // positive adds to available, negative subtracts from available, 0 for WITHDRAWAL_PAID (already locked)
    refType?: string;
    refId?: string;
    note?: string;
  }
) {
  const agg = await tx.walletLedger.aggregate({
    where: { agentId: params.agentId },
    _sum: { amount: true },
  });
  const currentBalance = agg._sum.amount ?? 0;
  const nextBalance = Number((currentBalance + params.amount).toFixed(2));

  return tx.walletLedger.create({
    data: {
      agentId: params.agentId,
      entryType: params.entryType,
      amount: Number(params.amount.toFixed(2)),
      balanceAfter: nextBalance,
      refType: params.refType,
      refId: params.refId,
      note: params.note,
    },
  });
}

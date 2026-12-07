export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { appendWalletLedger } from "@/lib/services/wallet";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const withdrawals = await prisma.withdrawal.findMany({
    include: {
      agent: {
        include: {
          user: { select: { name: true, mobile: true, email: true } },
        },
      },
    },
    orderBy: { requestedAt: "desc" },
  });

  return NextResponse.json({
    withdrawals: withdrawals.map((w) => ({
      ...w,
      payoutSnapshot: JSON.parse(w.payoutSnapshotJson || "{}"),
    })),
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const body = await req.json();
  const { withdrawalId, status, txnReference, remarks } = body;

  if (!withdrawalId || !["APPROVED", "PAID", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "Invalid withdrawal action" } }, { status: 400 });
  }

  const before = await prisma.withdrawal.findUnique({
    where: { id: withdrawalId },
    include: { agent: true },
  });
  if (!before) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Withdrawal not found" } }, { status: 404 });
  }
  if (before.status === "PAID" || before.status === "REJECTED") {
    return NextResponse.json(
      { error: { code: "ALREADY_FINAL", message: "This withdrawal is already finalized." } },
      { status: 400 }
    );
  }
  if (status === "PAID" && !txnReference?.trim()) {
    return NextResponse.json(
      { error: { code: "REF_REQUIRED", message: "Transaction reference (UTR / Web3 Tx Hash) is required." } },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const w = await tx.withdrawal.update({
      where: { id: withdrawalId },
      data: {
        status,
        txnReference: txnReference?.trim() || before.txnReference,
        remarks: remarks?.trim() || before.remarks,
        adminId: admin.id,
        processedAt: ["PAID", "REJECTED"].includes(status) ? new Date() : null,
      },
    });

    if (status === "REJECTED") {
      // PRD WD-04: Return locked funds to available wallet balance
      await appendWalletLedger(tx, {
        agentId: before.agentId,
        entryType: "WITHDRAWAL_RELEASE",
        amount: before.amount,
        refType: "WITHDRAWAL",
        refId: before.id,
        note: `Withdrawal rejected: ${remarks || "Returned to wallet"}`,
      });
    } else if (status === "PAID") {
      await appendWalletLedger(tx, {
        agentId: before.agentId,
        entryType: "WITHDRAWAL_PAID",
        amount: 0,
        refType: "WITHDRAWAL",
        refId: before.id,
        note: `Paid via ${before.method} (Ref: ${txnReference})`,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: `WITHDRAWAL_${status}`,
        entityType: "Withdrawal",
        entityId: withdrawalId,
        beforeJson: JSON.stringify({ status: before.status }),
        afterJson: JSON.stringify({ status: w.status, txnReference: w.txnReference, remarks: w.remarks }),
      },
    });

    return w;
  });

  return NextResponse.json({ withdrawal: updated });
}

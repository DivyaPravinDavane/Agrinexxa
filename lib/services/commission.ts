import { prisma } from "@/lib/db";
import { appendWalletLedger } from "./wallet";
import { computeCommissionProofHash } from "@/lib/web3";
import { MAX_MLM_DEPTH } from "./referral";

export async function getSiteConfig() {
  const settings = await prisma.siteSetting.findMany();
  const map: Record<string, unknown> = {};
  for (const s of settings) {
    try {
      map[s.key] = JSON.parse(s.valueJson);
    } catch {
      map[s.key] = s.valueJson;
    }
  }
  return {
    triggerStatuses: (map.trigger_statuses as string[]) ?? ["DELIVERED"],
    minWithdrawal: Number(map.min_withdrawal ?? 500),
    maxWithdrawal: Number(map.max_withdrawal ?? 50000),
    withdrawalFeePercent: Number(map.withdrawal_fee_percent ?? 0),
    rateCeilingPercent: Number(map.rate_ceiling_percent ?? 15),
    holdDays: Number(map.hold_days ?? 0),
    registrationTrigger: String(map.registration_trigger ?? "ON_SIGNUP"),
  };
}

/**
 * PRD Section 5.1: Idempotent Multi-Level Order Commission Engine (up to 10 levels)
 */
export async function processOrderCommissions(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true },
  });
  if (!order) return { created: 0, reason: "Order not found" };

  const config = await getSiteConfig();
  if (!config.triggerStatuses.includes(order.status)) {
    return { created: 0, reason: `Status ${order.status} is not a trigger status` };
  }

  // Idempotency check (COM-07)
  const existing = await prisma.commissionTransaction.findFirst({
    where: {
      type: "ORDER",
      orderId: order.id,
      reversalOfId: null,
    },
  });
  if (existing) {
    return { created: 0, reason: "Commissions already processed for this order" };
  }

  // Fetch ancestors at depths 1..10
  const ancestors = await prisma.agentClosure.findMany({
    where: {
      descendantId: order.userId,
      depth: { gte: 1, lte: MAX_MLM_DEPTH },
    },
    include: {
      ancestor: { include: { agent: true } },
    },
    orderBy: { depth: "asc" },
  });

  if (ancestors.length === 0) {
    return { created: 0, reason: "Buyer has no upline" };
  }

  const rules = await prisma.commissionSetting.findMany({
    where: { type: "ORDER", enabled: true },
  });
  const ruleByLevel = new Map(rules.map((r) => [r.level, r]));

  let createdCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const anc of ancestors) {
      const agent = anc.ancestor.agent;
      // COM-11: Only active agents receive commissions
      if (!agent || agent.status !== "ACTIVE") continue;

      const rule = ruleByLevel.get(anc.depth);
      if (!rule || rule.value <= 0) continue;

      const baseAmount = order.commissionableAmt;
      const amount =
        rule.valueType === "PERCENT"
          ? Number(((baseAmount * rule.value) / 100).toFixed(2))
          : Number(rule.value.toFixed(2));

      if (amount <= 0) continue;

      const rateSnapshot =
        rule.valueType === "PERCENT" ? `${rule.value}%` : `₹${rule.value}`;

      const web3ProofHash = computeCommissionProofHash({
        type: "ORDER",
        beneficiaryAgentId: agent.id,
        sourceUserId: order.userId,
        orderId: order.id,
        level: anc.depth,
        amount,
      });

      const comm = await tx.commissionTransaction.create({
        data: {
          type: "ORDER",
          beneficiaryAgentId: agent.id,
          sourceUserId: order.userId,
          orderId: order.id,
          level: anc.depth,
          baseAmount,
          rateSnapshot,
          amount,
          status: "APPROVED",
          web3ProofHash,
        },
      });

      await appendWalletLedger(tx, {
        agentId: agent.id,
        entryType: "COMMISSION_CREDIT",
        amount,
        refType: "ORDER",
        refId: comm.id,
        note: `L${anc.depth} Order Commission for ${order.orderNo} (${rateSnapshot})`,
      });

      await tx.notification.create({
        data: {
          userId: agent.userId,
          title: `Commission Credited: ₹${amount}`,
          body: `You earned ₹${amount} (Level ${anc.depth}) from order ${order.orderNo}.`,
        },
      });

      createdCount++;
    }
  });

  return { created: createdCount };
}

/**
 * PRD Section 5.1 Step 7 & COM-06: Reverse commissions when an order is cancelled or refunded.
 */
export async function reverseOrderCommissions(orderId: string) {
  const originals = await prisma.commissionTransaction.findMany({
    where: {
      type: "ORDER",
      orderId,
      reversalOfId: null,
      status: { not: "REVERSED" },
    },
  });

  if (originals.length === 0) return { reversed: 0 };

  let reversedCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const orig of originals) {
      // Check if reversal already exists
      const existingRev = await tx.commissionTransaction.findFirst({
        where: { reversalOfId: orig.id },
      });
      if (existingRev) continue;

      await tx.commissionTransaction.update({
        where: { id: orig.id },
        data: { status: "REVERSED" },
      });

      const rev = await tx.commissionTransaction.create({
        data: {
          type: "ORDER",
          beneficiaryAgentId: orig.beneficiaryAgentId,
          sourceUserId: orig.sourceUserId,
          orderId: orig.orderId,
          level: orig.level,
          baseAmount: orig.baseAmount,
          rateSnapshot: orig.rateSnapshot,
          amount: -Math.abs(orig.amount),
          status: "REVERSED",
          reversalOfId: orig.id,
          web3ProofHash: computeCommissionProofHash({
            type: "REVERSAL",
            beneficiaryAgentId: orig.beneficiaryAgentId,
            sourceUserId: orig.sourceUserId,
            orderId: orig.orderId,
            level: orig.level,
            amount: -Math.abs(orig.amount),
          }),
        },
      });

      await appendWalletLedger(tx, {
        agentId: orig.beneficiaryAgentId,
        entryType: "REVERSAL_DEBIT",
        amount: -Math.abs(orig.amount),
        refType: "ORDER",
        refId: rev.id,
        note: `Commission reversed for cancelled/refunded order`,
      });

      reversedCount++;
    }
  });

  return { reversed: reversedCount };
}

/**
 * PRD COM-05: Registration Commission Engine (up to 10 levels)
 */
export async function processRegistrationCommissions(newUserId: string) {
  const existing = await prisma.commissionTransaction.findFirst({
    where: {
      type: "REGISTRATION",
      sourceUserId: newUserId,
      reversalOfId: null,
    },
  });
  if (existing) return { created: 0 };

  const ancestors = await prisma.agentClosure.findMany({
    where: {
      descendantId: newUserId,
      depth: { gte: 1, lte: MAX_MLM_DEPTH },
    },
    include: {
      ancestor: { include: { agent: true } },
    },
    orderBy: { depth: "asc" },
  });

  if (ancestors.length === 0) return { created: 0 };

  const rules = await prisma.commissionSetting.findMany({
    where: { type: "REGISTRATION", enabled: true },
  });
  const ruleByLevel = new Map(rules.map((r) => [r.level, r]));

  let createdCount = 0;
  await prisma.$transaction(async (tx) => {
    for (const anc of ancestors) {
      const agent = anc.ancestor.agent;
      if (!agent || agent.status !== "ACTIVE") continue;

      const rule = ruleByLevel.get(anc.depth);
      if (!rule || rule.value <= 0) continue;

      const amount = Number(rule.value.toFixed(2));
      const rateSnapshot = `₹${rule.value}`;

      const comm = await tx.commissionTransaction.create({
        data: {
          type: "REGISTRATION",
          beneficiaryAgentId: agent.id,
          sourceUserId: newUserId,
          orderId: null,
          level: anc.depth,
          baseAmount: amount,
          rateSnapshot,
          amount,
          status: "APPROVED",
          web3ProofHash: computeCommissionProofHash({
            type: "REGISTRATION",
            beneficiaryAgentId: agent.id,
            sourceUserId: newUserId,
            orderId: null,
            level: anc.depth,
            amount,
          }),
        },
      });

      await appendWalletLedger(tx, {
        agentId: agent.id,
        entryType: "COMMISSION_CREDIT",
        amount,
        refType: "REGISTRATION",
        refId: comm.id,
        note: `L${anc.depth} Registration Bonus`,
      });

      createdCount++;
    }
  });

  return { created: createdCount };
}

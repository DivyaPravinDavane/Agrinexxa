import { prisma } from "@/lib/db";
import { maskMobile } from "@/lib/auth";

export const MAX_MLM_DEPTH = 10;

/**
 * Maintains the agent_closure table when a new user registers under an optional referrer.
 * Implements PRD Section 8.3:
 * Insert (X, X, 0) and for every row (A, R, d) in agent_closure where d < 10, insert (A, X, d+1).
 */
export async function bindUserClosure(userId: string, referrerId?: string | null) {
  await prisma.agentClosure.upsert({
    where: {
      ancestorId_descendantId: {
        ancestorId: userId,
        descendantId: userId,
      },
    },
    update: {},
    create: {
      ancestorId: userId,
      descendantId: userId,
      depth: 0,
    },
  });

  if (!referrerId || referrerId === userId) return;

  // Guard against circular referrals (AUTH-05)
  const wouldCycle = await prisma.agentClosure.findUnique({
    where: {
      ancestorId_descendantId: {
        ancestorId: userId,
        descendantId: referrerId,
      },
    },
  });
  if (wouldCycle) return;

  // Ensure referrer has self-closure row
  await prisma.agentClosure.upsert({
    where: {
      ancestorId_descendantId: {
        ancestorId: referrerId,
        descendantId: referrerId,
      },
    },
    update: {},
    create: {
      ancestorId: referrerId,
      descendantId: referrerId,
      depth: 0,
    },
  });

  const referrerAncestors = await prisma.agentClosure.findMany({
    where: {
      descendantId: referrerId,
      depth: { lt: MAX_MLM_DEPTH },
    },
  });

  for (const anc of referrerAncestors) {
    const newDepth = anc.depth + 1;
    if (newDepth <= MAX_MLM_DEPTH) {
      await prisma.agentClosure.upsert({
        where: {
          ancestorId_descendantId: {
            ancestorId: anc.ancestorId,
            descendantId: userId,
          },
        },
        update: { depth: newDepth },
        create: {
          ancestorId: anc.ancestorId,
          descendantId: userId,
          depth: newDepth,
        },
      });
    }
  }
}

export async function generateUniqueReferralCode(name: string): Promise<string> {
  const clean = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 5) || "AGENT";
  for (let i = 0; i < 10; i++) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const code = `AGR-${clean}${suffix}`;
    const exists = await prisma.agent.findUnique({ where: { referralCode: code } });
    if (!exists) return code;
  }
  return `AGR-${Date.now().toString(36).toUpperCase()}`;
}

export async function getDownlineStatsByLevel(ancestorUserId: string) {
  const rows = await prisma.agentClosure.groupBy({
    by: ["depth"],
    where: {
      ancestorId: ancestorUserId,
      depth: { gte: 1, lte: MAX_MLM_DEPTH },
    },
    _count: { descendantId: true },
  });

  const counts: Record<number, number> = {};
  for (let i = 1; i <= MAX_MLM_DEPTH; i++) counts[i] = 0;
  let total = 0;
  for (const r of rows) {
    counts[r.depth] = r._count.descendantId;
    total += r._count.descendantId;
  }
  return { total, counts };
}

export async function getDownlineList(
  ancestorUserId: string,
  options?: { level?: number; search?: string; maskContact?: boolean }
) {
  const depthFilter =
    options?.level && options.level >= 1 && options.level <= MAX_MLM_DEPTH
      ? options.level
      : { gte: 1, lte: MAX_MLM_DEPTH };

  const closures = await prisma.agentClosure.findMany({
    where: {
      ancestorId: ancestorUserId,
      depth: depthFilter,
    },
    include: {
      descendant: {
        include: {
          agent: true,
          _count: { select: { orders: true } },
        },
      },
    },
    orderBy: [{ depth: "asc" }],
  });

  const mask = options?.maskContact ?? true;
  const search = options?.search?.trim().toLowerCase();

  return closures
    .filter((c) => {
      if (!search) return true;
      return (
        c.descendant.name.toLowerCase().includes(search) ||
        (c.descendant.agent?.referralCode?.toLowerCase().includes(search) ?? false)
      );
    })
    .map((c) => ({
      userId: c.descendant.id,
      name: c.descendant.name,
      mobile: mask ? maskMobile(c.descendant.mobile) : c.descendant.mobile,
      email: c.descendant.email,
      level: c.depth,
      isAgent: Boolean(c.descendant.agent),
      referralCode: c.descendant.agent?.referralCode ?? null,
      status: c.descendant.agent?.status ?? c.descendant.status,
      orderCount: c.descendant._count.orders,
      joinedAt: c.descendant.createdAt.toISOString(),
    }));
}

export interface TreeNode {
  userId: string;
  name: string;
  mobile: string;
  level: number;
  isAgent: boolean;
  referralCode: string | null;
  status: string;
  orderCount: number;
  children: TreeNode[];
}

export async function getDownlineTree(
  rootUserId: string,
  maxDepth = 4,
  maskContact = true
): Promise<TreeNode | null> {
  const rootUser = await prisma.user.findUnique({
    where: { id: rootUserId },
    include: { agent: true, _count: { select: { orders: true } } },
  });
  if (!rootUser) return null;

  const closures = await prisma.agentClosure.findMany({
    where: {
      ancestorId: rootUserId,
      depth: { gte: 1, lte: maxDepth },
    },
    include: {
      descendant: {
        include: {
          agent: true,
          _count: { select: { orders: true } },
        },
      },
    },
  });

  const nodeMap = new Map<string, TreeNode>();
  const rootNode: TreeNode = {
    userId: rootUser.id,
    name: rootUser.name,
    mobile: maskContact ? maskMobile(rootUser.mobile) : rootUser.mobile,
    level: 0,
    isAgent: Boolean(rootUser.agent),
    referralCode: rootUser.agent?.referralCode ?? null,
    status: rootUser.agent?.status ?? rootUser.status,
    orderCount: rootUser._count.orders,
    children: [],
  };
  nodeMap.set(rootUser.id, rootNode);

  // Create nodes sorted by depth so parents exist before children
  const sorted = [...closures].sort((a, b) => a.depth - b.depth);
  for (const c of sorted) {
    const u = c.descendant;
    const node: TreeNode = {
      userId: u.id,
      name: u.name,
      mobile: maskContact ? maskMobile(u.mobile) : u.mobile,
      level: c.depth,
      isAgent: Boolean(u.agent),
      referralCode: u.agent?.referralCode ?? null,
      status: u.agent?.status ?? u.status,
      orderCount: u._count.orders,
      children: [],
    };
    nodeMap.set(u.id, node);

    const parentId = u.referrerId || rootUserId;
    const parentNode = nodeMap.get(parentId) || rootNode;
    parentNode.children.push(node);
  }

  return rootNode;
}

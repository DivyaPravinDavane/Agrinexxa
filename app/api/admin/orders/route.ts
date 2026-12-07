export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { processOrderCommissions, reverseOrderCommissions } from "@/lib/services/commission";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const orders = await prisma.order.findMany({
    include: {
      user: { select: { id: true, name: true, mobile: true } },
      items: { include: { product: { select: { name: true } } } },
      _count: { select: { commissions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function PATCH(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const body = await req.json();
  const { orderId, status } = body;
  const validStatuses = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];
  if (!orderId || !validStatuses.includes(status)) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "Invalid order status" } }, { status: 400 });
  }

  const before = await prisma.order.findUnique({ where: { id: orderId } });
  if (!before) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Order not found" } }, { status: 404 });
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status,
      paymentStatus: status === "DELIVERED" ? "PAID" : status === "REFUNDED" ? "REFUNDED" : before.paymentStatus,
    },
  });

  let commissionResult: unknown = null;
  if (status === "CANCELLED" || status === "REFUNDED") {
    commissionResult = await reverseOrderCommissions(orderId);
  } else {
    commissionResult = await processOrderCommissions(orderId);
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "UPDATE_ORDER_STATUS",
      entityType: "Order",
      entityId: orderId,
      beforeJson: JSON.stringify({ status: before.status }),
      afterJson: JSON.stringify({ status: updated.status, commissionResult }),
    },
  });

  return NextResponse.json({ order: updated, commissionResult });
}

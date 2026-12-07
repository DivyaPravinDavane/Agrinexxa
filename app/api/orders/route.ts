export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { processOrderCommissions } from "@/lib/services/commission";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        qty: z.number().int().min(1),
      })
    )
    .min(1),
  deliveryOption: z.enum(["STANDARD", "EXPRESS"]).default("STANDARD"),
  paymentMethod: z.enum(["COD", "UPI", "WEB3"]).default("COD"),
  web3TxHash: z.string().optional(),
  address: z.object({
    name: z.string().min(2),
    mobile: z.string().min(10),
    addressLine: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().min(5),
  }),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Login required" } }, { status: 401 });
  }

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      items: { include: { product: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      ...o,
      address: JSON.parse(o.addressJson || "{}"),
      items: o.items.map((it) => ({
        ...it,
        product: {
          ...it.product,
          images: JSON.parse(it.product.imagesJson || "[]"),
        },
      })),
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to place an order." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.errors[0].message } },
        { status: 400 }
      );
    }

    const { items, deliveryOption, paymentMethod, web3TxHash, address } = parsed.data;
    const productIds = items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });
    const prodMap = new Map(dbProducts.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItemsData: { productId: string; qty: number; price: number; commissionableAmt: number }[] = [];

    for (const item of items) {
      const prod = prodMap.get(item.productId);
      if (!prod) {
        return NextResponse.json(
          { error: { code: "INVALID_PRODUCT", message: "One or more products are unavailable." } },
          { status: 400 }
        );
      }
      const lineTotal = prod.price * item.qty;
      subtotal += lineTotal;
      orderItemsData.push({
        productId: prod.id,
        qty: item.qty,
        price: prod.price,
        commissionableAmt: lineTotal,
      });
    }

    const shipping = deliveryOption === "EXPRESS" ? 99 : 0;
    const total = subtotal + shipping;
    const orderNo = `ANX${Math.floor(1030 + Math.random() * 8900)}`;

    const order = await prisma.order.create({
      data: {
        orderNo,
        userId: user.id,
        status: "PLACED",
        subtotal,
        shipping,
        total,
        commissionableAmt: subtotal,
        paymentMethod,
        paymentStatus: paymentMethod === "COD" ? "PENDING" : "PAID",
        web3TxHash: web3TxHash || null,
        addressJson: JSON.stringify(address),
        items: { create: orderItemsData },
      },
      include: { items: { include: { product: true } } },
    });

    // Update stock
    for (const item of orderItemsData) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.qty } },
      });
    }

    // If PLACED is configured as a trigger status, run commission engine
    await processOrderCommissions(order.id);

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Failed to place order" } },
      { status: 500 }
    );
  }
}

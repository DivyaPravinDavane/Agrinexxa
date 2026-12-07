export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: { category: true },
  });

  if (!product) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Product not found" } },
      { status: 404 }
    );
  }

  const related = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      status: "ACTIVE",
    },
    take: 3,
    include: { category: true },
  });

  return NextResponse.json({
    product: {
      ...product,
      highlights: JSON.parse(product.highlightsJson || "[]"),
      images: JSON.parse(product.imagesJson || "[]"),
    },
    related: related.map((p) => ({
      ...p,
      highlights: JSON.parse(p.highlightsJson || "[]"),
      images: JSON.parse(p.imagesJson || "[]"),
    })),
  });
}

export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const category = searchParams.get("category");
  const search = searchParams.get("search")?.trim();
  const sort = searchParams.get("sort") || "featured";

  const where: Record<string, unknown> = { status: "ACTIVE" };
  if (category && category !== "all") {
    where.category = { slug: category };
  }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
    ];
  }

  let orderBy: Record<string, string> = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { price: "asc" };
  else if (sort === "price_desc") orderBy = { price: "desc" };
  else if (sort === "rating") orderBy = { rating: "desc" };

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy,
    }),
    prisma.category.findMany({
      where: { products: { some: { status: "ACTIVE" } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({
    products: products.map((p) => ({
      ...p,
      highlights: JSON.parse(p.highlightsJson || "[]"),
      images: JSON.parse(p.imagesJson || "[]"),
    })),
    categories,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin only" } }, { status: 403 });
  }

  const body = await req.json();
  const slug =
    body.slug ||
    String(body.name || "product")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
      "-" +
      Math.floor(100 + Math.random() * 900);

  const product = await prisma.product.create({
    data: {
      name: body.name,
      slug,
      categoryId: body.categoryId,
      price: Number(body.price),
      mrp: Number(body.mrp || body.price),
      stock: Number(body.stock || 50),
      description: body.description || "High quality agricultural product.",
      highlightsJson: JSON.stringify(body.highlights || ["100% Genuine Agri Nexxa Product"]),
      imagesJson: JSON.stringify(body.images || ["/images/organic-fertilizer.svg"]),
      featured: Boolean(body.featured),
    },
  });

  return NextResponse.json({ product }, { status: 201 });
}

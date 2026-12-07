import { prisma } from "../lib/db";

const UPLOAD_BASE = "https://bandhanstock.shahtechnology.com/assets/uploads";

interface SmaCategory {
  id: number;
  code: string;
  name: string;
  slug: string | null;
}

interface SmaProduct {
  id: number;
  code: string;
  name: string;
  price: string | number;
  cost: string | number;
  quantity: string | number;
  image: string | null;
  category_id: number;
  slug: string | null;
  details: string | null;
  product_details: string | null;
  featured: number | null;
  hide: number | null;
}

function stripHtml(input?: string | null): string {
  if (!input) return "";
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function toSafeSlug(raw: string | null, code: string, id: number): string {
  const base = (raw || code || `product-${id}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return base || `product-${id}`;
}

export async function syncSmaProducts() {
  const smaCategories = (await prisma.$queryRawUnsafe(
    "SELECT id, code, name, slug FROM sma_categories ORDER BY id ASC"
  )) as SmaCategory[];

  const smaProducts = (await prisma.$queryRawUnsafe(
    "SELECT id, code, name, price, cost, quantity, image, category_id, slug, details, product_details, featured, hide FROM sma_products ORDER BY id ASC"
  )) as SmaProduct[];

  // 1. Archive old demo products so only real sma_products are ACTIVE on storefront
  await prisma.product.updateMany({
    data: { status: "ARCHIVED", featured: false },
  });

  // 2. Upsert real categories from sma_categories
  const catIdMap = new Map<number, { id: string; name: string }>();
  for (const c of smaCategories) {
    const slug = toSafeSlug(c.slug, c.code, c.id);
    const icon = c.name.toLowerCase().includes("bio") ? "leaf" : "shield";
    const saved = await prisma.category.upsert({
      where: { slug },
      update: { name: c.name, icon },
      create: { name: c.name, slug, icon },
    });
    catIdMap.set(Number(c.id), { id: saved.id, name: saved.name });
  }

  // Fallback category if a product has an unmapped category_id
  const fallbackCat =
    Array.from(catIdMap.values())[0] ||
    (await prisma.category.upsert({
      where: { slug: "agri-products" },
      update: {},
      create: { name: "Agri Products", slug: "agri-products", icon: "sprout" },
    }));

  // 3. Upsert all 102 real products from sma_products
  const usedSlugs = new Set<string>();
  let synced = 0;

  for (let i = 0; i < smaProducts.length; i++) {
    const p = smaProducts[i];
    if (Number(p.hide) === 1) continue;

    let slug = toSafeSlug(p.slug, p.code, Number(p.id));
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${p.id}`;
    }
    usedSlugs.add(slug);

    const cat = catIdMap.get(Number(p.category_id)) || fallbackCat;
    const price = Math.max(1, Number(Number(p.price || 0).toFixed(2)));
    const mrp = Math.round(price * 1.15);
    const stock = Math.max(0, Math.round(Number(p.quantity || 0)));

    const cleanImg = p.image?.trim();
    const imageUrl =
      cleanImg && cleanImg !== "no_image.png" && cleanImg !== "null"
        ? `${UPLOAD_BASE}/${cleanImg}`
        : cat.name.toLowerCase().includes("bio")
        ? "/images/organic-fertilizer.svg"
        : "/images/bio-pesticide.svg";

    const rawDesc = stripHtml(p.product_details) || stripHtml(p.details);
    const description =
      rawDesc ||
      `${p.name} (${cat.name}) — SKU: ${p.code}. Genuine agricultural input supplied directly from our verified inventory with full 10-level Agri Nexxa agent commission eligibility.`;

    const highlights = [
      `Category: ${cat.name}`,
      `Product Code / SKU: ${p.code}`,
      stock > 0 ? `Live Inventory Available: ${stock} units` : "Restocking soon",
      "Eligible for 10-Level MLM Agent Commissions & Web3 Ledger Proof",
    ];

    await prisma.product.upsert({
      where: { slug },
      update: {
        name: p.name.trim(),
        categoryId: cat.id,
        price,
        mrp,
        stock,
        description,
        highlightsJson: JSON.stringify(highlights),
        imagesJson: JSON.stringify([imageUrl]),
        status: "ACTIVE",
        featured: Boolean(p.featured) || i < 12,
      },
      create: {
        name: p.name.trim(),
        slug,
        categoryId: cat.id,
        price,
        mrp,
        stock,
        rating: 4.7,
        reviewCount: 40 + (Number(p.id) % 180),
        description,
        highlightsJson: JSON.stringify(highlights),
        imagesJson: JSON.stringify([imageUrl]),
        status: "ACTIVE",
        featured: Boolean(p.featured) || i < 12,
      },
    });
    synced++;
  }

  return { categories: smaCategories.length, products: synced };
}

if (require.main === module) {
  syncSmaProducts()
    .then((res) => {
      console.log("Synced real DB products into Agri Nexxa:", res);
      process.exit(0);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}

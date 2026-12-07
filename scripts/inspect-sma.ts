import { prisma } from "../lib/db";

async function main() {
  const cols = await prisma.$queryRawUnsafe("SHOW COLUMNS FROM sma_products");
  console.log("SMA_PRODUCTS COLUMNS:", (cols as { Field: string }[]).map((c) => c.Field).join(", "));

  const cats = await prisma.$queryRawUnsafe("SELECT * FROM sma_categories LIMIT 20");
  console.log("CATEGORIES:", JSON.stringify(cats, null, 2));

  const prods = await prisma.$queryRawUnsafe(
    "SELECT id, code, name, cost, price, quantity, image, category_id, slug, details, product_details FROM sma_products LIMIT 8"
  );
  console.log("SAMPLE PRODUCTS:", JSON.stringify(prods, null, 2));

  const count = await prisma.$queryRawUnsafe("SELECT COUNT(*) as cnt FROM sma_products");
  console.log("TOTAL SMA_PRODUCTS:", count);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

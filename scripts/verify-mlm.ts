import { prisma } from "../lib/db";
import { getDownlineStatsByLevel } from "../lib/services/referral";
import { getAgentWalletSummary } from "../lib/services/wallet";

async function verify() {
  const divya = await prisma.user.findUnique({
    where: { email: "divya@gmail.com" },
    include: { agent: true },
  });
  if (!divya || !divya.agent) throw new Error("Seeded agent Divya not found!");

  const downlines = await getDownlineStatsByLevel(divya.id);
  const wallet = await getAgentWalletSummary(divya.agent.id);
  const productsCount = await prisma.product.count();
  const rulesCount = await prisma.commissionSetting.count();

  console.log("MLM Verification Summary:");
  console.log("- Products seeded:", productsCount);
  console.log("- Commission rules (L1..L10 Order + Reg):", rulesCount);
  console.log("- Divya downline total:", downlines.total, "by level:", downlines.counts);
  console.log("- Divya wallet:", wallet);
}

verify()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

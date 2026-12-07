import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { bindUserClosure } from "../lib/services/referral";
import { computeCommissionProofHash } from "../lib/web3";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Agri Nexxa database...");

  // 1. Site Settings
  const siteSettings = [
    { key: "trigger_statuses", valueJson: JSON.stringify(["DELIVERED"]) },
    { key: "min_withdrawal", valueJson: JSON.stringify(500) },
    { key: "max_withdrawal", valueJson: JSON.stringify(50000) },
    { key: "withdrawal_fee_percent", valueJson: JSON.stringify(0) },
    { key: "rate_ceiling_percent", valueJson: JSON.stringify(15) },
    { key: "hold_days", valueJson: JSON.stringify(0) },
    { key: "registration_trigger", valueJson: JSON.stringify("ON_SIGNUP") },
  ];
  for (const s of siteSettings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { valueJson: s.valueJson },
      create: s,
    });
  }

  // 2. Commission Settings (10 Levels for ORDER & REGISTRATION)
  const orderRates = [5, 3, 2, 1, 1, 0.5, 0.5, 0.5, 0.5, 0.5]; // Total 14.5% (under 15% ceiling)
  const regRates = [100, 50, 30, 20, 15, 10, 10, 5, 5, 5];

  for (let level = 1; level <= 10; level++) {
    await prisma.commissionSetting.upsert({
      where: { type_level: { type: "ORDER", level } },
      update: { value: orderRates[level - 1], valueType: "PERCENT", enabled: true },
      create: {
        type: "ORDER",
        level,
        enabled: true,
        valueType: "PERCENT",
        value: orderRates[level - 1],
      },
    });
    await prisma.commissionSetting.upsert({
      where: { type_level: { type: "REGISTRATION", level } },
      update: { value: regRates[level - 1], valueType: "FIXED", enabled: level <= 5 },
      create: {
        type: "REGISTRATION",
        level,
        enabled: level <= 5,
        valueType: "FIXED",
        value: regRates[level - 1],
      },
    });
  }

  // 3. Categories
  const categoryData = [
    { name: "Seeds", slug: "seeds", icon: "sprout" },
    { name: "Fertilizers", slug: "fertilizers", icon: "leaf" },
    { name: "Pesticides", slug: "pesticides", icon: "shield" },
    { name: "Tools", slug: "tools", icon: "wrench" },
    { name: "Irrigation", slug: "irrigation", icon: "droplets" },
  ];
  const categories: Record<string, string> = {};
  for (const c of categoryData) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon },
      create: c,
    });
    categories[c.slug] = cat.id;
  }

  // 4. Products
  const productsData = [
    {
      name: "Organic Fertilizer",
      slug: "organic-fertilizer",
      categorySlug: "fertilizers",
      price: 499,
      mrp: 699,
      stock: 185,
      rating: 4.8,
      reviewCount: 1240,
      featured: true,
      description:
        "100% organic slow-release bio-fertilizer enriched with humic acid, neem cake, and beneficial soil microbes for healthy and productive crops.",
      highlights: [
        "Boosts plant growth and root strength naturally",
        "Improves soil health and moisture retention",
        "100% Eco-friendly & chemical-free certified",
        "Suitable for vegetables, fruits, and field crops",
      ],
      images: ["/images/organic-fertilizer.svg"],
    },
    {
      name: "Hybrid Seeds",
      slug: "hybrid-seeds",
      categorySlug: "seeds",
      price: 299,
      mrp: 399,
      stock: 340,
      rating: 4.7,
      reviewCount: 860,
      featured: true,
      description:
        "High-germination climate-resilient F1 hybrid vegetable & grain seeds bred for superior Indian farm yields and disease resistance.",
      highlights: [
        "95%+ certified germination rate",
        "High resistance to leaf curl & blight",
        "Early maturity with uniform harvest",
        "Moisture-locked kraft pack for freshness",
      ],
      images: ["/images/hybrid-seeds.svg"],
    },
    {
      name: "Plant Growth Kit",
      slug: "plant-growth-kit",
      categorySlug: "fertilizers",
      price: 799,
      mrp: 1099,
      stock: 92,
      rating: 4.9,
      reviewCount: 540,
      featured: true,
      description:
        "Complete all-in-one agri starter & booster kit with seaweed extract tonic, micronutrient mix, organic potting soil, and root booster.",
      highlights: [
        "Complete 4-in-1 crop nutrition bundle",
        "Visible flowering & fruiting boost in 14 days",
        "Safe for kitchen gardens and commercial farms",
        "Includes dosage measuring cup & guide",
      ],
      images: ["/images/plant-growth-kit.svg"],
    },
    {
      name: "Bio Neem Pesticide",
      slug: "bio-neem-pesticide",
      categorySlug: "pesticides",
      price: 349,
      mrp: 450,
      stock: 210,
      rating: 4.6,
      reviewCount: 412,
      featured: true,
      description:
        "Cold-pressed 1500 PPM Azadirachtin neem oil bio-pesticide that protects crops from aphids, whiteflies, mites, and caterpillars without harming pollinators.",
      highlights: [
        "1500 PPM cold-pressed pure neem oil",
        "Broad-spectrum pest & fungal protection",
        "Safe for bees, earthworms, and humans",
        "Emulsifier-ready for instant sprayer mixing",
      ],
      images: ["/images/bio-pesticide.svg"],
    },
    {
      name: "Drip Irrigation Kit",
      slug: "drip-irrigation-kit",
      categorySlug: "irrigation",
      price: 1499,
      mrp: 1999,
      stock: 64,
      rating: 4.8,
      reviewCount: 318,
      featured: true,
      description:
        "Water-saving precision drip irrigation kit covering up to 50 plants or 1,000 sq ft bed with UV-stabilized lateral pipes and adjustable emitters.",
      highlights: [
        "Saves up to 65% water vs flood irrigation",
        "UV-resistant 16mm LLDPE tubing included",
        "Tool-free DIY installation in 20 minutes",
        "Compatible with overhead tanks & farm pumps",
      ],
      images: ["/images/drip-irrigation.svg"],
    },
    {
      name: "Carbon Steel Pruning Shears",
      slug: "pruning-shears",
      categorySlug: "tools",
      price: 449,
      mrp: 599,
      stock: 150,
      rating: 4.7,
      reviewCount: 275,
      featured: false,
      description:
        "Heavy-duty SK-5 Japanese carbon steel bypass secateurs with ergonomic non-slip grip and safety lock for effortless orchard pruning.",
      highlights: [
        "Razor-sharp SK-5 hardened steel blades",
        "Cuts branches up to 22mm cleanly",
        "Anti-fatigue spring & rubberized handle",
        "Rust-resistant Teflon blade coating",
      ],
      images: ["/images/agri-tools.svg"],
    },
    {
      name: "Vermicompost Gold 10kg",
      slug: "vermicompost-gold",
      categorySlug: "fertilizers",
      price: 599,
      mrp: 799,
      stock: 120,
      rating: 4.8,
      reviewCount: 620,
      featured: false,
      description:
        "Fine-sieved, odorless pure earthworm vermicompost rich in NPK, calcium, and natural plant growth hormones for lush foliage.",
      highlights: [
        "100% pure Eisenia fetida vermicompost",
        "Enriched with beneficial soil flora",
        "Triple-sieved fine granular texture",
        "Zero weed seeds or synthetic fillers",
      ],
      images: ["/images/organic-fertilizer.svg"],
    },
    {
      name: "Soil pH & Moisture Meter",
      slug: "soil-ph-meter",
      categorySlug: "tools",
      price: 899,
      mrp: 1199,
      stock: 80,
      rating: 4.6,
      reviewCount: 194,
      featured: false,
      description:
        "3-in-1 battery-free soil tester measuring soil pH, moisture level, and sunlight intensity instantly for smarter fertilizer planning.",
      highlights: [
        "Instant 3-in-1 pH, Moisture & Light readout",
        "No batteries required — dual metal probe",
        "Helps optimize fertilizer & water usage",
        "Compact & field-ready for daily farm checks",
      ],
      images: ["/images/agri-tools.svg"],
    },
  ];

  const productsBySlug: Record<string, { id: string; price: number }> = {};
  for (const p of productsData) {
    const prod = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        price: p.price,
        mrp: p.mrp,
        stock: p.stock,
        imagesJson: JSON.stringify(p.images),
        highlightsJson: JSON.stringify(p.highlights),
      },
      create: {
        name: p.name,
        slug: p.slug,
        categoryId: categories[p.categorySlug],
        price: p.price,
        mrp: p.mrp,
        stock: p.stock,
        rating: p.rating,
        reviewCount: p.reviewCount,
        featured: p.featured,
        description: p.description,
        highlightsJson: JSON.stringify(p.highlights),
        imagesJson: JSON.stringify(p.images),
      },
    });
    productsBySlug[p.slug] = { id: prod.id, price: prod.price };
  }

  // 5. Users & Multi-Level MLM Tree (4 levels deep)
  const adminHash = await bcrypt.hash("admin123", 10);
  const userHash = await bcrypt.hash("agent123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@agrinexxa.in" },
    update: {},
    create: {
      name: "Sneha Kulkarni",
      mobile: "9820000001",
      email: "admin@agrinexxa.in",
      passwordHash: adminHash,
      role: "SUPER_ADMIN",
      addressLine: "Agri Nexxa HQ, Baner Road",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411045",
      walletAddress: "0x90F8bf6A479f320ead074411a4B0e7944Ea8c9C1",
      mobileVerifiedAt: new Date(),
    },
  });

  // Top Demo Agent (Divya Davane from the UI mockup!)
  const divya = await prisma.user.upsert({
    where: { email: "divya@gmail.com" },
    update: {},
    create: {
      name: "Divya Davane",
      mobile: "9823456789",
      email: "divya@gmail.com",
      passwordHash: userHash,
      role: "AGENT",
      addressLine: "14 Green Valley Apt, Kothrud",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411001",
      walletAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      mobileVerifiedAt: new Date(),
    },
  });
  await bindUserClosure(divya.id, null);

  const divyaAgent = await prisma.agent.upsert({
    where: { userId: divya.id },
    update: {},
    create: {
      userId: divya.id,
      referralCode: "AGR-DIVYA",
      status: "ACTIVE",
      payoutUpi: "divya@okaxis",
      payoutBankJson: JSON.stringify({
        accountName: "Divya Davane",
        accountNo: "50100428192011",
        ifsc: "HDFC0000148",
        bankName: "HDFC Bank",
      }),
      web3Wallet: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    },
  });

  // Demo Customer (not yet an agent, for testing 1-click "Become an Agent")
  const customer = await prisma.user.upsert({
    where: { email: "farmer@agrinexxa.in" },
    update: {},
    create: {
      name: "Kiran Deshpande",
      mobile: "9811223344",
      email: "farmer@agrinexxa.in",
      passwordHash: userHash,
      role: "CUSTOMER",
      referrerId: divya.id,
      addressLine: "Plot 22, Nashik Road",
      city: "Nashik",
      state: "Maharashtra",
      pincode: "422101",
      mobileVerifiedAt: new Date(),
    },
  });
  await bindUserClosure(customer.id, divya.id);

  // Build rich 3-level downline under Divya
  const treeSpec = [
    // Level 1 (under Divya)
    { key: "l1_1", name: "Ramesh Patil", mobile: "9876543210", email: "ramesh@agrinexxa.in", parent: "divya", code: "AGR-RAMESH", isAgent: true },
    { key: "l1_2", name: "Anjali Deshmukh", mobile: "9876543211", email: "anjali@agrinexxa.in", parent: "divya", code: "AGR-ANJALI", isAgent: true },
    { key: "l1_3", name: "Vikram Jadhav", mobile: "9876543212", email: "vikram@agrinexxa.in", parent: "divya", code: "AGR-VIKRAM", isAgent: true },
    // Level 2
    { key: "l2_1", name: "Suresh More", mobile: "9876543221", email: "suresh@agrinexxa.in", parent: "l1_1", code: "AGR-SURESH", isAgent: true },
    { key: "l2_2", name: "Kavita Pawar", mobile: "9876543222", email: "kavita@agrinexxa.in", parent: "l1_1", code: "AGR-KAVITA", isAgent: true },
    { key: "l2_3", name: "Prakash Shinde", mobile: "9876543223", email: "prakash@agrinexxa.in", parent: "l1_2", code: "AGR-PRAKASH", isAgent: true },
    { key: "l2_4", name: "Meena Joshi", mobile: "9876543224", email: "meena@agrinexxa.in", parent: "l1_2", code: "AGR-MEENA", isAgent: true },
    { key: "l2_5", name: "Nitin Sawant", mobile: "9876543225", email: "nitin@agrinexxa.in", parent: "l1_3", code: "AGR-NITIN", isAgent: true },
    { key: "l2_6", name: "Pooja Chavan", mobile: "9876543226", email: "pooja@agrinexxa.in", parent: "l1_3", code: "AGR-POOJA", isAgent: true },
    // Level 3
    { key: "l3_1", name: "Santosh Kale", mobile: "9876543231", email: "santosh@agrinexxa.in", parent: "l2_1", code: "AGR-SANTOSH", isAgent: true },
    { key: "l3_2", name: "Deepak Bhosale", mobile: "9876543232", email: "deepak@agrinexxa.in", parent: "l2_2", code: null, isAgent: false },
    { key: "l3_3", name: "Sunita Gaikwad", mobile: "9876543233", email: "sunita@agrinexxa.in", parent: "l2_3", code: "AGR-SUNITA", isAgent: true },
    { key: "l3_4", name: "Ganesh Mane", mobile: "9876543234", email: "ganesh@agrinexxa.in", parent: "l2_5", code: null, isAgent: false },
  ];

  const userMap: Record<string, string> = { divya: divya.id };
  const agentMap: Record<string, string> = { divya: divyaAgent.id };

  for (const spec of treeSpec) {
    const parentId = userMap[spec.parent];
    const u = await prisma.user.upsert({
      where: { mobile: spec.mobile },
      update: {},
      create: {
        name: spec.name,
        mobile: spec.mobile,
        email: spec.email,
        passwordHash: userHash,
        role: spec.isAgent ? "AGENT" : "CUSTOMER",
        referrerId: parentId,
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        mobileVerifiedAt: new Date(),
      },
    });
    userMap[spec.key] = u.id;
    await bindUserClosure(u.id, parentId);

    if (spec.isAgent && spec.code) {
      const ag = await prisma.agent.upsert({
        where: { userId: u.id },
        update: {},
        create: {
          userId: u.id,
          referralCode: spec.code,
          status: "ACTIVE",
          payoutUpi: `${spec.key}@okicici`,
        },
      });
      agentMap[spec.key] = ag.id;
    }
  }

  // 6. Seed Orders, Commissions, Ledger & Withdrawals (only if no orders exist yet)
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const addr = JSON.stringify({
      name: "Divya Davane",
      mobile: "9823456789",
      addressLine: "14 Green Valley Apt, Kothrud",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411001",
    });

    // Divya's personal orders (matching mockup: #ANX1024, #ANX1023, #ANX1022)
    await prisma.order.create({
      data: {
        orderNo: "ANX1024",
        userId: divya.id,
        status: "DELIVERED",
        subtotal: 798,
        total: 798,
        commissionableAmt: 798,
        paymentMethod: "UPI",
        paymentStatus: "PAID",
        addressJson: addr,
        createdAt: new Date("2026-12-07T09:00:00Z"),
        items: {
          create: [
            { productId: productsBySlug["organic-fertilizer"].id, qty: 1, price: 499, commissionableAmt: 499 },
            { productId: productsBySlug["hybrid-seeds"].id, qty: 1, price: 299, commissionableAmt: 299 },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNo: "ANX1023",
        userId: divya.id,
        status: "SHIPPED",
        subtotal: 499,
        total: 499,
        commissionableAmt: 499,
        paymentMethod: "COD",
        paymentStatus: "PENDING",
        addressJson: addr,
        createdAt: new Date("2026-12-01T11:30:00Z"),
        items: {
          create: [
            { productId: productsBySlug["organic-fertilizer"].id, qty: 1, price: 499, commissionableAmt: 499 },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNo: "ANX1022",
        userId: divya.id,
        status: "DELIVERED",
        subtotal: 299,
        total: 299,
        commissionableAmt: 299,
        paymentMethod: "WEB3",
        paymentStatus: "PAID",
        web3TxHash: "0x9b4f8c2a1e7d6b5f3a9c8e2d1f4a6b8c0e2d4f6a8b0c2d4e6f8a0b2c4d6e8f0a",
        addressJson: addr,
        createdAt: new Date("2026-11-25T15:10:00Z"),
        items: {
          create: [
            { productId: productsBySlug["hybrid-seeds"].id, qty: 1, price: 299, commissionableAmt: 299 },
          ],
        },
      },
    });

    // Downline orders that generate realistic multi-level commissions for Divya
    const downlineOrders = [
      { orderNo: "ANX1025", buyerKey: "l1_1", prod: "drip-irrigation-kit", qty: 4, status: "DELIVERED", date: "2026-12-06T10:00:00Z" },
      { orderNo: "ANX1026", buyerKey: "l2_1", prod: "plant-growth-kit", qty: 5, status: "DELIVERED", date: "2026-12-04T14:00:00Z" },
      { orderNo: "ANX1027", buyerKey: "l3_1", prod: "organic-fertilizer", qty: 6, status: "DELIVERED", date: "2026-11-28T12:00:00Z" },
      { orderNo: "ANX1028", buyerKey: "l1_2", prod: "soil-ph-meter", qty: 2, status: "PLACED", date: "2026-12-07T14:20:00Z" },
    ];

    const createdDownlineOrders: { id: string; orderNo: string; buyerId: string; total: number; status: string; date: Date }[] = [];

    for (const o of downlineOrders) {
      const prod = productsBySlug[o.prod];
      const total = prod.price * o.qty;
      const ord = await prisma.order.create({
        data: {
          orderNo: o.orderNo,
          userId: userMap[o.buyerKey],
          status: o.status,
          subtotal: total,
          total,
          commissionableAmt: total,
          paymentMethod: "UPI",
          paymentStatus: o.status === "DELIVERED" ? "PAID" : "PENDING",
          addressJson: addr,
          createdAt: new Date(o.date),
          items: {
            create: [
              { productId: prod.id, qty: o.qty, price: prod.price, commissionableAmt: total },
            ],
          },
        },
      });
      createdDownlineOrders.push({
        id: ord.id,
        orderNo: ord.orderNo,
        buyerId: userMap[o.buyerKey],
        total,
        status: o.status,
        date: new Date(o.date),
      });
    }

    // Seed Divya's rich commission history & wallet ledger matching the mockup (~₹18,200 total, ₹12,450 available, ₹2,000 pending)
    const seededComms = [
      { type: "ORDER", source: userMap["l1_1"], orderId: createdDownlineOrders[0].id, level: 1, base: 16000, rate: "5%", amount: 800, date: "2026-12-07T08:30:00Z" },
      { type: "REGISTRATION", source: userMap["l1_2"], orderId: null, level: 1, base: 500, rate: "₹500", amount: 500, date: "2026-12-01T09:15:00Z" },
      { type: "ORDER", source: userMap["l1_3"], orderId: null, level: 1, base: 84000, rate: "5%", amount: 4200, date: "2026-11-22T10:00:00Z" },
      { type: "ORDER", source: userMap["l2_1"], orderId: createdDownlineOrders[1].id, level: 2, base: 106666, rate: "3%", amount: 3200, date: "2026-11-12T10:00:00Z" },
      { type: "ORDER", source: userMap["l3_1"], orderId: createdDownlineOrders[2].id, level: 3, base: 105000, rate: "2%", amount: 2100, date: "2026-10-18T10:00:00Z" },
      { type: "ORDER", source: userMap["l1_1"], orderId: null, level: 1, base: 78000, rate: "5%", amount: 3900, date: "2026-09-14T10:00:00Z" },
      { type: "ORDER", source: userMap["l2_3"], orderId: null, level: 2, base: 100000, rate: "3%", amount: 3000, date: "2026-08-19T10:00:00Z" },
      { type: "REGISTRATION", source: userMap["l1_1"], orderId: null, level: 1, base: 500, rate: "₹500", amount: 500, date: "2026-07-10T10:00:00Z" },
    ];

    let runningBalance = 0;
    // Insert chronologically from oldest to newest
    const chrono = [...seededComms].reverse();
    for (const c of chrono) {
      const proof = computeCommissionProofHash({
        type: c.type,
        beneficiaryAgentId: divyaAgent.id,
        sourceUserId: c.source,
        orderId: c.orderId,
        level: c.level,
        amount: c.amount,
      });
      const commRow = await prisma.commissionTransaction.create({
        data: {
          type: c.type,
          beneficiaryAgentId: divyaAgent.id,
          sourceUserId: c.source,
          orderId: c.orderId,
          level: c.level,
          baseAmount: c.base,
          rateSnapshot: c.rate,
          amount: c.amount,
          status: "APPROVED",
          web3ProofHash: proof,
          createdAt: new Date(c.date),
        },
      });
      runningBalance += c.amount;
      await prisma.walletLedger.create({
        data: {
          agentId: divyaAgent.id,
          entryType: "COMMISSION_CREDIT",
          amount: c.amount,
          balanceAfter: runningBalance,
          refType: c.type,
          refId: commRow.id,
          note: `L${c.level} ${c.type === "ORDER" ? "Order Commission" : "Registration Bonus"} (${c.rate})`,
          createdAt: new Date(c.date),
        },
      });
    }

    // Seed Withdrawals matching mockup (Paid ₹2,000, Approved ₹1,500, Pending ₹2,250 -> leaves ₹12,450 available!)
    const payoutSnap = JSON.stringify({ upi: "divya@okaxis", web3Wallet: divyaAgent.web3Wallet });

    // 1. Paid ₹2,000 on 10 Nov 2026
    const w1 = await prisma.withdrawal.create({
      data: {
        agentId: divyaAgent.id,
        amount: 2000,
        fee: 0,
        netAmount: 2000,
        method: "UPI",
        status: "PAID",
        payoutSnapshotJson: payoutSnap,
        txnReference: "UTR431582910442",
        adminId: admin.id,
        remarks: "Transferred via Axis UPI",
        requestedAt: new Date("2026-11-10T10:00:00Z"),
        processedAt: new Date("2026-11-10T15:00:00Z"),
      },
    });
    runningBalance -= 2000;
    await prisma.walletLedger.create({
      data: {
        agentId: divyaAgent.id,
        entryType: "WITHDRAWAL_LOCK",
        amount: -2000,
        balanceAfter: runningBalance,
        refType: "WITHDRAWAL",
        refId: w1.id,
        note: "Withdrawal request locked",
        createdAt: new Date("2026-11-10T10:00:00Z"),
      },
    });

    // 2. Approved ₹1,750 on 20 Nov 2026
    const w2 = await prisma.withdrawal.create({
      data: {
        agentId: divyaAgent.id,
        amount: 1750,
        fee: 0,
        netAmount: 1750,
        method: "WEB3",
        status: "APPROVED",
        payoutSnapshotJson: payoutSnap,
        adminId: admin.id,
        remarks: "Queued for Web3 settlement",
        requestedAt: new Date("2026-11-20T11:00:00Z"),
      },
    });
    runningBalance -= 1750;
    await prisma.walletLedger.create({
      data: {
        agentId: divyaAgent.id,
        entryType: "WITHDRAWAL_LOCK",
        amount: -1750,
        balanceAfter: runningBalance,
        refType: "WITHDRAWAL",
        refId: w2.id,
        note: "Withdrawal request locked (Web3)",
        createdAt: new Date("2026-11-20T11:00:00Z"),
      },
    });

    // 3. Pending ₹2,000 on 01 Dec 2026
    const w3 = await prisma.withdrawal.create({
      data: {
        agentId: divyaAgent.id,
        amount: 2000,
        fee: 0,
        netAmount: 2000,
        method: "UPI",
        status: "PENDING",
        payoutSnapshotJson: payoutSnap,
        requestedAt: new Date("2026-12-01T14:00:00Z"),
      },
    });
    runningBalance -= 2000;
    await prisma.walletLedger.create({
      data: {
        agentId: divyaAgent.id,
        entryType: "WITHDRAWAL_LOCK",
        amount: -2000,
        balanceAfter: runningBalance,
        refType: "WITHDRAWAL",
        refId: w3.id,
        note: "Withdrawal request locked (Pending Admin)",
        createdAt: new Date("2026-12-01T14:00:00Z"),
      },
    });

    // Seed Audit Log
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "SEED_INITIAL_COMMISSION_RULES",
        entityType: "CommissionSetting",
        entityId: "ALL",
        afterJson: JSON.stringify({ orderRates, regRates }),
      },
    });
  }

  console.log("Agri Nexxa seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

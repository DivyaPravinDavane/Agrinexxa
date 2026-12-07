export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getSiteConfig } from "@/lib/services/commission";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const [rules, config] = await Promise.all([
    prisma.commissionSetting.findMany({ orderBy: [{ type: "asc" }, { level: "asc" }] }),
    getSiteConfig(),
  ]);

  return NextResponse.json({
    orderRules: rules.filter((r) => r.type === "ORDER"),
    registrationRules: rules.filter((r) => r.type === "REGISTRATION"),
    config,
  });
}

export async function PUT(req: NextRequest) {
  const admin = await getSessionUser();
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Admin access required" } }, { status: 403 });
  }

  const body = await req.json();
  const { rules, triggerStatuses, minWithdrawal, rateCeilingPercent } = body;

  if (Array.isArray(rules)) {
    for (const r of rules) {
      await prisma.commissionSetting.upsert({
        where: { type_level: { type: r.type, level: Number(r.level) } },
        update: {
          enabled: Boolean(r.enabled),
          valueType: r.valueType === "FIXED" ? "FIXED" : "PERCENT",
          value: Math.max(0, Number(r.value || 0)),
          version: { increment: 1 },
        },
        create: {
          type: r.type,
          level: Number(r.level),
          enabled: Boolean(r.enabled),
          valueType: r.valueType === "FIXED" ? "FIXED" : "PERCENT",
          value: Math.max(0, Number(r.value || 0)),
        },
      });
    }
  }

  if (Array.isArray(triggerStatuses)) {
    await prisma.siteSetting.upsert({
      where: { key: "trigger_statuses" },
      update: { valueJson: JSON.stringify(triggerStatuses) },
      create: { key: "trigger_statuses", valueJson: JSON.stringify(triggerStatuses) },
    });
  }
  if (minWithdrawal !== undefined) {
    await prisma.siteSetting.upsert({
      where: { key: "min_withdrawal" },
      update: { valueJson: JSON.stringify(Number(minWithdrawal)) },
      create: { key: "min_withdrawal", valueJson: JSON.stringify(Number(minWithdrawal)) },
    });
  }
  if (rateCeilingPercent !== undefined) {
    await prisma.siteSetting.upsert({
      where: { key: "rate_ceiling_percent" },
      update: { valueJson: JSON.stringify(Number(rateCeilingPercent)) },
      create: { key: "rate_ceiling_percent", valueJson: JSON.stringify(Number(rateCeilingPercent)) },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "UPDATE_COMMISSION_SETTINGS",
      entityType: "CommissionSetting",
      entityId: "BATCH",
      afterJson: JSON.stringify({ triggerStatuses, minWithdrawal, rateCeilingPercent }),
    },
  });

  return NextResponse.json({ ok: true });
}

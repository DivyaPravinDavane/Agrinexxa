export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { signSession, SESSION_COOKIE, REF_COOKIE } from "@/lib/auth";
import { bindUserClosure } from "@/lib/services/referral";
import { processRegistrationCommissions } from "@/lib/services/commission";

const registerSchema = z.object({
  name: z.string().min(2, "Name is required"),
  mobile: z.string().min(10, "Valid 10-digit mobile number required"),
  email: z.string().email().optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  referralCode: z.string().optional(),
  walletAddress: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.errors[0].message } },
        { status: 400 }
      );
    }

    const { name, mobile, email, password, walletAddress } = parsed.data;
    const cleanEmail = email?.trim() ? email.trim().toLowerCase() : null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { mobile: mobile.trim() },
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
        ],
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: { code: "DUPLICATE_USER", message: "An account with this mobile or email already exists." } },
        { status: 409 }
      );
    }

    // Resolve referrer from explicit code OR 30-day ref cookie (AUTH-03)
    const cookieRef = req.cookies.get(REF_COOKIE)?.value;
    const refCodeToUse = (parsed.data.referralCode?.trim() || cookieRef || "").toUpperCase();

    let referrerId: string | null = null;
    if (refCodeToUse) {
      const refAgent = await prisma.agent.findUnique({
        where: { referralCode: refCodeToUse },
      });
      if (refAgent && refAgent.status === "ACTIVE") {
        referrerId = refAgent.userId;
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        mobile: mobile.trim(),
        email: cleanEmail,
        passwordHash,
        role: "CUSTOMER",
        referrerId,
        walletAddress: walletAddress?.trim() || null,
        mobileVerifiedAt: new Date(),
      },
    });

    // Maintain 10-level closure table
    await bindUserClosure(user.id, referrerId);

    // Fire registration commissions up the 10-level chain
    if (referrerId) {
      await processRegistrationCommissions(user.id);
    }

    const token = await signSession({
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
        role: user.role,
        referrerId: user.referrerId,
      },
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Failed to register user" } },
      { status: 500 }
    );
  }
}

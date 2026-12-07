export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { signSession, SESSION_COOKIE } from "@/lib/auth";

const loginSchema = z.object({
  identifier: z.string().min(3, "Mobile or email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.errors[0].message } },
        { status: 400 }
      );
    }

    const idTrim = parsed.data.identifier.trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: idTrim.toLowerCase() }, { mobile: idTrim }],
      },
      include: { agent: true },
    });

    if (!user || user.status === "DELETED") {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Invalid email/mobile or password." } },
        { status: 401 }
      );
    }

    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Invalid email/mobile or password." } },
        { status: 401 }
      );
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
        walletAddress: user.walletAddress,
        agent: user.agent,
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
    console.error("Login error:", err);
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Login failed" } },
      { status: 500 }
    );
  }
}

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "agrinexxa-super-secret-jwt-key-change-in-production-2026"
);

export const SESSION_COOKIE = "agrinexxa_session";
export const REF_COOKIE = "agrinexxa_ref";

export interface SessionPayload {
  userId: string;
  role: string;
  name: string;
  email?: string | null;
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return {
      userId: String(payload.userId),
      role: String(payload.role),
      name: String(payload.name),
      email: payload.email ? String(payload.email) : null,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySession(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { agent: true },
  });
  if (!user || user.status === "DELETED") return null;
  return user;
}

export function maskMobile(mobile: string): string {
  if (!mobile || mobile.length < 6) return mobile;
  return `${mobile.slice(0, 2)}******${mobile.slice(-2)}`;
}

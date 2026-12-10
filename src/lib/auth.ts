import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";
import {
  buildMemberCapabilities,
  MemberCapability,
  UserRole,
} from "./constants";

export const SESSION_COOKIE_NAME = "guardian_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getJwtSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "test" || process.env.VITEST) {
      return new TextEncoder().encode("guardian-vitest-ephemeral-secret-key-0123456789");
    }
    throw new Error("SESSION_SECRET environment variable must be at least 16 characters.");
  }
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  /** Base identity role. Responders always have role MEMBER. */
  role: UserRole;
  /** Case-routing scope for staff administration only; never member identity. */
  institutionScope: string;
  sessionId: string;
  /** Voluntary responder capability state, separate from the base role. */
  responderVerificationStatus: string | null;
  responderIsAvailable: boolean;
  responderProfileId: string | null;
  capabilities: MemberCapability[];
  preferredLanguage: "en" | "id";
  reducedMotion: boolean;
  soundAlertsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  hasSafePin: boolean;
  nearbyAlertsEnabled: boolean;
}

export async function createSessionForUser(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const session = await prisma.session.create({
    data: { userId, expiresAt },
  });

  const token = await new SignJWT({ sid: session.id, uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getJwtSecret());

  return { token, expiresAt };
}

export function getSessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  try {
    const store = await cookies();
    store.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(expiresAt));
  } catch {
    // No-op when executed outside Next.js AsyncLocalStorage request scope (e.g. unit tests).
  }
}

export async function clearSessionCookie() {
  try {
    const store = await cookies();
    store.delete(SESSION_COOKIE_NAME);
  } catch {
    // No-op outside Next.js request scope.
  }
}

export async function verifySessionToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const sid = typeof payload.sid === "string" ? payload.sid : null;
    if (!sid) return null;

    const session = await prisma.session.findUnique({
      where: { id: sid },
      include: {
        user: {
          include: {
            responderProfile: {
              select: {
                id: true,
                verificationStatus: true,
                isAvailable: true,
              },
            },
          },
        },
      },
    });

    if (!session || session.expiresAt.getTime() <= Date.now()) {
      if (session) {
        await prisma.session.delete({ where: { id: sid } }).catch(() => {});
      }
      return null;
    }

    const responderVerificationStatus =
      session.user.responderProfile?.verificationStatus ?? null;

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role as UserRole,
      institutionScope: session.user.institutionScope,
      sessionId: session.id,
      responderVerificationStatus,
      responderIsAvailable: Boolean(
        session.user.responderProfile?.isAvailable
      ),
      responderProfileId: session.user.responderProfile?.id ?? null,
      capabilities: buildMemberCapabilities(
        session.user.role as UserRole,
        responderVerificationStatus
      ),
      preferredLanguage:
        session.user.preferredLanguage === "id" ? "id" : "en",
      reducedMotion: Boolean(session.user.reducedMotion),
      soundAlertsEnabled: Boolean(session.user.soundAlertsEnabled),
      browserNotificationsEnabled: Boolean(
        session.user.browserNotificationsEnabled
      ),
      hasSafePin: Boolean(session.user.safePinHash),
      nearbyAlertsEnabled: Boolean(session.user.nearbyAlertsEnabled),
    };
  } catch {
    return null;
  }
}

export async function getSessionUserFromRequest(req: Request): Promise<AuthUser | null> {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  const token = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
  return verifySessionToken(token);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function canVerifyResponders(role: UserRole): boolean {
  return role === "SUPER_ADMIN";
}

export function canManageCommunity(role: UserRole): boolean {
  return role === "COMMUNITY_LEADER" || role === "SUPER_ADMIN";
}

export function canReviewCommunityProposals(role: UserRole): boolean {
  return role === "SUPER_ADMIN";
}

export function canManageCases(role: UserRole): boolean {
  return role === "CASE_HANDLER" || role === "SUPER_ADMIN";
}

export function canViewAuditLogs(role: UserRole): boolean {
  return role === "SUPER_ADMIN";
}

/**
 * Responder capability is verification-based, not role-based.
 * A suspended/rejected profile immediately loses capability even if the
 * session was created while it was still VERIFIED.
 */
export function isVerifiedResponder(user: AuthUser): boolean {
  return user.responderVerificationStatus === "VERIFIED";
}

export function isVerifiedAndAvailableResponder(user: AuthUser): boolean {
  return isVerifiedResponder(user) && user.responderIsAvailable;
}

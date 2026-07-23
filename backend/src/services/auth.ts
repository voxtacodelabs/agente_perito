import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { db } from "../db/client.js";
import { refreshTokens } from "../db/schema.js";
import { eq } from "drizzle-orm";

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL_DAYS = 30;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set. Refusing to sign tokens with an empty secret.");
  }
  return secret;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export interface AccessTokenPayload {
  sub: number; // userId
  role: "user" | "admin";
  plan: "free" | "pro" | "enterprise";
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: ACCESS_TOKEN_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, getJwtSecret()) as unknown as AccessTokenPayload;
}

/**
 * Refresh tokens are opaque random strings; only their SHA-256 hash is stored,
 * so a leaked database dump cannot be used to mint new sessions.
 */
export async function issueRefreshToken(userId: number): Promise<string> {
  const raw = crypto.randomBytes(48).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(refreshTokens).values({ userId, tokenHash, expiresAt });
  return raw;
}

export async function consumeRefreshToken(raw: string): Promise<number | null> {
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  const row = await db.query.refreshTokens.findFirst({
    where: (rt, { eq: eqOp, and, isNull, gt }) =>
      and(eqOp(rt.tokenHash, tokenHash), isNull(rt.revokedAt), gt(rt.expiresAt, new Date())),
  });
  if (!row) return null;

  // Rotate: revoke the used token so it cannot be replayed.
  await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.id, row.id));
  return row.userId;
}

export async function revokeAllRefreshTokens(userId: number): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.userId, userId));
}

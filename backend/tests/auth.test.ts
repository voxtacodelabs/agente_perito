import { describe, it, expect, beforeAll } from "vitest";
import { hashPassword, verifyPassword, signAccessToken, verifyAccessToken } from "../src/services/auth.js";

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret-do-not-use-in-production";
});

describe("password hashing", () => {
  it("hashes and verifies a correct password", async () => {
    const hash = await hashPassword("Trabalhista#2026");
    expect(await verifyPassword("Trabalhista#2026", hash)).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("Trabalhista#2026");
    expect(await verifyPassword("senha-errada", hash)).toBe(false);
  });
});

describe("access tokens", () => {
  it("round-trips the payload through sign/verify", () => {
    const token = signAccessToken({ sub: 42, role: "user", plan: "pro" });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe(42);
    expect(payload.role).toBe("user");
    expect(payload.plan).toBe("pro");
  });

  it("throws for a tampered token", () => {
    const token = signAccessToken({ sub: 1, role: "user", plan: "free" });
    expect(() => verifyAccessToken(token + "tampered")).toThrow();
  });
});

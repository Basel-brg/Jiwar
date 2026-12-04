import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  SESSION_TTL_SECONDS,
  isSessionVersionCurrent,
  signSessionToken,
  verifySessionToken,
} from "@/features/auth/server/session-token";

const SECRET = "unit-test-secret-unit-test-secret-1234";
const NOW = 1_800_000_000;

describe("session token with sv", () => {
  it("round-trips uid and sessionVersion", () => {
    const token = signSessionToken({ userId: "u1", sessionVersion: 3 }, SECRET, NOW);
    expect(verifySessionToken(token, SECRET, NOW + 10)).toEqual({ userId: "u1", sessionVersion: 3 });
  });

  it("rejects a wrong secret and tampered payloads", () => {
    const token = signSessionToken({ userId: "u1", sessionVersion: 0 }, SECRET, NOW);
    expect(verifySessionToken(token, "another-secret-another-secret-0000", NOW)).toBeNull();
    const [, sig] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ uid: "admin", sv: 0, exp: NOW + SESSION_TTL_SECONDS })
    ).toString("base64url");
    expect(verifySessionToken(`${forged}.${sig}`, SECRET, NOW)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const token = signSessionToken({ userId: "u1", sessionVersion: 0 }, SECRET, NOW);
    expect(verifySessionToken(token, SECRET, NOW + SESSION_TTL_SECONDS + 1)).toBeNull();
  });

  it("rejects legacy tokens without sv", () => {
    const payload = Buffer.from(JSON.stringify({ uid: "u1", exp: NOW + 1000 })).toString("base64url");
    const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
    expect(verifySessionToken(`${payload}.${sig}`, SECRET, NOW)).toBeNull();
  });

  it("rejects malformed input", () => {
    expect(verifySessionToken(undefined, SECRET, NOW)).toBeNull();
    expect(verifySessionToken("garbage", SECRET, NOW)).toBeNull();
  });

  it("detects sessionVersion mismatch (revoked session)", () => {
    expect(isSessionVersionCurrent(2, 2)).toBe(true);
    expect(isSessionVersionCurrent(2, 3)).toBe(false);
    expect(isSessionVersionCurrent(0, 1)).toBe(false);
  });
});

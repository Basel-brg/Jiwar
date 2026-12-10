import { describe, expect, it } from "vitest";
import {
  base64MatchesMime,
  decodeBase64Header,
  detectMimeFromBytes,
} from "@/lib/file-signature";

const PDF = Buffer.from("%PDF-1.7\n%âãÏÓ").toString("base64");
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString("base64");
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46]).toString("base64");
const TEXT = Buffer.from("hello world, definitely not a pdf").toString("base64");

describe("detectMimeFromBytes", () => {
  it("detects PDF, PNG and JPEG", () => {
    expect(detectMimeFromBytes(Buffer.from("%PDF-1.4"))).toBe("application/pdf");
    expect(detectMimeFromBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectMimeFromBytes(Buffer.from([0xff, 0xd8, 0xff]))).toBe("image/jpeg");
  });
  it("returns null for unknown or truncated input", () => {
    expect(detectMimeFromBytes(Buffer.from("GIF89a"))).toBeNull();
    expect(detectMimeFromBytes(Buffer.from([0x89, 0x50, 0x4e]))).toBeNull();
    expect(detectMimeFromBytes(Buffer.from([]))).toBeNull();
  });
});

describe("base64MatchesMime", () => {
  it("accepts matching signatures", () => {
    expect(base64MatchesMime(PDF, "application/pdf")).toBe(true);
    expect(base64MatchesMime(PNG, "image/png")).toBe(true);
    expect(base64MatchesMime(JPEG, "image/jpeg")).toBe(true);
  });
  it("rejects a mismatch between declared mime and bytes", () => {
    expect(base64MatchesMime(PNG, "application/pdf")).toBe(false);
    expect(base64MatchesMime(PDF, "image/jpeg")).toBe(false);
    expect(base64MatchesMime(TEXT, "application/pdf")).toBe(false);
  });
  it("rejects invalid base64", () => {
    expect(decodeBase64Header("@@@@@@@@")).toBeNull();
    expect(base64MatchesMime("", "application/pdf")).toBe(false);
  });
});

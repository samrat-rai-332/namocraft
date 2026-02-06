import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("password helpers", () => {
  it("hashes password with salt", () => {
    const hash = hashPassword("MyStrongPass123!");
    expect(hash).toContain(":");
  });

  it("verifies valid password and rejects invalid password", () => {
    const hash = hashPassword("MyStrongPass123!");

    expect(verifyPassword("MyStrongPass123!", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("rejects malformed stored hashes", () => {
    expect(verifyPassword("abc", "malformed")).toBe(false);
  });
});

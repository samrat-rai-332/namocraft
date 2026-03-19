import { describe, expect, it } from "vitest";
import { computeLoyaltyTier, pointsFromOrderTotal, toReferralCode } from "@/lib/loyalty";

describe("loyalty helpers", () => {
  it("converts order cents to points", () => {
    expect(pointsFromOrderTotal(2599)).toBe(25);
  });

  it("computes tiers", () => {
    expect(computeLoyaltyTier(100)).toBe("bronze");
    expect(computeLoyaltyTier(500)).toBe("silver");
    expect(computeLoyaltyTier(1400)).toBe("gold");
  });

  it("creates referral code", () => {
    const code = toReferralCode("hello.user@example.com");
    expect(code.length).toBeGreaterThanOrEqual(8);
  });
});

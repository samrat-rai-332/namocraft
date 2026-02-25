import { describe, expect, it } from "vitest";
import {
  computeCouponDiscountCents,
  normalizeCouponCode,
  validateCouponEligibility,
} from "@/lib/coupons";
import type { Coupon } from "@/db/schema";

function buildCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: 1,
    code: "WELCOME10",
    description: "10 percent off",
    discountType: "percentage",
    discountValue: 10,
    minSubtotalCents: 0,
    minMarginPct: 0,
    maxUses: null,
    usedCount: 0,
    startsAt: null,
    endsAt: null,
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("coupon helpers", () => {
  it("normalizes coupon codes", () => {
    expect(normalizeCouponCode(" welcome10 ")).toBe("WELCOME10");
  });

  it("computes percentage and fixed discounts", () => {
    expect(computeCouponDiscountCents(buildCoupon({ discountType: "percentage", discountValue: 15 }), 10000)).toBe(1500);
    expect(computeCouponDiscountCents(buildCoupon({ discountType: "fixed", discountValue: 1200 }), 10000)).toBe(1200);
  });

  it("rejects inactive or min-subtotal unmet coupons", () => {
    const inactive = validateCouponEligibility(buildCoupon({ isActive: false }), 5000);
    expect(inactive.valid).toBe(false);

    const minSubtotal = validateCouponEligibility(buildCoupon({ minSubtotalCents: 6000 }), 5000);
    expect(minSubtotal.valid).toBe(false);
  });
});

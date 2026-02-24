import { Coupon } from "@/db/schema";

export type CouponValidationResult =
  | { valid: true; coupon: Coupon }
  | { valid: false; reason: string };

export interface CouponValidationOptions {
  projectedMarginPct?: number;
}

export function normalizeCouponCode(raw: string) {
  return raw.trim().toUpperCase();
}

export function validateCouponEligibility(
  coupon: Coupon,
  subtotalCents: number,
  options: CouponValidationOptions = {}
): CouponValidationResult {
  const now = new Date();

  if (!coupon.isActive) {
    return { valid: false, reason: "Coupon is inactive" };
  }

  if ((coupon.minSubtotalCents || 0) > subtotalCents) {
    return { valid: false, reason: "Minimum order subtotal not met" };
  }

  if (coupon.startsAt && now < coupon.startsAt) {
    return { valid: false, reason: "Coupon is not active yet" };
  }

  if (coupon.endsAt && now > coupon.endsAt) {
    return { valid: false, reason: "Coupon has expired" };
  }

  if (coupon.maxUses !== null && coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, reason: "Coupon usage limit reached" };
  }

  const minMarginPct = coupon.minMarginPct || 0;
  if (minMarginPct > 0) {
    if (typeof options.projectedMarginPct !== "number") {
      return { valid: false, reason: "Coupon is not eligible for this cart" };
    }
    if (options.projectedMarginPct < minMarginPct) {
      return {
        valid: false,
        reason: `Coupon requires at least ${minMarginPct}% projected margin`,
      };
    }
  }

  return { valid: true, coupon };
}

export function computeCouponDiscountCents(coupon: Coupon, subtotalCents: number) {
  if (subtotalCents <= 0) return 0;

  if (coupon.discountType === "percentage") {
    const percentage = Math.max(0, Math.min(100, coupon.discountValue));
    return Math.floor((subtotalCents * percentage) / 100);
  }

  if (coupon.discountType === "fixed") {
    return Math.max(0, Math.min(subtotalCents, coupon.discountValue));
  }

  return 0;
}

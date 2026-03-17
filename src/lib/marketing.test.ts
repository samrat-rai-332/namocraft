import { describe, expect, it } from "vitest";
import { normalizeCouponCode } from "@/lib/coupons";

describe("marketing-related helpers sanity", () => {
  it("keeps coupon normalization consistent for lifecycle payloads", () => {
    expect(normalizeCouponCode(" welcome10 ")).toBe("WELCOME10");
  });
});

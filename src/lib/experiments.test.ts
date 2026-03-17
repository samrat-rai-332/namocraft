import { describe, expect, it } from "vitest";
import { resolveVariant } from "@/lib/experiments";

describe("experiment variant resolver", () => {
  it("is deterministic for same visitor and experiment", () => {
    const first = resolveVariant("homepage_hero_cta_v1", "visitor-123");
    const second = resolveVariant("homepage_hero_cta_v1", "visitor-123");
    expect(first).toBe(second);
  });

  it("returns only A or B", () => {
    const v = resolveVariant("exp", "v");
    expect(["A", "B"]).toContain(v);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

async function loadAdminModule() {
  vi.resetModules();
  return import("@/lib/admin");
}

describe("admin email matching", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = "owner@example.com, admin@example.com";
  });

  it("matches configured emails", async () => {
    const { isAdminEmail } = await loadAdminModule();

    expect(isAdminEmail("owner@example.com")).toBe(true);
    expect(isAdminEmail("ADMIN@example.com")).toBe(true);
  });

  it("rejects unknown emails", async () => {
    const { isAdminEmail } = await loadAdminModule();

    expect(isAdminEmail("user@example.com")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
  });
});

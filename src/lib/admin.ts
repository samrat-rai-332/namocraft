const adminEmails = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const adminEmailSet = new Set(adminEmails);

// Runtime cache for DB-based admins (populated by auth callback)
const dbAdminEmails = new Set<string>();

export function registerDbAdmin(email: string) {
  dbAdminEmails.add(email.trim().toLowerCase());
}

export function isAdminEmail(email?: string | null) {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return adminEmailSet.has(normalized) || dbAdminEmails.has(normalized);
}

import crypto from "node:crypto";
import { SITE_URL } from "@/lib/constants";

const SECRET =
  process.env.UNSUBSCRIBE_SECRET || process.env.AUTH_SECRET || "namo-craft-unsubscribe-fallback";

export function generateUnsubscribeToken(email: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(email.toLowerCase().trim())
    .digest("hex");
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
  const expected = generateUnsubscribeToken(email);
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

export function buildUnsubscribeUrl(email: string): string {
  const token = generateUnsubscribeToken(email);
  return `${SITE_URL}/api/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`;
}

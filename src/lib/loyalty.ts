export function pointsFromOrderTotal(totalCents: number) {
  const dollars = Math.floor(Math.max(0, totalCents) / 100);
  return dollars;
}

export function computeLoyaltyTier(pointsBalance: number): "bronze" | "silver" | "gold" {
  if (pointsBalance >= 1000) return "gold";
  if (pointsBalance >= 400) return "silver";
  return "bronze";
}

export function toReferralCode(email: string) {
  const base = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${base || "NAMO"}${suffix}`;
}

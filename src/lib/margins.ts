import { CheckoutCartItem } from "@/lib/checkout";

export function computeProjectedMarginPct(
  items: CheckoutCartItem[],
  costByProductId: Map<number, number>,
  discountCents: number
) {
  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  if (subtotalCents <= 0) return 0;

  const estimatedCogsCents = items.reduce((sum, item) => {
    const knownCost = costByProductId.get(item.id);
    // Use a conservative estimate when product cost is missing.
    const unitCost = typeof knownCost === "number" ? knownCost : Math.floor(item.priceCents * 0.6);
    return sum + unitCost * item.quantity;
  }, 0);

  const marginCents = subtotalCents - discountCents - estimatedCogsCents;
  return (marginCents / subtotalCents) * 100;
}

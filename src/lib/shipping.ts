import { ShippingRule } from "@/db/schema";
import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_RATE_CENTS } from "@/lib/constants";

export interface ShippingQuoteInput {
  subtotalCents: number;
  itemCount: number;
}

export function computeDefaultShippingCents(subtotalCents: number) {
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_RATE_CENTS;
}

export function computeShippingCentsFromRules(
  rules: ShippingRule[],
  input: ShippingQuoteInput
) {
  const activeRules = rules
    .filter((rule) => rule.isActive)
    .sort((a, b) => a.priority - b.priority);

  const matchedRule = activeRules.find((rule) => {
    if (input.subtotalCents < rule.minSubtotalCents) return false;
    if (rule.maxSubtotalCents !== null && input.subtotalCents > rule.maxSubtotalCents) {
      return false;
    }
    if (input.itemCount < rule.minItemCount) return false;
    return true;
  });

  if (matchedRule) {
    return Math.max(0, matchedRule.shippingCents);
  }

  return computeDefaultShippingCents(input.subtotalCents);
}

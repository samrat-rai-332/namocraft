import { Truck, Shield, Undo2, HeartHandshake } from "lucide-react";

const badges = [
  { icon: Truck, label: "Free Shipping", detail: "On orders over $50" },
  { icon: Shield, label: "Secure Payments", detail: "SSL encrypted checkout" },
  { icon: Undo2, label: "Easy Returns", detail: "30-day return policy" },
  { icon: HeartHandshake, label: "Ethically Sourced", detail: "Fair trade artisans" },
];

export function TrustBadges() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      {badges.map((badge) => (
        <div key={badge.label} className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center">
            <badge.icon className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{badge.label}</p>
            <p className="text-xs text-muted">{badge.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  getOrCreateVisitorId,
  resolveVariant,
  trackExperimentEvent,
} from "@/lib/experiments";
import { Button } from "@/components/ui/Button";

const EXPERIMENT_KEY = "homepage_hero_cta_v1";

export function HeroExperimentCta() {
  const visitorId = useMemo(() => getOrCreateVisitorId(), []);
  const variant = useMemo(() => resolveVariant(EXPERIMENT_KEY, visitorId), [visitorId]);

  useEffect(() => {
    trackExperimentEvent({
      experimentKey: EXPERIMENT_KEY,
      variant,
      eventType: "impression",
      source: "hero",
      visitorId,
    });
  }, [variant, visitorId]);

  const primaryLabel = variant === "A" ? "Shop Collection" : "Explore Artisan Picks";

  const onPrimaryClick = () => {
    trackExperimentEvent({
      experimentKey: EXPERIMENT_KEY,
      variant,
      eventType: "click",
      source: "hero_primary_cta",
      visitorId,
    });
  };

  const onSecondaryClick = () => {
    trackExperimentEvent({
      experimentKey: EXPERIMENT_KEY,
      variant,
      eventType: "click",
      source: "hero_secondary_cta",
      visitorId,
    });
  };

  return (
    <div className="mt-8 flex flex-col sm:flex-row gap-4">
      <Link href="/products" onClick={onPrimaryClick}>
        <Button size="lg" className="gap-2">
          {primaryLabel}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </Link>
      <Link href="/about" onClick={onSecondaryClick}>
        <Button
          variant="outline"
          size="lg"
          className="border-stone-600 text-white hover:bg-stone-800"
        >
          Our Story
        </Button>
      </Link>
    </div>
  );
}

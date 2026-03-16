"use client";

import dynamic from "next/dynamic";

const HeroExperimentCta = dynamic(
  () => import("@/components/marketing/HeroExperimentCta").then((m) => m.HeroExperimentCta),
  { ssr: false }
);

export function HeroExperimentCtaClient() {
  return <HeroExperimentCta />;
}

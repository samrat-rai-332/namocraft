"use client";

import { useEffect } from "react";
import { trackViewItem } from "@/lib/analytics";

interface Props {
  id: number;
  name: string;
  priceCents: number;
  category?: string;
}

export function ProductViewTracker({ id, name, priceCents, category }: Props) {
  useEffect(() => {
    trackViewItem({ id, name, priceCents, category });
  }, [id, name, priceCents, category]);

  return null;
}

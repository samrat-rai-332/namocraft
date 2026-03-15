import { db } from "@/db";
import { marketingEvents } from "@/db/schema";
import { logger } from "@/lib/logger";

type TrackEventInput = {
  event: string;
  email?: string | null;
  source?: string;
  payload?: Record<string, unknown>;
};

export async function trackMarketingEvent(input: TrackEventInput) {
  try {
    await db.insert(marketingEvents).values({
      event: input.event,
      email: input.email?.toLowerCase() || null,
      source: input.source || null,
      payload: input.payload ? JSON.stringify(input.payload) : null,
    });
  } catch (err) {
    logger.error("marketing.track_event_failed", err, { event: input.event });
  }
}

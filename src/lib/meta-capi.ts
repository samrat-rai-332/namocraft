import { createHash } from "crypto";
import { logger } from "@/lib/logger";

const PIXEL_ID = process.env.META_PIXEL_ID;
const ACCESS_TOKEN = process.env.META_CAPI_ACCESS_TOKEN;
const API_VERSION = "v21.0";

// ── Hashing helpers (Meta requires SHA-256 lowercase hex) ────────────────────

function sha256(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

function hashEmail(email: string): string {
  return sha256(email);
}

function hashPhone(phone: string): string {
  // Strip non-digits, keep leading +
  return sha256(phone.replace(/[^\d+]/g, ""));
}

function hashName(name: string): string {
  return sha256(name);
}

// ── Types ────────────────────────────────────────────────────────────────────

export type MetaEventName =
  | "Purchase"
  | "InitiateCheckout"
  | "AddToCart"
  | "ViewContent"
  | "AddToWishlist"
  | "Search"
  | "Lead"
  | "Contact"
  | "PageView";

interface UserData {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbc?: string; // _fbc cookie
  fbp?: string; // _fbp cookie
}

interface CustomData {
  value?: number;
  currency?: string;
  contentIds?: (string | number)[];
  contentName?: string;
  contentType?: string;
  contentCategory?: string;
  contents?: Array<{ id: string | number; quantity: number; item_price?: number }>;
  numItems?: number;
  orderId?: string;
  searchString?: string;
}

interface SendEventOptions {
  eventName: MetaEventName;
  eventId?: string; // for deduplication with client-side fbq
  eventSourceUrl?: string;
  userData: UserData;
  customData?: CustomData;
  actionSource?: "website" | "email" | "app" | "phone_call" | "chat" | "system_generated";
}

// ── Generate event ID for deduplication ──────────────────────────────────────

export function generateEventId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

// ── Send event to Meta Conversions API ───────────────────────────────────────

export async function sendMetaEvent(options: SendEventOptions): Promise<void> {
  if (!PIXEL_ID || !ACCESS_TOKEN) {
    logger.warn("meta_capi.missing_credentials", {
      hasPixelId: !!PIXEL_ID,
      hasAccessToken: !!ACCESS_TOKEN,
    });
    return;
  }

  const {
    eventName,
    eventId,
    eventSourceUrl,
    userData,
    customData,
    actionSource = "website",
  } = options;

  // Build hashed user data
  const hashedUserData: Record<string, unknown> = {};

  if (userData.email) hashedUserData.em = [hashEmail(userData.email)];
  if (userData.phone) hashedUserData.ph = [hashPhone(userData.phone)];
  if (userData.firstName) hashedUserData.fn = [hashName(userData.firstName)];
  if (userData.lastName) hashedUserData.ln = [hashName(userData.lastName)];
  if (userData.clientIpAddress) hashedUserData.client_ip_address = userData.clientIpAddress;
  if (userData.clientUserAgent) hashedUserData.client_user_agent = userData.clientUserAgent;
  if (userData.fbc) hashedUserData.fbc = userData.fbc;
  if (userData.fbp) hashedUserData.fbp = userData.fbp;

  // Build custom data
  const eventCustomData: Record<string, unknown> = {};
  if (customData) {
    if (customData.value !== undefined) eventCustomData.value = customData.value;
    if (customData.currency) eventCustomData.currency = customData.currency;
    if (customData.contentIds) eventCustomData.content_ids = customData.contentIds;
    if (customData.contentName) eventCustomData.content_name = customData.contentName;
    if (customData.contentType) eventCustomData.content_type = customData.contentType;
    if (customData.contentCategory) eventCustomData.content_category = customData.contentCategory;
    if (customData.contents) eventCustomData.contents = customData.contents;
    if (customData.numItems !== undefined) eventCustomData.num_items = customData.numItems;
    if (customData.orderId) eventCustomData.order_id = customData.orderId;
    if (customData.searchString) eventCustomData.search_string = customData.searchString;
  }

  const eventData: Record<string, unknown> = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    action_source: actionSource,
    user_data: hashedUserData,
  };

  if (eventId) eventData.event_id = eventId;
  if (eventSourceUrl) eventData.event_source_url = eventSourceUrl;
  if (Object.keys(eventCustomData).length > 0) eventData.custom_data = eventCustomData;

  const payload = {
    data: [eventData],
  };

  const url = `https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events?access_token=${ACCESS_TOKEN}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error("meta_capi.send_failed", new Error(errorBody), {
        eventName,
        status: response.status,
      });
      return;
    }

    logger.info("meta_capi.event_sent", { eventName, eventId });
  } catch (err) {
    logger.error("meta_capi.network_error", err, { eventName });
  }
}

// ── Convenience helpers for common events ────────────────────────────────────

function extractRequestMeta(req?: { headers: Headers }) {
  if (!req) return {};
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    undefined;
  const ua = req.headers.get("user-agent") || undefined;
  return { clientIpAddress: ip, clientUserAgent: ua };
}

export async function trackServerPurchase(opts: {
  email: string;
  orderId: string;
  totalCents: number;
  items: Array<{ id: number | string; name: string; quantity: number; priceCents: number }>;
  eventSourceUrl?: string;
  req?: { headers: Headers };
}) {
  const reqMeta = extractRequestMeta(opts.req);
  await sendMetaEvent({
    eventName: "Purchase",
    eventId: generateEventId(),
    eventSourceUrl: opts.eventSourceUrl,
    userData: { email: opts.email, ...reqMeta },
    customData: {
      value: opts.totalCents / 100,
      currency: "USD",
      orderId: opts.orderId,
      contentType: "product",
      contentIds: opts.items.map((i) => String(i.id)),
      contents: opts.items.map((i) => ({
        id: String(i.id),
        quantity: i.quantity,
        item_price: i.priceCents / 100,
      })),
      numItems: opts.items.reduce((sum, i) => sum + i.quantity, 0),
    },
  });
}

export async function trackServerInitiateCheckout(opts: {
  email?: string | null;
  totalCents: number;
  numItems: number;
  contentIds: (string | number)[];
  eventSourceUrl?: string;
  req?: { headers: Headers };
}) {
  const reqMeta = extractRequestMeta(opts.req);
  await sendMetaEvent({
    eventName: "InitiateCheckout",
    eventId: generateEventId(),
    eventSourceUrl: opts.eventSourceUrl,
    userData: { email: opts.email || undefined, ...reqMeta },
    customData: {
      value: opts.totalCents / 100,
      currency: "USD",
      numItems: opts.numItems,
      contentIds: opts.contentIds,
      contentType: "product",
    },
  });
}

export async function trackServerLead(opts: {
  email: string;
  source?: string;
  eventSourceUrl?: string;
  req?: { headers: Headers };
}) {
  const reqMeta = extractRequestMeta(opts.req);
  await sendMetaEvent({
    eventName: "Lead",
    eventId: generateEventId(),
    eventSourceUrl: opts.eventSourceUrl,
    userData: { email: opts.email, ...reqMeta },
    customData: {
      contentName: opts.source || "newsletter",
      contentCategory: "subscription",
    },
  });
}

export async function trackServerContact(opts: {
  email: string;
  firstName?: string;
  lastName?: string;
  eventSourceUrl?: string;
  req?: { headers: Headers };
}) {
  const reqMeta = extractRequestMeta(opts.req);
  await sendMetaEvent({
    eventName: "Contact",
    eventId: generateEventId(),
    eventSourceUrl: opts.eventSourceUrl,
    userData: {
      email: opts.email,
      firstName: opts.firstName,
      lastName: opts.lastName,
      ...reqMeta,
    },
  });
}

export async function trackServerAddToWishlist(opts: {
  email: string;
  productId: number | string;
  productName?: string;
  eventSourceUrl?: string;
  req?: { headers: Headers };
}) {
  const reqMeta = extractRequestMeta(opts.req);
  await sendMetaEvent({
    eventName: "AddToWishlist",
    eventId: generateEventId(),
    eventSourceUrl: opts.eventSourceUrl,
    userData: { email: opts.email, ...reqMeta },
    customData: {
      contentIds: [String(opts.productId)],
      contentName: opts.productName,
      contentType: "product",
    },
  });
}

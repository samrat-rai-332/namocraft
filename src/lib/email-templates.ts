import fs from "node:fs";
import path from "node:path";
import {
  BRAND_LOGO_URL,
  FACEBOOK_HANDLE,
  FACEBOOK_URL,
  SITE_NAME,
  SITE_URL,
  SUPPORT_EMAIL,
  SUPPORT_LOCATION,
  SUPPORT_PHONE,
} from "@/lib/constants";
import { buildUnsubscribeUrl } from "@/lib/unsubscribe";

type CartLineItem = {
  id: number;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
};

type TemplateResult = {
  subject: string;
  html: string;
  text: string;
};

type OrderLineItem = {
  name: string;
  quantity: number;
  unitPriceCents: number;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatUsd(cents: number) {
  return `$${(Math.max(0, cents) / 100).toFixed(2)}`;
}

const templateCache = new Map<string, string>();

function getTemplatePath(fileName: string) {
  return path.join(process.cwd(), "src", "emails", "templates", fileName);
}

function loadTemplate(fileName: string) {
  const cached = templateCache.get(fileName);
  if (cached) return cached;

  const fullPath = getTemplatePath(fileName);
  const content = fs.readFileSync(fullPath, "utf8");
  templateCache.set(fileName, content);
  return content;
}

function renderTemplate(fileName: string, values: Record<string, string>) {
  let html = loadTemplate(fileName);

  const allValues: Record<string, string> = {
    siteName: escapeHtml(SITE_NAME),
    siteUrl: SITE_URL,
    logoUrl: escapeHtml(BRAND_LOGO_URL),
    supportEmail: escapeHtml(SUPPORT_EMAIL),
    supportPhone: escapeHtml(SUPPORT_PHONE),
    supportLocation: escapeHtml(SUPPORT_LOCATION),
    facebookUrl: escapeHtml(FACEBOOK_URL),
    facebookHandle: escapeHtml(FACEBOOK_HANDLE),
    year: String(new Date().getFullYear()),
    ...values,
  };

  for (const [key, value] of Object.entries(allValues)) {
    html = html.split(`{{${key}}}`).join(value);
  }

  return html;
}

export function renderNewsletterWelcomeEmail(input: { email: string; source?: string | null }): TemplateResult {
  const subject = `Welcome to ${SITE_NAME}`;
  const sourceLine = input.source ? `Signup source: ${input.source}` : "";
  const sourceLineHtml = sourceLine
    ? `<p style="margin-top:16px;font-size:12px;color:#a1a1aa;">${escapeHtml(sourceLine)}</p>`
    : "";
  const html = renderTemplate("newsletter-welcome.html", {
    productsUrl: `${SITE_URL}/products`,
    sourceLineHtml,
    unsubscribeUrl: buildUnsubscribeUrl(input.email),
  });

  return {
    subject,
    html,
    text: [
      `Welcome to ${SITE_NAME}`,
      "",
      "Thank you for joining our community.",
      "",
      "Your 10% welcome discount code: WELCOME10",
      "Use it at checkout on your first order.",
      "",
      "Explore our latest collection:",
      `${SITE_URL}/products`,
      sourceLine,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function renderAbandonedCartReminderEmail(input: {
  email: string;
  subtotalCents: number;
  couponCode?: string | null;
  reminderCount: number;
  cartItems: CartLineItem[];
}): TemplateResult {
  const subject = input.reminderCount > 1 ? "Still thinking it over? Your cart is waiting" : "You left something beautiful in your cart";
  const cartUrl = `${SITE_URL}/cart`;

  const itemsHtml = input.cartItems
    .map((item, idx) => {
      const lineTotal = item.priceCents * item.quantity;
      const bg = idx % 2 === 0 ? "#ffffff" : "#fafafa";
      return `<tr>
        <td style="padding:12px 16px;font-size:14px;color:#3f3f46;background-color:${bg};">${escapeHtml(item.name)} &times; ${item.quantity}</td>
        <td style="padding:12px 16px;font-size:14px;color:#3f3f46;text-align:right;background-color:${bg};">${formatUsd(lineTotal)}</td>
      </tr>`;
    })
    .join("");

  const lines = input.cartItems.map((item) => {
    const lineTotal = item.priceCents * item.quantity;
    return `- ${item.name} x${item.quantity}: ${formatUsd(lineTotal)}`;
  });

  const html = renderTemplate("abandoned-cart-reminder.html", {
    itemsRowsHtml:
      itemsHtml || '<tr><td style="padding:12px 16px;font-size:14px;color:#71717a;">Your selected items</td><td></td></tr>',
    subtotalAmount: formatUsd(input.subtotalCents),
    couponHtml: input.couponCode
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:8px;margin-bottom:16px;"><tr><td style="padding:14px 16px;font-size:14px;color:#3f3f46;">Use code <strong style="color:#18181b;">${escapeHtml(input.couponCode)}</strong> at checkout for a discount.</td></tr></table>`
      : "",
    cartUrl,
    unsubscribeUrl: buildUnsubscribeUrl(input.email),
  });

  return {
    subject,
    html,
    text: [
      `Your cart is waiting at ${SITE_NAME}`,
      "",
      ...lines,
      "",
      `Subtotal: ${formatUsd(input.subtotalCents)}`,
      input.couponCode ? `Coupon code: ${input.couponCode}` : "",
      "",
      `Return to cart: ${cartUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function renderBackInStockEmail(input: {
  email: string;
  productName: string;
  productSlug: string;
}): TemplateResult {
  const productUrl = `${SITE_URL}/products/${input.productSlug}`;
  const subject = `${input.productName} is back in stock`;

  const html = renderTemplate("back-in-stock.html", {
    productName: escapeHtml(input.productName),
    productUrl,
    unsubscribeUrl: buildUnsubscribeUrl(input.email),
  });

  return {
    subject,
    html,
    text: [
      `${input.productName} is back in stock`,
      "",
      `View product: ${productUrl}`,
    ].join("\n"),
  };
}

export function renderOrderConfirmationEmail(input: {
  orderId: number;
  customerName?: string | null;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  items: OrderLineItem[];
}): TemplateResult {
  const subject = `Order #${input.orderId} confirmed`;
  const greetingName = input.customerName ? `Hi ${input.customerName},` : "Hi there,";

  const itemsHtml = input.items
    .map((item, idx) => {
      const lineTotal = item.unitPriceCents * item.quantity;
      const bg = idx % 2 === 0 ? "#ffffff" : "#fafafa";
      return `<tr>
        <td style="padding:12px 16px;font-size:14px;color:#3f3f46;background-color:${bg};">${escapeHtml(item.name)} &times; ${item.quantity}</td>
        <td style="padding:12px 16px;font-size:14px;color:#3f3f46;text-align:right;background-color:${bg};">${formatUsd(lineTotal)}</td>
      </tr>`;
    })
    .join("");

  const lines = input.items.map((item) => {
    const lineTotal = item.unitPriceCents * item.quantity;
    return `- ${item.name} x${item.quantity}: ${formatUsd(lineTotal)}`;
  });

  const html = renderTemplate("order-confirmation.html", {
    greeting: escapeHtml(greetingName),
    orderId: String(input.orderId),
    itemsRowsHtml: itemsHtml,
    subtotalAmount: formatUsd(input.subtotalCents),
    shippingAmount: formatUsd(input.shippingCents),
    discountRowHtml:
      input.discountCents > 0
        ? `<tr><td style="padding:6px 16px;font-size:13px;color:#52525b;">Discount</td><td style="padding:6px 16px;font-size:13px;color:#52525b;text-align:right;">-${formatUsd(input.discountCents)}</td></tr>`
        : "",
    totalAmount: formatUsd(input.totalCents),
    productsUrl: `${SITE_URL}/products`,
  });

  return {
    subject,
    html,
    text: [
      `Order #${input.orderId} confirmed`,
      "",
      greetingName,
      "Thank you for your order.",
      "",
      ...lines,
      "",
      `Subtotal: ${formatUsd(input.subtotalCents)}`,
      `Shipping: ${formatUsd(input.shippingCents)}`,
      input.discountCents > 0 ? `Discount: -${formatUsd(input.discountCents)}` : "",
      `Total: ${formatUsd(input.totalCents)}`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function renderShipmentStatusEmail(input: {
  orderId: number;
  status: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}): TemplateResult {
  const normalizedStatus = input.status.trim().toLowerCase().replace(/_/g, " ");
  const titleStatus = normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1);
  const subject = `Order #${input.orderId} update: ${titleStatus}`;
  const trackingLink = input.trackingUrl || "";

  const html = renderTemplate("shipment-status.html", {
    orderId: String(input.orderId),
    statusTitle: escapeHtml(titleStatus),
    carrierHtml: input.carrier
      ? `<p style="margin:0 0 8px;font-size:14px;color:#3f3f46;"><strong style="color:#18181b;">Carrier:</strong> ${escapeHtml(input.carrier)}</p>`
      : "",
    trackingNumberHtml: input.trackingNumber
      ? `<p style="margin:0 0 8px;font-size:14px;color:#3f3f46;"><strong style="color:#18181b;">Tracking:</strong> ${escapeHtml(input.trackingNumber)}</p>`
      : "",
    trackingLinkHtml: trackingLink
      ? `<p style="margin:0;"><a href="${escapeHtml(trackingLink)}" style="color:#18181b;font-weight:600;text-decoration:underline;">Track your shipment &rarr;</a></p>`
      : "",
  });

  return {
    subject,
    html,
    text: [
      `Order #${input.orderId} update`,
      `Status: ${titleStatus}`,
      input.carrier ? `Carrier: ${input.carrier}` : "",
      input.trackingNumber ? `Tracking number: ${input.trackingNumber}` : "",
      trackingLink ? `Track shipment: ${trackingLink}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function renderContactReceivedEmail(input: {
  name: string;
  subject?: string | null;
}): TemplateResult {
  const subject = `We received your message`;

  const html = renderTemplate("contact-received.html", {
    name: escapeHtml(input.name),
    subjectHtml: input.subject ? ` about <strong>${escapeHtml(input.subject)}</strong>` : "",
  });

  return {
    subject,
    html,
    text: [
      `Thanks for contacting ${SITE_NAME}`,
      `Hi ${input.name},`,
      input.subject
        ? `We received your message about ${input.subject}.`
        : "We received your message.",
      "Our team will get back to you soon.",
    ].join("\n"),
  };
}

export function renderReturnRequestReceivedEmail(input: {
  requestId: number;
  orderId: number;
  reason: string;
}): TemplateResult {
  const subject = `Return request #${input.requestId} received`;

  const html = renderTemplate("return-request-received.html", {
    orderId: String(input.orderId),
    requestId: String(input.requestId),
    reason: escapeHtml(input.reason),
  });

  return {
    subject,
    html,
    text: [
      `Return request #${input.requestId} received`,
      `Order #${input.orderId}`,
      `Reason: ${input.reason}`,
      "You will receive another update once reviewed.",
    ].join("\n"),
  };
}

export function renderReturnStatusEmail(input: {
  requestId: number;
  orderId: number;
  status: "approved" | "rejected" | "received" | "refunded" | "requested";
  adminNotes?: string | null;
}): TemplateResult {
  const title = input.status.charAt(0).toUpperCase() + input.status.slice(1);
  const subject = `Return request #${input.requestId}: ${title}`;

  const html = renderTemplate("return-status.html", {
    requestId: String(input.requestId),
    orderId: String(input.orderId),
    statusTitle: escapeHtml(title),
    adminNotesHtml: input.adminNotes
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;"><tr><td style="padding:16px 20px;"><p style="margin:0 0 4px;font-size:12px;color:#71717a;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;">Notes from Support</p><p style="margin:0;font-size:14px;color:#3f3f46;line-height:1.6;">${escapeHtml(input.adminNotes)}</p></td></tr></table>`
      : "",
  });

  return {
    subject,
    html,
    text: [
      `Return request #${input.requestId} status: ${title}`,
      `Order #${input.orderId}`,
      input.adminNotes ? `Support notes: ${input.adminNotes}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function renderDeliveryCompletedEmail(input: {
  orderId: number;
}): TemplateResult {
  const subject = `Your order #${input.orderId} was delivered`;
  const reviewUrl = `${SITE_URL}/account/orders/${input.orderId}`;

  const html = renderTemplate("delivery-completed.html", {
    orderId: String(input.orderId),
    reviewUrl,
  });

  return {
    subject,
    html,
    text: [
      `Your order #${input.orderId} was delivered.`,
      `Leave a review: ${reviewUrl}`,
    ].join("\n"),
  };
}

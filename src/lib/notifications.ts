import {
  renderAbandonedCartReminderEmail,
  renderBackInStockEmail,
  renderContactReceivedEmail,
  renderDeliveryCompletedEmail,
  renderNewsletterWelcomeEmail,
  renderOrderConfirmationEmail,
  renderReturnRequestReceivedEmail,
  renderReturnStatusEmail,
  renderShipmentStatusEmail,
} from "@/lib/email-templates";
import { sendEmail } from "@/lib/resend";

type CartLineItem = {
  id: number;
  name: string;
  slug: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
};

export async function sendNewsletterWelcomeEmail(input: {
  email: string;
  source?: string | null;
}) {
  const template = renderNewsletterWelcomeEmail({ email: input.email, source: input.source });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "marketing",
  });
}

export async function sendAbandonedCartReminderEmail(input: {
  email: string;
  subtotalCents: number;
  couponCode?: string | null;
  reminderCount: number;
  cartItems: CartLineItem[];
}) {
  const template = renderAbandonedCartReminderEmail({
    email: input.email,
    subtotalCents: input.subtotalCents,
    couponCode: input.couponCode,
    reminderCount: input.reminderCount,
    cartItems: input.cartItems,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "cart",
  });
}

export async function sendBackInStockAlertEmail(input: {
  email: string;
  productName: string;
  productSlug: string;
}) {
  const template = renderBackInStockEmail({
    email: input.email,
    productName: input.productName,
    productSlug: input.productSlug,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "coupon",
  });
}

export async function sendOrderConfirmationEmail(input: {
  email: string;
  orderId: number;
  customerName?: string | null;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  items: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
  }>;
}) {
  const template = renderOrderConfirmationEmail({
    orderId: input.orderId,
    customerName: input.customerName,
    subtotalCents: input.subtotalCents,
    shippingCents: input.shippingCents,
    discountCents: input.discountCents,
    totalCents: input.totalCents,
    items: input.items,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "transactional",
  });
}

export async function sendShipmentStatusEmail(input: {
  email: string;
  orderId: number;
  status: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}) {
  const template = renderShipmentStatusEmail({
    orderId: input.orderId,
    status: input.status,
    carrier: input.carrier,
    trackingNumber: input.trackingNumber,
    trackingUrl: input.trackingUrl,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "transactional",
  });
}

export async function sendContactReceivedEmail(input: {
  email: string;
  name: string;
  subject?: string | null;
}) {
  const template = renderContactReceivedEmail({
    name: input.name,
    subject: input.subject,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "support",
  });
}

export async function sendReturnRequestReceivedEmail(input: {
  email: string;
  requestId: number;
  orderId: number;
  reason: string;
}) {
  const template = renderReturnRequestReceivedEmail({
    requestId: input.requestId,
    orderId: input.orderId,
    reason: input.reason,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "transactional",
  });
}

export async function sendReturnStatusEmail(input: {
  email: string;
  requestId: number;
  orderId: number;
  status: "approved" | "rejected" | "received" | "refunded" | "requested";
  adminNotes?: string | null;
}) {
  const template = renderReturnStatusEmail({
    requestId: input.requestId,
    orderId: input.orderId,
    status: input.status,
    adminNotes: input.adminNotes,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "transactional",
  });
}

export async function sendDeliveryCompletedEmail(input: {
  email: string;
  orderId: number;
}) {
  const template = renderDeliveryCompletedEmail({
    orderId: input.orderId,
  });

  return sendEmail({
    to: input.email.toLowerCase(),
    subject: template.subject,
    html: template.html,
    text: template.text,
    emailType: "transactional",
  });
}

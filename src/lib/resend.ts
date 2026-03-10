import { Resend } from "resend";
import { logger } from "@/lib/logger";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  emailType?: "transactional" | "marketing" | "cart" | "coupon" | "support";
  fromOverride?: string;
  replyToOverride?: string;
};

type SendEmailResult = {
  delivered: boolean;
  reason?: string;
};

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    logger.warn("resend.config_missing_api_key", { key: "RESEND_API_KEY" });
    return null;
  }

  return new Resend(apiKey);
}

function resolveFromAddress(emailType: NonNullable<SendEmailInput["emailType"]>) {
  const fallback =
    process.env.RESEND_FROM_EMAIL_DEFAULT ||
    process.env.RESEND_FROM_EMAIL ||
    "Namo Craft <onboarding@resend.dev>";

  if (emailType === "marketing") {
    return process.env.RESEND_FROM_EMAIL_MARKETING || fallback;
  }

  if (emailType === "cart") {
    return process.env.RESEND_FROM_EMAIL_CART || fallback;
  }

  if (emailType === "coupon") {
    return process.env.RESEND_FROM_EMAIL_COUPON || fallback;
  }

  if (emailType === "support") {
    return process.env.RESEND_FROM_EMAIL_SUPPORT || fallback;
  }

  return process.env.RESEND_FROM_EMAIL_TRANSACTIONAL || fallback;
}

function resolveReplyToAddress(emailType: NonNullable<SendEmailInput["emailType"]>) {
  const fallback = process.env.RESEND_REPLY_TO || "";

  if (emailType === "marketing") {
    return process.env.RESEND_REPLY_TO_MARKETING || fallback;
  }

  if (emailType === "cart") {
    return process.env.RESEND_REPLY_TO_CART || fallback;
  }

  if (emailType === "coupon") {
    return process.env.RESEND_REPLY_TO_COUPON || fallback;
  }

  if (emailType === "support") {
    return process.env.RESEND_REPLY_TO_SUPPORT || fallback;
  }

  return process.env.RESEND_REPLY_TO_TRANSACTIONAL || fallback;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const client = getResendClient();

  if (!client) {
    return { delivered: false, reason: "missing_resend_api_key" };
  }

  const emailType = input.emailType || "transactional";
  const from = input.fromOverride || resolveFromAddress(emailType);
  const replyTo = input.replyToOverride || resolveReplyToAddress(emailType);

  try {
    const { error } = await client.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: replyTo || undefined,
    });

    if (error) {
      logger.warn("resend.send_failed", {
        to: input.to,
        subject: input.subject,
        emailType,
        error,
      });
      return { delivered: false, reason: "resend_send_failed" };
    }

    return { delivered: true };
  } catch (err) {
    logger.error("resend.send_exception", err, {
      to: input.to,
      subject: input.subject,
      emailType,
    });
    return { delivered: false, reason: "resend_send_exception" };
  }
}

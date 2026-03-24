import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-8">
        Privacy Policy
      </h1>
      <div className="prose prose-stone max-w-none space-y-6 text-muted leading-relaxed text-sm">
        <p>
          <strong className="text-foreground">Last updated:</strong> January 2025
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Information We Collect
        </h2>
        <p>
          When you make a purchase or subscribe to our newsletter, we collect your name,
          email address, shipping address, and payment information. Payment details are
          processed securely through Stripe and are never stored on our servers.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          How We Use Your Information
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Process and fulfill your orders</li>
          <li>Send order confirmations and shipping updates</li>
          <li>Send marketing emails (only if you opt in)</li>
          <li>Improve our website and product offerings</li>
          <li>Comply with legal obligations</li>
        </ul>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Information Sharing
        </h2>
        <p>
          We do not sell your personal information. We share data only with service
          providers who help us operate our business (e.g., Stripe for payments,
          shipping carriers for delivery).
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Cookies</h2>
        <p>
          We use cookies to remember your cart contents, improve site performance,
          and understand how visitors use our site through analytics tools (Google
          Analytics, Meta Pixel).
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Your Rights
        </h2>
        <p>
          You may request access to, correction of, or deletion of your personal data
          at any time by emailing us at support@namocraft.us.kg.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Contact</h2>
        <p>
          Questions about this policy? Contact us at{" "}
          <a
            href="mailto:support@namocraft.us.kg"
            className="text-accent hover:underline"
          >
            support@namocraft.us.kg
          </a>
        </p>
      </div>
    </div>
  );
}

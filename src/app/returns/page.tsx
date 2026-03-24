import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Return & Refund Policy",
};

export default function ReturnsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-8">
        Return &amp; Refund Policy
      </h1>
      <div className="prose prose-stone max-w-none space-y-6 text-muted leading-relaxed text-sm">
        <p>
          <strong className="text-foreground">Last updated:</strong> January 2025
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          30-Day Return Window
        </h2>
        <p>
          We accept returns within 30 days of delivery. Items must be unused, in
          original packaging, and in the same condition you received them.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          How to Initiate a Return
        </h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            Email us at{" "}
            <a
              href="mailto:support@namocraft.us.kg"
              className="text-accent hover:underline"
            >
              support@namocraft.us.kg
            </a>{" "}
            with your order number and reason for return.
          </li>
          <li>We&apos;ll send you a return shipping label within 2 business days.</li>
          <li>Ship the item back using the provided label.</li>
          <li>
            Once we receive and inspect the item, we&apos;ll process your refund
            within 5–7 business days.
          </li>
        </ol>

        <h2 className="text-lg font-semibold text-foreground mt-8">Refunds</h2>
        <p>
          Refunds are issued to the original payment method. Shipping costs are
          non-refundable unless the return is due to our error (wrong item, damaged
          product, etc.).
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Exchanges
        </h2>
        <p>
          We currently do not offer direct exchanges. Please return the original
          item and place a new order for the desired product.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Damaged or Defective Items
        </h2>
        <p>
          If you receive a damaged or defective item, contact us within 48 hours
          of delivery with photos. We&apos;ll send a replacement or issue a full
          refund at no additional cost.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Non-Returnable Items
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Food and beverage products (tea, incense) once opened</li>
          <li>Gift cards</li>
          <li>Items marked as final sale</li>
        </ul>

        <h2 className="text-lg font-semibold text-foreground mt-8">Contact</h2>
        <p>
          Need help with a return? Email{" "}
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

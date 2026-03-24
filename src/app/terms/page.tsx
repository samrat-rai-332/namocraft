import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-8">
        Terms of Service
      </h1>
      <div className="prose prose-stone max-w-none space-y-6 text-muted leading-relaxed text-sm">
        <p>
          <strong className="text-foreground">Last updated:</strong> January 2025
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Overview
        </h2>
        <p>
          By accessing and using Namo Craft, you agree to be bound by these
          Terms of Service. If you do not agree, please do not use our website.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Products & Pricing
        </h2>
        <p>
          All prices are listed in US dollars. We reserve the right to modify prices
          at any time. Product descriptions and images are as accurate as possible,
          but handcrafted items may have slight natural variations.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Orders & Payment
        </h2>
        <p>
          By placing an order, you confirm that the information you provide is
          accurate and that you are authorized to use the payment method. We process
          payments securely through Stripe. Orders are subject to availability.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Shipping</h2>
        <p>
          We ship within the United States. Standard shipping is $5.99, with free
          shipping on orders over $50. Estimated delivery times are 5–10 business
          days. We are not responsible for delays caused by carriers.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Intellectual Property
        </h2>
        <p>
          All content on this website - including text, images, logos, and design -
          is the property of Namo Craft and may not be reproduced without
          written permission.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">
          Limitation of Liability
        </h2>
        <p>
          Namo Craft is not liable for any indirect, incidental, or
          consequential damages arising from the use of our website or products.
        </p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Contact</h2>
        <p>
          Questions about these terms? Contact us at{" "}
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

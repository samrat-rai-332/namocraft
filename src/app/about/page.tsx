import type { Metadata } from "next";
import Link from "next/link";
import { Mountain, Heart, Globe, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Namo Craft bridges the gap between Nepal's rich cultural heritage and customers in the United States. Authentic, handcrafted, purposeful.",
};

export default function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      {/* Hero */}
      <section className="py-16 md:py-24 text-center">
        <div className="flex items-center justify-center gap-2 text-accent mb-6">
          <Mountain className="w-5 h-5" />
          <span className="text-sm font-medium uppercase tracking-wider">Our Story</span>
        </div>
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground max-w-3xl mx-auto leading-tight">
          Bridging Nepal&apos;s Heritage with the World
        </h1>
        <p className="mt-6 text-lg text-muted max-w-2xl mx-auto leading-relaxed">
          Namo Craft was created to bridge the gap between Nepal&apos;s rich cultural
          heritage and customers in the United States.
        </p>
      </section>

      {/* Story */}
      <section className="max-w-3xl mx-auto pb-16 md:pb-20">
        <div className="prose prose-stone prose-lg mx-auto">
          <p className="text-muted leading-relaxed">
            Growing up surrounded by traditional craftsmanship, we saw how everyday items
            carried deeper meaning - identity, history, and connection. A hand-woven
            Dhaka Topi isn&apos;t just a hat; it&apos;s a symbol of Nepali pride passed down
            through generations. A singing bowl isn&apos;t just an instrument; it&apos;s a
            meditation tool refined over centuries.
          </p>
          <p className="text-muted leading-relaxed mt-6">
            Now based in the U.S., our mission is to bring those authentic experiences to a
            global audience by curating culturally significant products made with care,
            tradition, and purpose.
          </p>
          <p className="text-muted leading-relaxed mt-6">
            Every product you see is more than just an item - it&apos;s a story from the
            Himalayas. We work directly with artisans in Nepal, ensuring fair compensation
            and preserving the traditional techniques that make each piece special.
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="border-t border-stone-200 py-16 md:py-20">
        <h2 className="text-2xl md:text-3xl font-semibold text-foreground text-center mb-12">
          What We Stand For
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="text-center">
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Authenticity</h3>
            <p className="text-sm text-muted leading-relaxed">
              Every product is genuinely sourced from Nepal and made with traditional
              techniques. No mass-produced imitations.
            </p>
          </div>
          <div className="text-center">
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Fair Trade</h3>
            <p className="text-sm text-muted leading-relaxed">
              We partner directly with artisans and small producers in Nepal, ensuring
              fair wages and sustainable livelihoods.
            </p>
          </div>
          <div className="text-center">
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Globe className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Cultural Bridge</h3>
            <p className="text-sm text-muted leading-relaxed">
              We believe commerce can connect cultures. Each purchase supports Nepali
              communities and introduces you to Himalayan heritage.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-stone-200 py-16 md:py-20 text-center">
        <h2 className="text-2xl font-semibold text-foreground">
          Ready to Explore?
        </h2>
        <p className="mt-3 text-muted max-w-md mx-auto">
          Browse our collection and discover the craftsmanship and stories behind each product.
        </p>
        <Link href="/products" className="inline-block mt-6">
          <Button size="lg">Shop the Collection</Button>
        </Link>
      </section>
    </div>
  );
}

import Link from "next/link";
import Image from "next/image";
import { db } from "@/db";
import { products, type Product } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ProductGrid } from "@/components/products/ProductGrid";
import { TrustBadges } from "@/components/marketing/TrustBadges";
import { NewsletterForm } from "@/components/marketing/NewsletterForm";
import { HeroExperimentCtaClient } from "@/components/marketing/HeroExperimentCtaClient";
import { Button } from "@/components/ui/Button";
import { ArrowRight, Sparkles } from "lucide-react";

export const revalidate = 60;

async function getFeaturedProducts() {
  return db.select().from(products).where(eq(products.isFeatured, true)).limit(8);
}



export default async function HomePage() {
  let featuredProducts: Product[] = [];

  try {
    featuredProducts = await getFeaturedProducts();
  } catch {
    featuredProducts = [];
  }

  return (
    <>
      {/* Hero Section */}
      <section className="relative bg-stone-900 text-white overflow-hidden">
        <Image
          src="/evt.png"
          alt="Namo Craft hero"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-stone-950/50" />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-900/85 via-stone-900/45 to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-24 md:py-36">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-amber-400 mb-6">
              <Sparkles className="w-5 h-5" />
              <span className="text-sm font-medium uppercase tracking-wider">
                Namo Craft
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
              Nepali Craftsmanship for Everyday Living
            </h1>
            <p className="mt-6 text-lg text-stone-300 leading-relaxed max-w-xl">
              Authentic handmade goods created by Nepali artisans, thoughtfully curated
              for homes and gifting across Utah and the U.S.
            </p>
            <HeroExperimentCtaClient />
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-b border-stone-200">
        <TrustBadges />
      </section>

      {/* Featured Products */}
      <section className="bg-stone-50 border-y border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-20">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold text-foreground">
                Featured Products
              </h2>
              <p className="mt-2 text-muted">
                Handpicked favorites from our collection.
              </p>
            </div>
            <Link
              href="/products"
              className="hidden md:flex items-center gap-1 text-sm font-medium text-accent hover:text-accent-hover transition-colors"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <ProductGrid products={featuredProducts} />
          <div className="mt-8 text-center md:hidden">
            <Link href="/products">
              <Button variant="outline" className="gap-2">
                View All Products
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Brand Story Excerpt */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-20">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl md:text-3xl font-semibold text-foreground">
            More Than Products - A Connection to Nepal
          </h2>
          <p className="mt-6 text-muted leading-relaxed">
            Every product you see is more than just an item - it&apos;s a story of tradition,
            craft, and community. We work directly with artisans in Nepal to bring you authentic,
            handcrafted goods that carry deeper meaning - identity, history, and connection.
          </p>
          <Link href="/about" className="inline-block mt-8">
            <Button variant="outline" className="gap-2">
              Read Our Story
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Newsletter CTA */}
      <section className="bg-stone-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-20">
          <div className="max-w-xl mx-auto text-center">
            <h2 className="text-2xl font-semibold">Join the Namo Craft Community</h2>
            <p className="mt-3 text-stone-400">
              Subscribe for exclusive offers, new arrivals, and artisan stories from Nepal.
              Plus, get 10% off your first order.
            </p>
            <div className="mt-6 max-w-md mx-auto">
              <NewsletterForm source="homepage-cta" dark />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

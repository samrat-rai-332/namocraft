import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

async function seed() {
  const sql = neon(process.env.DATABASE_URL!);
  const db = drizzle(sql, { schema });

  console.log("🌱 Seeding database...");

  // Create categories
  const categoryData = [
    {
      name: "Traditional Wear",
      slug: "traditional-wear",
      description: "Authentic Nepali clothing and accessories worn for centuries",
      imageUrl: "/images/categories/traditional-wear.jpg",
      position: 1,
    },
    {
      name: "Handmade Jewelry",
      slug: "handmade-jewelry",
      description: "Unique accessories crafted by skilled Himalayan artisans",
      imageUrl: "/images/categories/handmade-jewelry.jpg",
      position: 2,
    },
    {
      name: "Himalayan Tea & Food",
      slug: "himalayan-tea-food",
      description: "Organic teas and flavors sourced from Nepal's mountain farms",
      imageUrl: "/images/categories/tea-food.jpg",
      position: 3,
    },
    {
      name: "Wellness & Meditation",
      slug: "wellness-meditation",
      description: "Natural products for mindfulness, relaxation, and spiritual practice",
      imageUrl: "/images/categories/wellness.jpg",
      position: 4,
    },
  ];

  console.log("  Creating categories...");
  for (const cat of categoryData) {
    await db
      .insert(schema.categories)
      .values(cat)
      .onConflictDoNothing({ target: schema.categories.slug });
  }

  const cats = await db.select().from(schema.categories);
  const catMap = Object.fromEntries(cats.map((c) => [c.slug, c.id]));

  await db
    .insert(schema.coupons)
    .values({
      code: "WELCOME10",
      description: "10% off your first order",
      discountType: "percentage",
      discountValue: 10,
      minSubtotalCents: 1500,
      isActive: true,
    })
    .onConflictDoNothing({ target: schema.coupons.code });

  // Create products
  const productData = [
    {
      name: "Dhaka Topi – Traditional Nepali Hat",
      slug: "dhaka-topi",
      description:
        "The Dhaka Topi is more than just a hat - it is a symbol of Nepali identity, pride, and tradition. Handcrafted using traditional weaving techniques, each piece reflects the vibrant patterns and cultural heritage of Nepal.\n\nWhether worn for cultural events or as a statement piece, the Dhaka Topi brings a unique blend of history and style to your wardrobe.",
      features: JSON.stringify([
        "Authentic cultural design",
        "Lightweight and comfortable",
        "Perfect for festivals, events, or daily wear",
      ]),
      priceCents: 2499,
      comparePriceCents: 3499,
      categoryId: catMap["traditional-wear"],
      imageUrl: "/images/products/dhaka-topi.jpg",
      imageAlt: "Traditional Nepali Dhaka Topi hat with colorful woven patterns",
      inventoryQty: 50,
      isFeatured: true,
      isActive: true,
      metaTitle: "Dhaka Topi - Authentic Nepali Traditional Hat | Namo Craft",
      metaDescription:
        "Handcrafted Dhaka Topi made with traditional weaving techniques. A symbol of Nepali identity and pride. Free shipping over $50.",
    },
    {
      name: "Handmade Himalayan Bracelet",
      slug: "handmade-himalayan-bracelet",
      description:
        "Crafted by skilled artisans, this handmade bracelet carries the essence of Himalayan craftsmanship. Each piece is uniquely designed, making no two bracelets exactly alike.\n\nSimple yet meaningful, it's a perfect everyday accessory that connects you to the spirit of Nepal.",
      features: JSON.stringify([
        "Handcrafted and unique",
        "Lightweight and durable",
        "A meaningful cultural accessory",
      ]),
      priceCents: 1499,
      categoryId: catMap["handmade-jewelry"],
      imageUrl: "/images/products/himalayan-bracelet.jpg",
      imageAlt: "Handmade Himalayan bracelet with intricate artisan design",
      inventoryQty: 75,
      isFeatured: true,
      isActive: true,
      metaTitle: "Handmade Himalayan Bracelet | Namo Craft",
      metaDescription:
        "Unique handmade bracelet crafted by Himalayan artisans. No two pieces are alike. A meaningful cultural accessory.",
    },
    {
      name: "Organic Himalayan Tea",
      slug: "organic-himalayan-tea",
      description:
        "Sourced from the high-altitude regions of Nepal, this organic Himalayan tea offers a smooth, refreshing taste with natural health benefits. Grown in clean mountain air and carefully processed, each cup delivers purity and tradition.\n\nPerfect for relaxation, focus, or simply enjoying a quiet moment.",
      features: JSON.stringify([
        "100% organic and natural",
        "Rich, smooth flavor",
        "Sourced from Himalayan farms",
      ]),
      priceCents: 1999,
      comparePriceCents: 2599,
      categoryId: catMap["himalayan-tea-food"],
      imageUrl: "/images/products/himalayan-tea.jpg",
      imageAlt: "Organic Himalayan tea leaves in a traditional container",
      inventoryQty: 100,
      isFeatured: true,
      isActive: true,
      metaTitle: "Organic Himalayan Tea | Namo Craft",
      metaDescription:
        "100% organic tea sourced from Nepal's high-altitude farms. Rich, smooth flavor with natural health benefits.",
    },
    {
      name: "Natural Incense Sticks (Himalayan Blend)",
      slug: "natural-incense-sticks",
      description:
        "Experience the calming aroma of traditional Himalayan incense. Made from natural herbs and resins, these incense sticks are commonly used in meditation, yoga, and spiritual practices across Nepal.\n\nCreate a peaceful atmosphere and bring balance to your space.",
      features: JSON.stringify([
        "Natural ingredients",
        "Long-lasting fragrance",
        "Ideal for relaxation and mindfulness",
      ]),
      priceCents: 1299,
      categoryId: catMap["wellness-meditation"],
      imageUrl: "/images/products/incense-sticks.jpg",
      imageAlt: "Natural Himalayan incense sticks with aromatic herbs",
      inventoryQty: 120,
      isFeatured: true,
      isActive: true,
      metaTitle: "Natural Himalayan Incense Sticks | Namo Craft",
      metaDescription:
        "Traditional Himalayan incense made from natural herbs and resins. Perfect for meditation, yoga, and creating a peaceful atmosphere.",
    },
    {
      name: "Nepali Pashmina Shawl",
      slug: "nepali-pashmina-shawl",
      description:
        "Woven from the finest Himalayan cashmere fibers, this Pashmina shawl is the epitome of warmth and elegance. Each shawl is hand-woven by skilled artisans in Nepal, carrying forward a centuries-old tradition of textile excellence.\n\nLuxuriously soft against the skin, it works as a statement wrap, a cozy scarf, or a thoughtful gift for someone special.",
      features: JSON.stringify([
        "100% authentic Pashmina cashmere",
        "Hand-woven by Nepali artisans",
        "Versatile - wear as shawl, scarf, or wrap",
        "Lightweight yet incredibly warm",
      ]),
      priceCents: 5999,
      comparePriceCents: 7999,
      categoryId: catMap["traditional-wear"],
      imageUrl: "/images/products/pashmina-shawl.jpg",
      imageAlt: "Luxurious hand-woven Nepali Pashmina shawl",
      inventoryQty: 30,
      isFeatured: true,
      isActive: true,
      metaTitle: "Nepali Pashmina Shawl - Hand-woven Cashmere | Namo Craft",
      metaDescription:
        "Luxurious hand-woven Pashmina shawl from Nepal. 100% authentic cashmere, incredibly soft and warm.",
    },
    {
      name: "Singing Bowl – Meditation & Healing",
      slug: "singing-bowl",
      description:
        "Hand-hammered in the valleys of Nepal, this traditional singing bowl produces rich, resonant tones that promote deep relaxation and focus. Used for centuries in meditation and healing practices across the Himalayas.\n\nEach bowl is unique, carrying subtle variations in tone and finish that reflect its handmade origin.",
      features: JSON.stringify([
        "Hand-hammered by Nepali craftsmen",
        "Deep, resonant tones for meditation",
        "Includes wooden striker",
        "Each piece is one-of-a-kind",
      ]),
      priceCents: 3999,
      comparePriceCents: 4999,
      categoryId: catMap["wellness-meditation"],
      imageUrl: "/images/products/singing-bowl.jpg",
      imageAlt: "Traditional Nepali singing bowl with wooden striker",
      inventoryQty: 25,
      isFeatured: false,
      isActive: true,
      metaTitle: "Singing Bowl - Meditation & Healing | Namo Craft",
      metaDescription:
        "Hand-hammered singing bowl from Nepal. Rich resonant tones ideal for meditation and healing practices. Includes wooden striker.",
    },
    {
      name: "Himalayan Yak Wool Socks",
      slug: "himalayan-yak-wool-socks",
      description:
        "Stay warm the Himalayan way with these socks knitted from authentic yak wool. Softer and warmer than regular wool, yak fiber is naturally moisture-wicking and odor-resistant - perfect for cold weather or cozy evenings at home.\n\nEach pair is handmade, featuring traditional Nepali patterns that add a touch of cultural character to your everyday comfort.",
      features: JSON.stringify([
        "Authentic yak wool - softer than sheep wool",
        "Naturally warm and moisture-wicking",
        "Hand-knitted with traditional patterns",
        "One size fits most",
      ]),
      priceCents: 1899,
      categoryId: catMap["traditional-wear"],
      imageUrl: "/images/products/yak-wool-socks.jpg",
      imageAlt: "Hand-knitted Himalayan yak wool socks with traditional patterns",
      inventoryQty: 60,
      isFeatured: false,
      isActive: true,
      metaTitle: "Himalayan Yak Wool Socks | Namo Craft",
      metaDescription:
        "Hand-knitted yak wool socks from Nepal. Naturally warm, soft, and moisture-wicking with traditional Himalayan patterns.",
    },
    {
      name: "Lokta Paper Journal",
      slug: "lokta-paper-journal",
      description:
        "Made from the bark of the Lokta bush found in Nepal's highland forests, this journal is crafted using a 1,000-year-old papermaking tradition. The paper is naturally durable, insect-resistant, and has a beautiful handmade texture.\n\nPerfect for journaling, sketching, or as a unique gift that carries a piece of Nepali heritage.",
      features: JSON.stringify([
        "Made from sustainable Lokta bark",
        "Ancient Nepali papermaking tradition",
        "Naturally durable and textured",
        "80 unlined pages",
      ]),
      priceCents: 2299,
      categoryId: catMap["handmade-jewelry"],
      imageUrl: "/images/products/lokta-journal.jpg",
      imageAlt: "Handmade Lokta paper journal with traditional Nepali cover",
      inventoryQty: 40,
      isFeatured: false,
      isActive: true,
      metaTitle: "Lokta Paper Journal - Handmade in Nepal | Namo Craft",
      metaDescription:
        "Handmade journal crafted from sustainable Lokta bark using a 1,000-year-old Nepali papermaking tradition. 80 unlined pages.",
    },
  ];

  console.log("  Creating products...");
  for (const product of productData) {
    await db
      .insert(schema.products)
      .values(product)
      .onConflictDoNothing({ target: schema.products.slug });
  }

  const seededProducts = await db.select().from(schema.products);
  const productMap = Object.fromEntries(seededProducts.map((p) => [p.slug, p.id]));

  if (productMap["dhaka-topi"] && productMap["handmade-himalayan-bracelet"]) {
    await db
      .insert(schema.productBundles)
      .values({
        primaryProductId: productMap["dhaka-topi"],
        bundledProductId: productMap["handmade-himalayan-bracelet"],
        bundleDiscountPercent: 12,
        isActive: true,
      })
      .onConflictDoNothing();
  }

  console.log("✅ Seeding complete!");
  console.log(`   ${categoryData.length} categories`);
  console.log(`   ${productData.length} products`);
  console.log("   1 coupon (WELCOME10)");
  console.log("   1 bundle mapping (Dhaka Topi + Bracelet)");
}

seed().catch(console.error);

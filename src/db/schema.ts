import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  description: text("description"),
  imageUrl: text("image_url"),
  position: integer("position").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  description: text("description").notNull(),
  features: text("features"), // JSON string array of "Why You'll Love It" items
  priceCents: integer("price_cents").notNull(),
  costCents: integer("cost_cents"),
  comparePriceCents: integer("compare_price_cents"),
  categoryId: integer("category_id").references(() => categories.id),
  imageUrl: text("image_url").notNull(),
  imageAlt: varchar("image_alt", { length: 255 }),
  inventoryQty: integer("inventory_qty").default(100),
  isFeatured: boolean("is_featured").default(false),
  isActive: boolean("is_active").default(true),
  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: text("meta_description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerEmail: varchar("customer_email", { length: 255 }).notNull(),
  customerName: varchar("customer_name", { length: 255 }),
  status: varchar("status", { length: 50 }).default("pending").notNull(),
  subtotalCents: integer("subtotal_cents").notNull(),
  shippingCents: integer("shipping_cents").default(0),
  discountCents: integer("discount_cents").default(0),
  taxCents: integer("tax_cents").default(0),
  totalCents: integer("total_cents").notNull(),
  referralCode: varchar("referral_code", { length: 32 }),
  stripeSessionId: varchar("stripe_session_id", { length: 255 }),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }),
  shippingAddress: text("shipping_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  description: text("description"),
  discountType: varchar("discount_type", { length: 20 }).notNull(), // percentage | fixed
  discountValue: integer("discount_value").notNull(),
  minSubtotalCents: integer("min_subtotal_cents").default(0),
  minMarginPct: integer("min_margin_pct").default(0),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").default(0).notNull(),
  startsAt: timestamp("starts_at"),
  endsAt: timestamp("ends_at"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const shippingRules = pgTable("shipping_rules", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  minSubtotalCents: integer("min_subtotal_cents").default(0).notNull(),
  maxSubtotalCents: integer("max_subtotal_cents"),
  minItemCount: integer("min_item_count").default(0).notNull(),
  shippingCents: integer("shipping_cents").notNull(),
  priority: integer("priority").default(100).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .references(() => orders.id)
    .notNull(),
  productId: integer("product_id").references(() => products.id),
  productName: varchar("product_name", { length: 255 }).notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
});

export const subscribers = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  source: varchar("source", { length: 50 }).default("popup"),
  isActive: boolean("is_active").default(true),
  subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
});

export const wishlistItems = pgTable("wishlist_items", {
  id: serial("id").primaryKey(),
  customerEmail: varchar("customer_email", { length: 255 }).notNull(),
  productId: integer("product_id")
    .references(() => products.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const backInStockAlerts = pgTable("back_in_stock_alerts", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull(),
  productId: integer("product_id")
    .references(() => products.id)
    .notNull(),
  notifiedAt: timestamp("notified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const productReviews = pgTable("product_reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .references(() => products.id)
    .notNull(),
  customerEmail: varchar("customer_email", { length: 255 }).notNull(),
  rating: integer("rating").notNull(),
  title: varchar("title", { length: 160 }),
  body: text("body").notNull(),
  status: varchar("status", { length: 30 }).default("pending").notNull(), // pending, approved, rejected
  moderationNotes: text("moderation_notes"),
  verifiedPurchase: boolean("verified_purchase").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const marketingEvents = pgTable("marketing_events", {
  id: serial("id").primaryKey(),
  event: varchar("event", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }),
  source: varchar("source", { length: 80 }),
  payload: text("payload"), // JSON string
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const abandonedCarts = pgTable("abandoned_carts", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  cartItems: text("cart_items").notNull(), // JSON string
  subtotalCents: integer("subtotal_cents").notNull(),
  couponCode: varchar("coupon_code", { length: 64 }),
  recoveredAt: timestamp("recovered_at"),
  reminderCount: integer("reminder_count").default(0).notNull(),
  lastReminderAt: timestamp("last_reminder_at"),
  lastCapturedAt: timestamp("last_captured_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const experimentEvents = pgTable("experiment_events", {
  id: serial("id").primaryKey(),
  experimentKey: varchar("experiment_key", { length: 100 }).notNull(),
  variant: varchar("variant", { length: 20 }).notNull(),
  eventType: varchar("event_type", { length: 50 }).notNull(), // impression | click | conversion
  source: varchar("source", { length: 80 }),
  visitorId: varchar("visitor_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const productBundles = pgTable("product_bundles", {
  id: serial("id").primaryKey(),
  primaryProductId: integer("primary_product_id")
    .references(() => products.id)
    .notNull(),
  bundledProductId: integer("bundled_product_id")
    .references(() => products.id)
    .notNull(),
  bundleDiscountPercent: integer("bundle_discount_percent").default(10).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const returnRequests = pgTable("return_requests", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .references(() => orders.id)
    .notNull(),
  customerEmail: varchar("customer_email", { length: 255 }).notNull(),
  reason: text("reason").notNull(),
  status: varchar("status", { length: 40 }).default("requested").notNull(), // requested, approved, rejected, received, refunded
  adminNotes: text("admin_notes"),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
});

export const shipments = pgTable("shipments", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .references(() => orders.id)
    .notNull(),
  carrier: varchar("carrier", { length: 80 }),
  trackingNumber: varchar("tracking_number", { length: 120 }),
  trackingUrl: text("tracking_url"),
  status: varchar("status", { length: 40 }).default("label_created").notNull(),
  lastEventAt: timestamp("last_event_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const loyaltyAccounts = pgTable("loyalty_accounts", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  pointsBalance: integer("points_balance").default(0).notNull(),
  lifetimeEarnedPoints: integer("lifetime_earned_points").default(0).notNull(),
  lifetimeRedeemedPoints: integer("lifetime_redeemed_points").default(0).notNull(),
  tier: varchar("tier", { length: 30 }).default("bronze").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const loyaltyTransactions = pgTable("loyalty_transactions", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id")
    .references(() => loyaltyAccounts.id)
    .notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  pointsDelta: integer("points_delta").notNull(),
  type: varchar("type", { length: 40 }).notNull(), // earn_purchase, referral_bonus, redeem
  orderId: integer("order_id").references(() => orders.id),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const referralCodes = pgTable("referral_codes", {
  id: serial("id").primaryKey(),
  ownerEmail: varchar("owner_email", { length: 255 }).notNull().unique(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const referralRewards = pgTable("referral_rewards", {
  id: serial("id").primaryKey(),
  referrerEmail: varchar("referrer_email", { length: 255 }).notNull(),
  refereeEmail: varchar("referee_email", { length: 255 }).notNull(),
  referralCode: varchar("referral_code", { length: 32 }).notNull(),
  orderId: integer("order_id").references(() => orders.id),
  rewardPoints: integer("reward_points").default(0).notNull(),
  status: varchar("status", { length: 30 }).default("awarded").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const otpTokens = pgTable("otp_tokens", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull(),
  code: varchar("code", { length: 6 }).notNull(),
  purpose: varchar("purpose", { length: 40 }).notNull(), // email_change | password_reset
  newEmail: varchar("new_email", { length: 255 }),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const blogPosts = pgTable("blog_posts", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  excerpt: text("excerpt"),
  content: text("content").notNull(),
  coverImageUrl: text("cover_image_url"),
  authorEmail: varchar("author_email", { length: 255 }).notNull(),
  authorName: varchar("author_name", { length: 255 }),
  status: varchar("status", { length: 30 }).default("draft").notNull(), // draft | published
  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: text("meta_description"),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Subscriber = typeof subscribers.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type ShippingRule = typeof shippingRules.$inferSelect;
export type MarketingEvent = typeof marketingEvents.$inferSelect;
export type AbandonedCart = typeof abandonedCarts.$inferSelect;
export type ExperimentEvent = typeof experimentEvents.$inferSelect;
export type ProductBundle = typeof productBundles.$inferSelect;
export type ReturnRequest = typeof returnRequests.$inferSelect;
export type Shipment = typeof shipments.$inferSelect;
export type WishlistItem = typeof wishlistItems.$inferSelect;
export type BackInStockAlert = typeof backInStockAlerts.$inferSelect;
export type ProductReview = typeof productReviews.$inferSelect;
export type LoyaltyAccount = typeof loyaltyAccounts.$inferSelect;
export type LoyaltyTransaction = typeof loyaltyTransactions.$inferSelect;
export type ReferralCode = typeof referralCodes.$inferSelect;
export type ReferralReward = typeof referralRewards.$inferSelect;
export type OtpToken = typeof otpTokens.$inferSelect;
export type BlogPost = typeof blogPosts.$inferSelect;

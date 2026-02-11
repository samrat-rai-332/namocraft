export const SITE_NAME = "Namo Craft";
export const SITE_TAGLINE = "Authentic Nepali Culture, Delivered to Your Door";
export const SITE_DESCRIPTION =
  "Authentic, handcrafted products inspired by Nepali culture - now available in the U.S.";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const BRAND_LOGO_URL =
  process.env.EMAIL_BRAND_LOGO_URL ||
  "https://res.cloudinary.com/dq4g828ct/image/upload/v1774790809/hhh_huq8fu.png";

export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@namocraft.us.kg";
export const SUPPORT_PHONE = process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+1 (801) 458-6782";
export const SUPPORT_LOCATION = process.env.NEXT_PUBLIC_SUPPORT_LOCATION || "Salt Lake City, Utah";
export const FACEBOOK_URL = process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://facebook.com";
export const FACEBOOK_HANDLE = process.env.NEXT_PUBLIC_FACEBOOK_HANDLE || "@namocraft";

export const SHIPPING_RATE_CENTS = 599; // $5.99 flat rate
export const FREE_SHIPPING_THRESHOLD_CENTS = 5000; // Free shipping over $50

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

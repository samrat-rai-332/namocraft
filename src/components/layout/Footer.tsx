"use client";

import Link from "next/link";
import { Facebook, Instagram, Mail } from "lucide-react";
import {
  BRAND_LOGO_URL,
  FACEBOOK_HANDLE,
  FACEBOOK_URL,
  NAV_LINKS,
  SITE_NAME,
  SITE_TAGLINE,
  SUPPORT_EMAIL,
  SUPPORT_LOCATION,
  SUPPORT_PHONE,
} from "@/lib/constants";
import { NewsletterForm } from "@/components/marketing/NewsletterForm";

export function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 text-white">
              <img src={BRAND_LOGO_URL} alt={`${SITE_NAME} logo`} className="h-8 w-8 rounded-md bg-white p-0.5 object-contain" />
              <span className="text-lg font-semibold">{SITE_NAME}</span>
            </Link>
            <p className="mt-3 text-sm text-stone-400 leading-relaxed">
              {SITE_TAGLINE}
            </p>
            <div className="mt-3 text-xs text-stone-400 space-y-1">
              <p>{SUPPORT_LOCATION}</p>
              <p>{SUPPORT_PHONE}</p>
              <p>{SUPPORT_EMAIL}</p>
            </div>
            <div className="mt-5 flex gap-4">
              <a
                href={FACEBOOK_URL}
                target="_blank"
                rel="noreferrer"
                className="text-stone-400 hover:text-white transition-colors"
                aria-label={FACEBOOK_HANDLE}
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="#"
                className="text-stone-400 hover:text-white transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-stone-400 hover:text-white transition-colors"
                aria-label="Email"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Shop
            </h3>
            <ul className="space-y-3">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-stone-400 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Info */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Information
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/privacy" className="text-sm text-stone-400 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-sm text-stone-400 hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/returns" className="text-sm text-stone-400 hover:text-white transition-colors">
                  Returns & Refunds
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Stay Connected
            </h3>
            <p className="text-sm text-stone-400 mb-4">
              Get 10% off your first order and stay updated on new arrivals.
            </p>
            <NewsletterForm source="footer" dark />
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-stone-800 text-center">
          <p className="text-sm text-stone-500">
            &copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Mail, MapPin, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with Namo Craft. We'd love to hear from you - questions, feedback, or wholesale inquiries.",
};

export default function ContactPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-semibold text-foreground">Get in Touch</h1>
        <p className="mt-3 text-muted max-w-lg mx-auto">
          Have a question, feedback, or just want to say hello? We&apos;d love to hear from you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-5xl mx-auto">
        {/* Contact Info */}
        <div className="space-y-8">
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Email</h3>
              <p className="mt-1 text-sm text-muted">support@namocraft.us.kg</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center flex-shrink-0">
              <MapPin className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Location</h3>
              <p className="mt-1 text-sm text-muted">United States</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Response Time</h3>
              <p className="mt-1 text-sm text-muted">Within 24 hours</p>
            </div>
          </div>

          {/* FAQ */}
          <div className="pt-6 border-t border-stone-200">
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Frequently Asked
            </h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-foreground">Do you ship internationally?</p>
                <p className="text-sm text-muted mt-1">
                  Currently we ship within the U.S. only. International shipping coming soon.
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">What is your return policy?</p>
                <p className="text-sm text-muted mt-1">
                  We offer a 30-day return policy on all unused items. See our{" "}
                  <a href="/returns" className="text-accent hover:text-accent-hover">
                    returns page
                  </a>{" "}
                  for details.
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Are your products authentic?</p>
                <p className="text-sm text-muted mt-1">
                  Yes. Every product is sourced directly from artisans in Nepal and verified for
                  authenticity.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="md:col-span-2">
          <form className="bg-white border border-stone-200 rounded-lg p-6 md:p-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input id="name" label="Name" placeholder="Your name" required />
              <Input id="email" label="Email" type="email" placeholder="you@example.com" required />
            </div>
            <Input id="subject" label="Subject" placeholder="How can we help?" required />
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-foreground mb-1.5">
                Message
              </label>
              <textarea
                id="message"
                rows={5}
                placeholder="Tell us more..."
                required
                className="w-full rounded-md border border-stone-300 bg-white px-4 py-2.5 text-sm text-foreground placeholder:text-stone-400 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/50 transition-colors resize-none"
              />
            </div>
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              Send Message
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

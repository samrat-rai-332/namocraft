import { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, signIn } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/auth-schema";
import { subscribers } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { eq } from "drizzle-orm";
import { sendNewsletterWelcomeEmail } from "@/lib/notifications";
import { trackMarketingEvent } from "@/lib/marketing";

export const metadata: Metadata = {
  title: "Create Account",
};

const MIN_PASSWORD_LENGTH = 8;

function buildErrorMessage(error: string | undefined) {
  switch (error) {
    case "invalid_input":
      return "Please provide a valid email and password (min 8 characters).";
    case "email_in_use":
      return "This email already has an account. Please sign in instead.";
    case "signup_failed":
      return "We could not create your account. Please try again.";
    default:
      return null;
  }
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/");

  const params = await searchParams;
  const errorMessage = buildErrorMessage(params.error);

  async function credentialsSignUpAction(formData: FormData) {
    "use server";
    const name = String(formData.get("name") || "").trim().slice(0, 120);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const subscribeToNewsletter = formData.get("newsletter") === "on";

    if (!email.includes("@") || password.length < MIN_PASSWORD_LENGTH) {
      redirect("/auth/signup?error=invalid_input");
    }

    try {
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      const nextHash = hashPassword(password);

      if (!existingUser) {
        await db.insert(users).values({
          email,
          name: name || email.split("@")[0],
          passwordHash: nextHash,
          emailVerified: new Date(),
        });
      } else if (!existingUser.passwordHash) {
        await db
          .update(users)
          .set({
            passwordHash: nextHash,
            name: existingUser.name || name || existingUser.email?.split("@")[0],
            emailVerified: existingUser.emailVerified ?? new Date(),
          })
          .where(eq(users.id, existingUser.id));
      } else {
        redirect("/auth/signup?error=email_in_use");
      }

      if (subscribeToNewsletter) {
        await db
          .insert(subscribers)
          .values({ email, source: "signup" })
          .onConflictDoNothing();

        trackMarketingEvent({
          event: "newsletter_subscribed",
          email,
          source: "signup",
        });

        sendNewsletterWelcomeEmail({ email, source: "signup" });
      }

      await signIn("credentials", { email, password, redirectTo: "/" });
    } catch {
      redirect("/auth/signup?error=signup_failed");
    }
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-foreground">Create Account</h1>
        <p className="mt-2 text-sm text-muted">
          Join us to track your orders, earn loyalty points, and get exclusive offers.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <form action={credentialsSignUpAction} className="space-y-3">
        <input
          type="text"
          name="name"
          placeholder="Full name"
          className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <input
          type="email"
          name="email"
          required
          placeholder="Email"
          className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <input
          type="password"
          name="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          placeholder="Password (min 8 characters)"
          className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <label className="flex items-start gap-2.5 py-1 cursor-pointer select-none">
          <input
            type="checkbox"
            name="newsletter"
            defaultChecked
            className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-stone-900"
          />
          <span className="text-xs text-muted leading-snug">
            Subscribe to our newsletter for exclusive offers, coupons, and new arrivals.
          </span>
        </label>
        <button
          type="submit"
          className="w-full px-4 py-3 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Create Account
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-stone-200" />
        <span className="text-xs uppercase tracking-wide text-muted">or</span>
        <div className="h-px flex-1 bg-stone-200" />
      </div>

      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/" });
        }}
      >
        <button
          type="submit"
          className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white border border-stone-300 rounded-lg text-sm font-medium text-foreground hover:bg-stone-50 transition-colors cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/auth/signin" className="text-accent font-medium hover:underline">
          Sign in
        </Link>
      </p>

      <p className="mt-4 text-center text-xs text-muted">
        By creating an account, you agree to our{" "}
        <a href="/terms" className="text-accent hover:underline">
          Terms
        </a>{" "}
        and{" "}
        <a href="/privacy" className="text-accent hover:underline">
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}

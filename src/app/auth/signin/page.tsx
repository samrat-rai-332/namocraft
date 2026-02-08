import { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import Link from "next/link";
import { auth, signIn } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign In",
};

const MIN_PASSWORD_LENGTH = 8;

function buildErrorMessage(error: string | undefined) {
  switch (error) {
    case "invalid_credentials":
      return "Invalid email or password.";
    case "invalid_input":
      return "Please provide a valid email and password (min 8 characters).";
    default:
      return null;
  }
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/");

  const params = await searchParams;
  const errorMessage = buildErrorMessage(params.error);

  async function credentialsSignInAction(formData: FormData) {
    "use server";
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");

    if (!email.includes("@") || password.length < MIN_PASSWORD_LENGTH) {
      redirect("/auth/signin?error=invalid_input");
    }

    try {
      await signIn("credentials", { email, password, redirectTo: "/" });
    } catch (error) {
      if (error instanceof AuthError) {
        redirect("/auth/signin?error=invalid_credentials");
      }
      throw error;
    }
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-foreground">Welcome Back</h1>
        <p className="mt-2 text-sm text-muted">
          Sign in to your account to track your orders and manage your profile.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <form action={credentialsSignInAction} className="space-y-3">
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
          placeholder="Password"
          className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
        <div className="flex justify-end">
          <Link href="/auth/forgot-password" className="text-xs text-accent hover:underline">
            Forgot your password?
          </Link>
        </div>
        <button
          type="submit"
          className="w-full px-4 py-3 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors cursor-pointer"
        >
          Sign In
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
        Don&apos;t have an account?{" "}
        <Link href="/auth/signup" className="text-accent font-medium hover:underline">
          Create one
        </Link>
      </p>

      <p className="mt-4 text-center text-xs text-muted">
        By signing in, you agree to our{" "}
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

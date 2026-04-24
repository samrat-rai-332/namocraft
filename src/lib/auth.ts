import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import { users, accounts, sessions, verificationTokens } from "@/db/auth-schema";
import { isAdminEmail, registerDbAdmin } from "@/lib/admin";
import { verifyPassword } from "@/lib/password";
import { sendNewsletterWelcomeEmail } from "@/lib/notifications";
import { eq, sql } from "drizzle-orm";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [
    Credentials({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;

        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const normalizedEmail = email.trim().toLowerCase();
        const [user] = await db
          .select()
          .from(users)
          .where(sql`lower(${users.email}) = ${normalizedEmail}`)
          .limit(1);

        if (!user?.passwordHash) {
          return null;
        }

        const valid = verifyPassword(password, user.passwordHash);
        if (!valid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id as string;

      // Check DB role
      const [dbUser] = await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, token.id as string))
        .limit(1);

      if (dbUser?.role === "admin" && session.user.email) {
        registerDbAdmin(session.user.email);
      }

      session.user.isAdmin = isAdminEmail(session.user.email);
      return session;
    },
  },
  events: {
    async linkAccount({ user, account }) {
      if (account?.provider !== "google") return;
      if (!user.email) return;

      await sendNewsletterWelcomeEmail({
        email: user.email,
        source: "google_signup",
      });
    },
  },
});

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import type { UserRole } from "@/generated/prisma/enums";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const emailRaw = credentials?.email;
        const passwordRaw = credentials?.password;
        const email =
          typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
        const password =
          typeof passwordRaw === "string" ? passwordRaw : "";
        if (!email || !password) return null;

        try {
          const { prisma } = await import("@/lib/prisma");
          const user = await prisma.user.findUnique({ where: { email } });
          if (!user || !user.passwordHash) return null;

          const ok = await bcrypt.compare(password, user.passwordHash);
          if (!ok) return null;
          if (!user.approved) return null;

          return {
            id: user.id,
            email: user.email,
            name: user.email,
            approved: user.approved,
            role: user.role as UserRole,
            mustChangePassword: user.mustChangePassword,
          };
        } catch (err) {
          console.error("[auth] credentials authorize failed:", err);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.approved = user.approved;
        token.role = (user as { role?: UserRole }).role;
        token.mustChangePassword = (user as { mustChangePassword?: boolean })
          .mustChangePassword;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.sub as string) ?? "";
        session.user.approved = Boolean(token.approved);
        session.user.role = (token.role as UserRole) ?? "CREATOR";
        session.user.mustChangePassword = Boolean(token.mustChangePassword);
      }
      return session;
    },
  },
});

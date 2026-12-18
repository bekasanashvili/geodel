import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { normalizePhone } from "@/lib/util";
import { demoEnabled, isDemoAccount } from "@/lib/demo";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { phone: {}, password: {} },
      async authorize(c) {
        const phone = normalizePhone(c?.phone);
        if (!phone || !c?.password) return null;
        await db();
        const u = await User.findOne({ phone });
        if (!u || u.status === "blocked") return null;
        if (!(await bcrypt.compare(String(c.password), u.passwordHash))) return null;
        return { id: String(u._id), name: u.firstName };
      },
    }),
    Credentials({
      id: "demo",
      credentials: { userId: {} },
      async authorize(c) {
        if (!demoEnabled() || !c?.userId) return null;
        await db();
        const u = await User.findById(String(c.userId)).catch(() => null);
        if (!u || u.status === "blocked" || !isDemoAccount(u)) return null;
        return { id: String(u._id), name: u.firstName };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.uid;
      return session;
    },
  },
});

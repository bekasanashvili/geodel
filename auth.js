import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { normalizePhone } from "@/lib/util";

// Google sign-in is for senders only and is on when AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET are set.
export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

const findGoogleUser = (profile) =>
  User.findOne({ $or: [{ googleId: profile.sub }, { email: String(profile.email).toLowerCase() }] });

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: { phone: {}, password: {} },
      async authorize(c) {
        const phone = normalizePhone(c?.phone);
        if (!phone || !c?.password) return null;
        await db();
        const u = await User.findOne({ phone });
        if (!u || u.status === "blocked" || !u.passwordHash) return null;
        if (!(await bcrypt.compare(String(c.password), u.passwordHash))) return null;
        return { id: String(u._id), name: u.firstName };
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      if (!profile?.email_verified) return false;
      await db();
      const u = await findGoogleUser(profile);
      // Only senders may use Google; couriers, companies and admin keep phone + password.
      return !u || (u.role === "individual" && u.status !== "blocked");
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google") {
        await db();
        const u = await findGoogleUser(profile);
        if (u) {
          if (!u.googleId) await User.updateOne({ _id: u._id }, { googleId: profile.sub });
          token.uid = String(u._id);
          delete token.pending;
        } else {
          // New Google user: no account yet, they finish signing up at /register/google.
          delete token.uid;
          token.pending = {
            googleId: profile.sub,
            email: String(profile.email).toLowerCase(),
            firstName: profile.given_name ?? "",
            lastName: profile.family_name ?? "",
          };
        }
        return token;
      }
      if (user) {
        token.uid = user.id;
        delete token.pending;
      }
      // The finish-signup action calls unstable_update; pick up the account it just created.
      if (token.pending && !token.uid) {
        await db();
        const u = await User.findOne({ googleId: token.pending.googleId }).select("_id").lean();
        if (u) {
          token.uid = String(u._id);
          delete token.pending;
        }
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.uid;
      session.pending = token.pending;
      return session;
    },
  },
});

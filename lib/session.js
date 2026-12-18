import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "./db";
import { User } from "./models";

// The DB, not the JWT, is the source of truth for role/status (approval or blocking applies at once).
export const currentUser = cache(async () => {
  const s = await auth();
  if (!s?.user?.id) return null;
  await db();
  const u = await User.findById(s.user.id).lean();
  return u && u.status !== "blocked" ? u : null;
});

export const homeFor = (u) => ({ courier: "/courier", admin: "/admin", partner: "/partner" })[u.role] || "/dashboard";

export async function requireUser(roles) {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (roles && !roles.includes(u.role)) redirect(homeFor(u));
  return u;
}

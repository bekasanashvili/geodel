import { normalizePhone } from "./util";

// Passwordless demo login. Off unless DEMO_LOGIN=1. A production build also needs
// DEMO_LOGIN_PUBLIC=1: then anyone with the link can enter the mock accounts and admin,
// so use it only on a demo deployment with fake data.
export const demoEnabled = () =>
  process.env.DEMO_LOGIN === "1" && (process.env.NODE_ENV !== "production" || process.env.DEMO_LOGIN_PUBLIC === "1");

export const MOCK_PHONE_PREFIX = "5550000";

// Only mock accounts (npm run mock) and the seeded admin can be entered this way.
export function isDemoAccount(user) {
  return user.phone.startsWith(MOCK_PHONE_PREFIX) || (user.role === "admin" && user.phone === normalizePhone(process.env.ADMIN_PHONE));
}

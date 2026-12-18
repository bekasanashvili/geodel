import { normalizePhone } from "./util";

// Passwordless demo login. Off unless DEMO_LOGIN=1, and never in a production build,
// so a deployed site cannot be entered without a password.
export const demoEnabled = () => process.env.DEMO_LOGIN === "1" && process.env.NODE_ENV !== "production";

export const MOCK_PHONE_PREFIX = "5550000";

// Only mock accounts (npm run mock) and the seeded admin can be entered this way.
export function isDemoAccount(user) {
  return user.phone.startsWith(MOCK_PHONE_PREFIX) || (user.role === "admin" && user.phone === normalizePhone(process.env.ADMIN_PHONE));
}

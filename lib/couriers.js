import bcrypt from "bcryptjs";
import { User } from "./models";
import { normalizePhone } from "./util";

// Shared by admin and partner "new courier" forms. Returns { errors } or { ok }.
export async function createCourierFrom(formData, extra = {}) {
  const phone = normalizePhone(formData.get("phone"));
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const errors = [];
  if (!firstName) errors.push("firstName");
  if (!lastName) errors.push("lastName");
  if (!phone) errors.push("phone");
  if (password.length < 8) errors.push("password");
  if (errors.length) return { errors };
  if (await User.exists({ phone })) return { errors: ["phoneTaken"] };
  await User.create({
    role: "courier",
    firstName,
    lastName,
    phone,
    passwordHash: await bcrypt.hash(password, 10),
    zones: formData.getAll("zones"),
    ...extra,
  });
  return { ok: Date.now() }; // new key resets the form
}

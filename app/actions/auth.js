"use server";

import { AuthError } from "next-auth";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { normalizePhone, PLATFORMS, POSITIONS, validIdCode } from "@/lib/util";
import { buildPickup } from "@/lib/parcels";
import { activeZones } from "@/lib/data";

export async function login(_prev, formData) {
  try {
    await signIn("credentials", {
      phone: formData.get("phone"),
      password: formData.get("password"),
      redirectTo: "/go",
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: "invalidLogin" };
    throw e;
  }
}

export async function demoLogin(userId) {
  await signIn("demo", { userId, redirectTo: "/go" });
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function setLocale(formData) {
  (await cookies()).set("locale", formData.get("locale") === "en" ? "en" : "ka", { maxAge: 60 * 60 * 24 * 365 });
}

const registerSchema = z.object({
  role: z.enum(["individual", "partner"]),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  password: z.string().min(8).max(100),
  companyName: z.string().trim().max(100).optional().default(""),
  idCode: z.string().trim().max(20).optional().default(""),
});

export async function register(_prev, formData) {
  const input = Object.fromEntries(formData);
  const values = { ...input, password: "" };
  const r = registerSchema.safeParse(input);
  const errors = r.success ? [] : r.error.issues.map((i) => i.path[0]);
  const phone = normalizePhone(input.phone);
  if (!phone) errors.push("phone");
  const partner = input.role === "partner";

  await db();
  let pickup;
  if (partner) {
    if (!String(input.companyName ?? "").trim()) errors.push("companyName");
    if (!validIdCode(input.idCode)) errors.push("idCode");
    if (!POSITIONS.includes(input.position)) errors.push("position");
    else if (input.position === "other" && !String(input.positionOther ?? "").trim()) errors.push("positionOther");
  } else {
    if (!validIdCode(input.idCode)) errors.push("idCode");
    if (input.deliveryPartner && !(await User.exists({ _id: input.deliveryPartner, role: "partner", status: "active" }))) errors.push("deliveryPartner");
    const zonesById = new Map((await activeZones()).map((z) => [String(z._id), z]));
    const p = buildPickup(
      { ...input, senderName: `${input.firstName} ${input.lastName}`, senderPhone: input.phone, pickupAddress: input.address, pickupZone: input.zone },
      zonesById
    );
    if (p.errors) errors.push(...p.errors.map((e) => ({ pickupAddress: "address", pickupZone: "zone" })[e] ?? e));
    else pickup = p.pickup;
  }
  if (errors.length) return { errors: [...new Set(errors)], values };
  if (await User.exists({ phone })) return { errors: ["phoneTaken"], values };

  const d = r.data;
  await User.create({
    role: d.role,
    status: partner ? "pending" : "active",
    firstName: d.firstName,
    lastName: d.lastName,
    phone,
    passwordHash: await bcrypt.hash(d.password, 10),
    ...(partner
      ? { companyName: d.companyName, idCode: d.idCode.replace(/\s/g, ""),
          position: input.position,
          ...(input.position === "other" && { positionOther: String(input.positionOther).trim().slice(0, 60) }),
        }
      : {
          address: pickup.pickupAddress,
          zone: input.zone,
          shopName: pickup.shopName,
          platform: PLATFORMS.includes(pickup.platform) ? pickup.platform : undefined,
          idCode: d.idCode.replace(/\s/g, ""),
          ...(input.deliveryPartner && { deliveryPartner: input.deliveryPartner }),
        }),
  });
  await signIn("credentials", { phone, password: d.password, redirectTo: "/go" });
}

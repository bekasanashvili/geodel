"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import { z } from "zod";
import { db } from "@/lib/db";
import { Parcel, User } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { activePartners, activeZones, defaultTariff, historyEntry } from "@/lib/data";
import { buildParcel, buildPickup } from "@/lib/parcels";
import { PLATFORMS, validIdCode } from "@/lib/util";

async function activeSender() {
  const u = await requireUser(["individual"]);
  if (u.status !== "active") throw new Error("Account is not approved yet");
  // A blocked or unapproved company can't take new parcels: fall back to Geodel's couriers.
  if (u.deliveryPartner && !(await User.exists({ _id: u.deliveryPartner, role: "partner", status: "active" }))) u.deliveryPartner = undefined;
  return u;
}

async function context() {
  const [zones, defaults] = await Promise.all([activeZones(), defaultTariff()]);
  return { zonesById: new Map(zones.map((z) => [String(z._id), z])), zones, defaults };
}

export async function createParcel(_prev, formData) {
  const user = await activeSender();
  const input = Object.fromEntries(formData);
  const { zonesById, defaults } = await context();
  const p = buildPickup(input, zonesById);
  const r = buildParcel(user, input, p.pickup, zonesById, defaults);
  const errors = [...(p.errors ?? []), ...(r.errors ?? [])];
  if (errors.length) return { errors, values: input };
  const parcel = await Parcel.create(r.doc);
  redirect(`/dashboard?created=${parcel.trackingCode}`);
}

// Header -> field. Zone cell matches a zone name in Georgian or English, case-insensitive.
const COLUMNS = {
  recipient_name: "recipientName",
  recipient_phone: "recipientPhone",
  recipient_zone: "recipientZone",
  recipient_address: "recipientAddress",
  description: "description",
  cod_amount: "codAmount",
  fee_payer: "feePayer",
};
const MAX_ROWS = 500;

export async function importParcels(_prev, formData) {
  const user = await activeSender();
  const file = formData.get("file");
  if (!file || typeof file === "string" || file.size === 0) return { error: "noFile" };
  if (file.size > 2 * 1024 * 1024) return { error: "fileTooBig" };

  let rows;
  try {
    const wb = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer" });
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
  } catch {
    return { error: "badFile" };
  }
  if (rows.length === 0) return { error: "emptyFile" };
  if (rows.length > MAX_ROWS) return { error: "tooManyRows" };

  const { zonesById, zones, defaults } = await context();
  const zoneByName = new Map(zones.flatMap((z) => [[z.nameKa.toLowerCase(), z], [z.nameEn.toLowerCase(), z]]));
  const p = buildPickup(pickupFromProfile(user), zonesById);
  if (p.errors) return { error: "profileIncomplete" };

  const docs = [];
  const rowErrors = [];
  rows.forEach((row, i) => {
    const input = {};
    for (const [k, v] of Object.entries(row)) {
      const field = COLUMNS[k.trim().toLowerCase()];
      if (field) input[field] = String(v).trim();
    }
    input.recipientZone = String(zoneByName.get(String(input.recipientZone ?? "").toLowerCase())?._id ?? "");
    input.feePayer = (input.feePayer || "sender").toLowerCase();
    const r = buildParcel(user, input, p.pickup, zonesById, defaults);
    if (r.errors) rowErrors.push({ row: i + 2, fields: r.errors });
    else docs.push(r.doc);
  });
  // All or nothing, so a fixed file can be re-uploaded without duplicates.
  if (rowErrors.length) return { rowErrors };
  await Parcel.insertMany(docs);
  revalidatePath("/dashboard");
  return { created: docs.length };
}

function pickupFromProfile(u) {
  return {
    senderName: `${u.firstName} ${u.lastName}`.trim(),
    senderPhone: u.phone,
    pickupAddress: u.address,
    pickupZone: String(u.zone ?? ""),
    shopName: u.shopName ?? "",
    platform: u.platform ?? "",
  };
}

export async function cancelParcel(id) {
  const user = await activeSender();
  await db();
  await Parcel.updateOne(
    { _id: id, sender: user._id, status: { $in: ["created", "assigned_pickup"] } },
    { $set: { status: "cancelled" }, $unset: { courier: 1 }, $push: { history: historyEntry("cancelled", user._id) } }
  );
  revalidatePath("/dashboard");
}

const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  address: z.string().trim().min(1).max(300),
  zone: z.string().min(1),
  shopName: z.string().trim().max(100),
  platform: z.string(),
  idCode: z.string().refine(validIdCode),
  deliveryPartner: z.string().optional().default(""),
});

export async function updateProfile(_prev, formData) {
  const user = await requireUser(["individual"]);
  const input = Object.fromEntries(formData);
  const r = profileSchema.safeParse(input);
  const { zonesById } = await context();
  const errors = r.success ? [] : r.error.issues.map((i) => i.path[0]);
  if (!zonesById.has(input.zone)) errors.push("zone");
  const partner = r.success && r.data.deliveryPartner ? (await activePartners()).find((p) => String(p._id) === r.data.deliveryPartner) : null;
  if (r.success && r.data.deliveryPartner && !partner) errors.push("deliveryPartner");
  if (errors.length) return { errors };
  const { platform, deliveryPartner: _ignored, ...d } = r.data;
  await User.updateOne(
    { _id: user._id },
    {
      $set: { ...d, idCode: d.idCode.replace(/\s/g, ""), platform: PLATFORMS.includes(platform) ? platform : undefined, ...(partner && { deliveryPartner: partner._id }) },
      ...(!partner && { $unset: { deliveryPartner: 1 } }),
    }
  );
  revalidatePath("/dashboard", "layout");
  return { saved: true };
}

import { z } from "zod";
import { amounts, feeFor, normalizePhone, parseGel } from "./util";
import { historyEntry, newTrackingCode } from "./data";

const text = (max) => z.string().trim().min(1).max(max);

const schema = z.object({
  recipientName: text(100),
  recipientPhone: z.string().transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: "custom" }), z.NEVER)),
  recipientZone: z.string().min(1),
  recipientAddress: text(300),
  description: z.string().trim().max(500).optional().default(""),
  codAmount: z.any().transform((v, ctx) => parseGel(v) ?? (ctx.addIssue({ code: "custom" }), z.NEVER)),
  feePayer: z.enum(["sender", "recipient"]),
});

// Validates one parcel input; returns { doc } or { errors: [field, ...] }. Shared by the form and the import.
export function buildParcel(sender, input, pickup, zonesById, defaults) {
  const r = schema.safeParse(input);
  const errors = r.success ? [] : r.error.issues.map((i) => i.path[0]);
  const zone = zonesById.get(String(input.recipientZone));
  if (!zone) errors.push("recipientZone");
  if (errors.length) return { errors: [...new Set(errors)] };

  const fee = feeFor(zone.type, sender, defaults);
  const d = r.data;
  return {
    doc: {
      ...pickup,
      ...d,
      recipientZone: zone._id,
      trackingCode: newTrackingCode(),
      sender: sender._id,
      ...(sender.deliveryPartner && { partner: sender.deliveryPartner }),
      fee,
      ...amounts({ codAmount: d.codAmount, fee, feePayer: d.feePayer }),
      status: "created",
      history: [historyEntry("created", sender._id)],
    },
  };
}

const pickupSchema = z.object({
  senderName: text(100),
  senderPhone: z.string().transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: "custom" }), z.NEVER)),
  pickupAddress: text(300),
  pickupZone: z.string().min(1),
  shopName: z.string().trim().max(100).optional().default(""),
  platform: z.string().trim().max(30).optional().default(""),
});

export function buildPickup(input, zonesById) {
  const r = pickupSchema.safeParse(input);
  const errors = r.success ? [] : r.error.issues.map((i) => i.path[0]);
  if (!zonesById.get(String(input.pickupZone))) errors.push("pickupZone");
  return errors.length ? { errors: [...new Set(errors)] } : { pickup: r.data };
}

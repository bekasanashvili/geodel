"use server";

import { revalidatePath } from "next/cache";
import { Parcel } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { historyEntry } from "@/lib/data";
import { FAIL_REASONS, poolFilter } from "@/lib/util";

// Every move is one conditional update: the filter checks the current status and owner,
// so two couriers claiming the same parcel cannot both win.
async function move(filter, set, status, extra = {}) {
  const me = await requireUser(["courier"]);
  const f = typeof filter === "function" ? filter(me) : filter;
  await Parcel.updateMany(f, {
    $set: { status, ...set(me) },
    $push: { history: historyEntry(status, me._id, extra.note) },
    ...(extra.unsetCourier && { $unset: { courier: 1 } }),
    ...(extra.inc && { $inc: extra.inc }),
  });
  revalidatePath("/courier");
}

// Pickup group = all waiting parcels of one sender at one address.
export async function claimPickup(senderId, pickupAddress) {
  await move(
    (me) => ({ sender: senderId, pickupAddress, status: "created", pickupZone: { $in: me.zones }, ...poolFilter(me) }),
    (me) => ({ courier: me._id }),
    "assigned_pickup"
  );
}

export async function confirmPickup(senderId, pickupAddress) {
  await move((me) => ({ sender: senderId, pickupAddress, status: "assigned_pickup", courier: me._id }), () => ({}), "picked_up");
}

export async function dropAtHub() {
  await move((me) => ({ status: "picked_up", courier: me._id }), () => ({}), "at_hub", { unsetCourier: true });
}

export async function claimDelivery(id) {
  await move(
    (me) => ({ _id: id, status: "at_hub", recipientZone: { $in: me.zones }, ...poolFilter(me) }),
    (me) => ({ courier: me._id }),
    "out_for_delivery",
    { inc: { attempts: 1 } }
  );
}

export async function markDelivered(id) {
  await move((me) => ({ _id: id, status: "out_for_delivery", courier: me._id }), (me) => ({ deliveredBy: me._id }), "delivered");
}

export async function markFailed(id, formData) {
  const reason = formData.get("reason");
  if (!FAIL_REASONS.includes(reason)) throw new Error("Invalid reason");
  const note = String(formData.get("note") ?? "").slice(0, 300);
  await move((me) => ({ _id: id, status: "out_for_delivery", courier: me._id }), () => ({ failReason: reason }), "failed", {
    note: note || reason,
  });
}

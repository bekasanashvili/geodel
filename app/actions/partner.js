"use server";

import { revalidatePath } from "next/cache";
import { User } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { createCourierFrom } from "@/lib/couriers";

async function partner() {
  const me = await requireUser(["partner"]);
  if (me.status !== "active") throw new Error("Partner not approved");
  return me;
}

export async function createPartnerCourier(_prev, formData) {
  const me = await partner();
  const r = await createCourierFrom(formData, { partner: me._id });
  if (r.ok) revalidatePath("/partner");
  return r;
}

// A partner may only touch couriers it employs.
export async function setPartnerCourierZones(id, formData) {
  const me = await partner();
  await User.updateOne({ _id: id, role: "courier", partner: me._id }, { $set: { zones: formData.getAll("zones") } });
  revalidatePath("/partner");
}

export async function setPartnerCourierStatus(id, status) {
  const me = await partner();
  if (!["active", "blocked"].includes(status)) throw new Error("Bad status");
  await User.updateOne({ _id: id, role: "courier", partner: me._id }, { $set: { status } });
  revalidatePath("/partner");
}

"use server";

import { revalidatePath } from "next/cache";
import { Parcel, Setting, Transaction, User, Zone } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { historyEntry } from "@/lib/data";
import { parseGel } from "@/lib/util";
import { createCourierFrom } from "@/lib/couriers";

const admin = () => requireUser(["admin"]);
const done = (path) => revalidatePath(path);

function tariffFrom(formData) {
  const [a, b] = [formData.get("tbilisi"), formData.get("region")];
  const tbilisi = a ? parseGel(a) : null;
  const region = b ? parseGel(b) : null;
  if (tbilisi == null || region == null) throw new Error("Enter both tariffs");
  return { tbilisi, region };
}

// Any sender can have a contract tariff; empty fields mean "use default".
export async function setSenderTariff(id, formData) {
  await admin();
  const clear = !formData.get("tbilisi") && !formData.get("region");
  await User.updateOne({ _id: id, role: "individual" }, clear ? { $unset: { tariff: 1 } } : { $set: { tariff: tariffFrom(formData) } });
  done("/admin/companies");
}

export async function approvePartner(id) {
  await admin();
  await User.updateOne({ _id: id, role: "partner", status: "pending" }, { $set: { status: "active" } });
  revalidatePath("/admin", "layout");
}

export async function setUserStatus(id, status) {
  const me = await admin();
  if (!["active", "blocked"].includes(status) || String(me._id) === id) throw new Error("Not allowed");
  await User.updateOne({ _id: id, role: { $ne: "admin" } }, { $set: { status } });
  revalidatePath("/admin", "layout");
}

export async function createCourier(_prev, formData) {
  await admin();
  const r = await createCourierFrom(formData);
  if (r.ok) done("/admin/couriers");
  return r;
}

export async function setCourierZones(id, formData) {
  await admin();
  await User.updateOne({ _id: id, role: "courier" }, { $set: { zones: formData.getAll("zones") } });
  done("/admin/couriers");
}

export async function addZone(formData) {
  await admin();
  const nameKa = String(formData.get("nameKa") ?? "").trim();
  const nameEn = String(formData.get("nameEn") ?? "").trim();
  const type = formData.get("type");
  if (!nameKa || !nameEn || !["tbilisi", "region"].includes(type)) throw new Error("Invalid zone");
  await Zone.create({ nameKa, nameEn, type });
  done("/admin/settings");
}

export async function toggleZone(id, active) {
  await admin();
  await Zone.updateOne({ _id: id }, { $set: { active } });
  done("/admin/settings");
}

export async function setDefaultTariff(formData) {
  await admin();
  await Setting.updateOne({ key: "tariff" }, { $set: { value: tariffFrom(formData) } }, { upsert: true });
  done("/admin/settings");
}

// Parcels
export async function reassign(id, formData) {
  const me = await admin();
  const courier = formData.get("courier");
  const p = await Parcel.findById(id);
  if (!p || !["assigned_pickup", "picked_up", "out_for_delivery"].includes(p.status)) return;
  if (courier) {
    if (!(await User.exists({ _id: courier, role: "courier" }))) throw new Error("Not a courier");
    p.courier = courier;
    p.history.push(historyEntry(p.status, me._id, "reassigned"));
  } else {
    // Unassign: back to the matching pool.
    const back = { assigned_pickup: "created", picked_up: "at_hub", out_for_delivery: "at_hub" }[p.status];
    p.courier = undefined;
    p.status = back;
    p.history.push(historyEntry(back, me._id, "unassigned"));
  }
  await p.save();
  done("/admin/parcels");
}

const ADMIN_MOVES = {
  retry: { from: ["failed"], to: "at_hub" },
  return: { from: ["failed"], to: "returning" },
  returned: { from: ["returning"], to: "returned" },
  cancel: { from: ["created", "assigned_pickup"], to: "cancelled" },
};

export async function adminMove(id, move) {
  const me = await admin();
  const m = ADMIN_MOVES[move];
  if (!m) throw new Error("Unknown move");
  await Parcel.updateOne(
    { _id: id, status: { $in: m.from } },
    { $set: { status: m.to }, $unset: { courier: 1 }, $push: { history: historyEntry(m.to, me._id) } }
  );
  done("/admin/parcels");
}

// Money
export async function recordTransaction(type, userId, formData) {
  const me = await admin();
  const amount = parseGel(formData.get("amount"));
  if (!["payout", "handover"].includes(type) || !amount) throw new Error("Invalid amount");
  await Transaction.create({ type, user: userId, amount, note: String(formData.get("note") ?? "").slice(0, 200), by: me._id });
  done("/admin/money");
}

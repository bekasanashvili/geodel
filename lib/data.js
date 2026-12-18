import { randomInt } from "node:crypto";
import { db } from "./db";
import { Parcel, Setting, Transaction, User, Zone } from "./models";
import { trackingCode } from "./util";

export async function defaultTariff() {
  await db();
  const s = await Setting.findOne({ key: "tariff" }).lean();
  return s?.value ?? { tbilisi: 600, region: 1000 };
}

export async function activeZones() {
  await db();
  return Zone.find({ active: true }).sort({ type: -1, nameKa: 1 }).lean();
}

export async function activePartners() {
  await db();
  return User.find({ role: "partner", status: "active" }, { companyName: 1 }).sort({ companyName: 1 }).lean();
}

export function newTrackingCode() {
  return trackingCode(randomInt);
}

export const historyEntry = (status, by, note) => ({ status, by, note, at: new Date() });

// Map userId -> balance (tetri). sender: payouts owed; courier: cash on hand.
export async function balances(kind, userId) {
  await db();
  const field = kind === "sender" ? "sender" : "deliveredBy";
  const earned = await Parcel.aggregate([
    { $match: { status: "delivered", ...(userId && { [field]: userId }) } },
    { $group: { _id: `$${field}`, total: { $sum: kind === "sender" ? "$payoutAmount" : "$collectAmount" } } },
  ]);
  const settled = await Transaction.aggregate([
    { $match: { type: kind === "sender" ? "payout" : "handover", ...(userId && { user: userId }) } },
    { $group: { _id: "$user", total: { $sum: "$amount" } } },
  ]);
  const map = new Map(earned.map((e) => [String(e._id), e.total]));
  for (const s of settled) map.set(String(s._id), (map.get(String(s._id)) ?? 0) - s.total);
  return map;
}

const IN_TRANSIT = ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery", "failed", "returning"];

// One sender's money, broken down so the balance explains itself:
// collected − fees = earned; earned − paidOut = owed. inTransit is COD not yet collected.
export async function senderLedger(senderId) {
  await db();
  const [[parcels = {}], [paid = {}]] = await Promise.all([
    Parcel.aggregate([
      { $match: { sender: senderId, status: { $in: ["delivered", ...IN_TRANSIT] } } },
      {
        $group: {
          _id: null,
          collected: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$codAmount", 0] } },
          earned: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$payoutAmount", 0] } },
          inTransit: { $sum: { $cond: [{ $in: ["$status", IN_TRANSIT] }, "$codAmount", 0] } },
        },
      },
    ]),
    Transaction.aggregate([{ $match: { type: "payout", user: senderId } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);
  const collected = parcels.collected ?? 0;
  const earned = parcels.earned ?? 0;
  const paidOut = paid.total ?? 0;
  return { collected, fees: collected - earned, paidOut, owed: earned - paidOut, inTransit: parcels.inTransit ?? 0 };
}

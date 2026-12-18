// Local mock data for visual checks: senders, couriers, parcels in every status, payouts and handovers.
// Run after `npm run seed`:  npm run mock          (adds mock data, replacing earlier mock data)
//                            npm run mock -- --reset (removes mock data only)
// Mock accounts use phones 555 000 0XX and the password MOCK_PASSWORD from .env.local. Never run against production.
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Parcel, Setting, Transaction, User, Zone } from "../lib/models.js";
import { amounts, feeFor, trackingCode } from "../lib/util.js";

const PHONE_PREFIX = "5550000";

// Hosted DB only with an explicit flag, so a real production database isn't filled by accident.
if (/mongodb\+srv|mongodb\.net/.test(process.env.MONGODB_URI ?? "") && !process.argv.includes("--allow-remote"))
  throw new Error("Refusing to write mock data to a hosted database (pass --allow-remote to a demo database)");
await mongoose.connect(process.env.MONGODB_URI);

const mockUsers = await User.find({ phone: { $regex: `^${PHONE_PREFIX}` } }, { _id: 1 }).lean();
const mockIds = mockUsers.map((u) => u._id);
await Promise.all([
  Parcel.deleteMany({ sender: { $in: mockIds } }),
  Transaction.deleteMany({ user: { $in: mockIds } }),
  User.deleteMany({ _id: { $in: mockIds } }),
]);
if (process.argv.includes("--reset")) {
  console.log("mock data removed");
  await mongoose.disconnect();
  process.exit(0);
}

if (!process.env.MOCK_PASSWORD) throw new Error("Set MOCK_PASSWORD in .env.local");
const zones = await Zone.find({ active: true }).lean();
if (zones.length === 0) throw new Error("No zones: run `npm run seed` first");
const zone = (en) => zones.find((z) => z.nameEn === en);
const tbilisi = zones.filter((z) => z.type === "tbilisi");
const regions = zones.filter((z) => z.type === "region");
const defaults = (await Setting.findOne({ key: "tariff" }).lean())?.value ?? { tbilisi: 600, region: 1000 };

// Seeded PRNG so every run produces the same data.
let seed = 42;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rand() * a.length)];

const passwordHash = await bcrypt.hash(process.env.MOCK_PASSWORD, 10);
let n = 0;
const phone = () => `${PHONE_PREFIX}${String(++n).padStart(2, "0")}`;

const senders = await User.insertMany([
  { role: "individual", status: "active", firstName: "ლევან", lastName: "ქავთარაძე", idCode: "405987321", shopName: "Tbilisi Shoes", platform: "instagram", address: "პეკინის გამზ. 24", zone: zone("Tbilisi, Saburtalo")._id, tariff: { tbilisi: 450, region: 800 } },
  { role: "individual", status: "active", firstName: "მარიამ", lastName: "გელაშვილი", idCode: "01024056789", shopName: "სათამაშოები Kids", platform: "facebook", address: "აღმაშენებლის გამზ. 112", zone: zone("Tbilisi, Chughureti")._id },
  { role: "individual", status: "active", firstName: "გიორგი", lastName: "ბერიძე", idCode: "01001022334", shopName: "Vinyl Store", platform: "website", address: "რუსთაველის გამზ. 8", zone: zone("Tbilisi, Mtatsminda")._id },
  { role: "individual", status: "active", firstName: "ნინო", lastName: "კაპანაძე", idCode: "01017011223", shopName: "Nino Handmade", platform: "facebook", address: "ჭავჭავაძის გამზ. 37", zone: zone("Tbilisi, Vake")._id },
  { role: "individual", status: "active", firstName: "დავით", lastName: "ლომიძე", idCode: "61001098765", shopName: "", address: "გორგილაძის ქ. 15", zone: zone("Batumi")._id },
].map((u) => ({ ...u, phone: phone(), passwordHash })));

const couriers = await User.insertMany([
  { firstName: "ბექა", lastName: "მაისურაძე", zones: tbilisi.slice(0, 5).map((z) => z._id) },
  { firstName: "სანდრო", lastName: "წიკლაური", zones: tbilisi.slice(5).map((z) => z._id) },
  { firstName: "ოთარ", lastName: "ჯაფარიძე", zones: regions.map((z) => z._id) },
  { firstName: "ირაკლი", lastName: "ხუციშვილი", status: "blocked", zones: [] },
].map((c) => ({ role: "courier", status: "active", ...c, phone: phone(), passwordHash })));

// Delivery companies: three approved (each with its own couriers), one waiting for approval.
const partners = await User.insertMany([
  { status: "active", firstName: "ნიკოლოზ", lastName: "წერეთელი", companyName: "Express Kurieri LLC", idCode: "405123456", position: "director" },
  { status: "active", firstName: "თეა", lastName: "ხარაიშვილი", companyName: "Batumi Delivery LLC", idCode: "445987654", position: "manager" },
  { status: "active", firstName: "ზაზა", lastName: "ჭელიძე", companyName: "Kutaisi Courier LLC", idCode: "212345678", position: "founder" },
  { status: "pending", firstName: "ლაშა", lastName: "გიორგაძე", companyName: "Fast Box LLC", idCode: "406112233", position: "cofounder" },
].map((u) => ({ role: "partner", ...u, phone: phone(), passwordHash })));
const allZones = [...tbilisi, ...regions].map((z) => z._id);
const partnerCouriers = await User.insertMany([
  { firstName: "გიგა", lastName: "ბაქრაძე", partner: partners[0]._id },
  { firstName: "მიშო", lastName: "კვირიკაშვილი", partner: partners[0]._id },
  { firstName: "ნოდარ", lastName: "ბოლქვაძე", partner: partners[1]._id },
  { firstName: "ვახო", lastName: "ქარცივაძე", partner: partners[2]._id },
].map((c) => ({ role: "courier", status: "active", zones: allZones, ...c, phone: phone(), passwordHash })));
couriers.push(...partnerCouriers);
// Two senders work with a delivery company; their parcels go only to that company's couriers.
for (const [s, partner] of [[senders[0], partners[0]], [senders[3], partners[2]]]) {
  s.deliveryPartner = partner._id;
  await User.updateOne({ _id: s._id }, { $set: { deliveryPartner: partner._id } });
}

const firstNames = ["ანა", "თამარ", "ლუკა", "ნიკა", "ქეთი", "სალომე", "ზურა", "მაკა", "ელენე", "Giorgi", "Sophie", "დათო", "ეკა", "თორნიკე"];
const lastNames = ["მელაძე", "ჩხეიძე", "ნოზაძე", "Beridze", "აბაშიძე", "ცინცაძე", "გოგოლაძე", "Kvaratskhelia", "შენგელია"];
const streets = ["ვაჟა-ფშაველას გამზ.", "წერეთლის გამზ.", "ყაზბეგის გამზ.", "ბახტრიონის ქ.", "Paliashvili St", "ნუცუბიძის ქ.", "გამსახურდიას ქ.", "Chavchavadze Ave"];
const items = ["ფეხსაცმელი 38", "მაისური M", "სათამაშო მანქანა", "ვინილის ფირფიტა", "ხელნაკეთი სამაჯური", "Jacket L", "წიგნი", "ჩანთა", ""];
const reasons = ["no_answer", "refused", "wrong_address", "rescheduled", "other"];

// Status -> path the parcel took, so history and timestamps are consistent.
const PATHS = {
  created: ["created"],
  assigned_pickup: ["created", "assigned_pickup"],
  picked_up: ["created", "assigned_pickup", "picked_up"],
  at_hub: ["created", "assigned_pickup", "picked_up", "at_hub"],
  out_for_delivery: ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery"],
  delivered: ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery", "delivered"],
  failed: ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery", "failed"],
  returning: ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery", "failed", "returning"],
  returned: ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery", "failed", "returning", "returned"],
  cancelled: ["created", "cancelled"],
};
const MIX = [
  ...Array(18).fill("delivered"), ...Array(5).fill("created"), ...Array(3).fill("assigned_pickup"), ...Array(2).fill("picked_up"),
  ...Array(5).fill("at_hub"), ...Array(4).fill("out_for_delivery"), ...Array(3).fill("failed"), "returning", "returned", ...Array(2).fill("cancelled"),
];
const code = () => trackingCode((n) => Math.floor(rand() * n));

const activeSenders = senders.filter((s) => s.status === "active");
const courierFor = (z, partner) => {
  const team = couriers.filter((c) => c.status === "active" && String(c.partner ?? "") === String(partner ?? ""));
  return team.find((c) => c.zones.some((id) => String(id) === String(z._id))) ?? team[0];
};
const now = Date.now();
const parcels = MIX.map((status, i) => {
  const sender = activeSenders[i % activeSenders.length];
  const rz = rand() < 0.75 ? pick(tbilisi) : pick(regions);
  const fee = feeFor(rz.type, sender, defaults);
  const prepaid = rand() < 0.2;
  const codAmount = prepaid ? 0 : Math.round(15 + rand() * 185) * 100;
  const feePayer = rand() < 0.6 ? "sender" : "recipient";
  const pickupCourier = courierFor(zones.find((z) => String(z._id) === String(sender.zone)), sender.deliveryPartner);
  const deliveryCourier = courierFor(rz, sender.deliveryPartner);
  const path = PATHS[status];
  const start = now - (status === "delivered" ? 2 + rand() * 12 : rand() * 2) * 86400000;
  const history = path.map((s, k) => ({
    status: s,
    at: new Date(start + k * (1 + rand() * 3) * 3600000),
    by: ["assigned_pickup", "picked_up", "at_hub"].includes(s) ? pickupCourier._id : ["out_for_delivery", "delivered", "failed"].includes(s) ? deliveryCourier._id : sender._id,
    ...(s === "failed" && { note: "" }),
  }));
  const holder = { assigned_pickup: pickupCourier, picked_up: pickupCourier, out_for_delivery: deliveryCourier }[status];
  const recipientFirst = pick(firstNames);
  return {
    trackingCode: code(),
    sender: sender._id,
    ...(sender.deliveryPartner && { partner: sender.deliveryPartner }),
    senderName: `${sender.firstName} ${sender.lastName}`,
    senderPhone: sender.phone,
    pickupAddress: sender.address,
    pickupZone: sender.zone,
    shopName: sender.shopName,
    platform: sender.platform,
    recipientName: `${recipientFirst} ${pick(lastNames)}`,
    recipientPhone: `5${pick(["55", "57", "58", "59", "91", "93", "98"])}${String(Math.floor(rand() * 1e6)).padStart(6, "0")}`,
    recipientZone: rz._id,
    recipientAddress: `${pick(streets)} ${1 + Math.floor(rand() * 120)}${rand() < 0.4 ? `, ბ. ${1 + Math.floor(rand() * 60)}` : ""}`,
    description: pick(items),
    codAmount,
    feePayer,
    fee,
    ...amounts({ codAmount, fee, feePayer }),
    status,
    ...(holder && { courier: holder._id }),
    ...(status === "delivered" && { deliveredBy: deliveryCourier._id }),
    ...(path.includes("failed") && { failReason: pick(reasons) }),
    attempts: path.includes("out_for_delivery") ? 1 + (status === "returned" ? 1 : 0) : 0,
    history,
    createdAt: history[0].at,
    updatedAt: history.at(-1).at,
  };
});
await Parcel.insertMany(parcels, { timestamps: false });

// Pay out part of what senders earned and take part of the couriers' cash, so balances are non-trivial.
const delivered = parcels.filter((p) => p.status === "delivered");
const sum = (list, f) => list.reduce((a, p) => a + p[f], 0);
const tx = [];
for (const s of activeSenders) {
  const earned = sum(delivered.filter((p) => String(p.sender) === String(s._id)), "payoutAmount");
  if (earned > 2000) tx.push({ type: "payout", user: s._id, amount: Math.round(earned * 0.6), note: "TBC გადარიცხვა", createdAt: new Date(now - 86400000) });
}
for (const c of couriers) {
  const cash = sum(delivered.filter((p) => String(p.deliveredBy) === String(c._id)), "collectAmount");
  if (cash > 0) tx.push({ type: "handover", user: c._id, amount: Math.round(cash * 0.5), note: "ოფისში ჩაბარდა", createdAt: new Date(now - 43200000) });
}
await Transaction.insertMany(tx, { timestamps: false });

console.log(`mock data: ${senders.length} senders, ${couriers.length} couriers, ${partners.length} delivery companies, ${parcels.length} parcels, ${tx.length} transactions`);
console.log(`log in with phones ${PHONE_PREFIX}01..${PHONE_PREFIX}${String(n).padStart(2, "0")} and MOCK_PASSWORD from .env.local`);
await mongoose.disconnect();

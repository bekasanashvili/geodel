// Idempotent: creates zones, default tariff and the first admin only when missing.
// Run: npm run seed  (reads MONGODB_URI, ADMIN_PHONE, ADMIN_PASSWORD from .env.local)
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User, Zone, Setting } from "../lib/models.js";
import { normalizePhone } from "../lib/util.js";

const tbilisi = [
  ["ვაკე", "Vake"], ["საბურთალო", "Saburtalo"], ["მთაწმინდა", "Mtatsminda"], ["კრწანისი", "Krtsanisi"],
  ["ისანი", "Isani"], ["სამგორი", "Samgori"], ["ჩუღურეთი", "Chughureti"], ["დიდუბე", "Didube"],
  ["ნაძალადევი", "Nadzaladevi"], ["გლდანი", "Gldani"],
];
const regions = [
  ["ბათუმი", "Batumi"], ["ქუთაისი", "Kutaisi"], ["რუსთავი", "Rustavi"], ["ზუგდიდი", "Zugdidi"], ["გორი", "Gori"],
  ["ფოთი", "Poti"], ["თელავი", "Telavi"], ["მცხეთა", "Mtskheta"], ["ზესტაფონი", "Zestaponi"], ["სამტრედია", "Samtredia"],
  ["ხაშური", "Khashuri"], ["ახალციხე", "Akhaltsikhe"], ["ოზურგეთი", "Ozurgeti"], ["მარნეული", "Marneuli"],
  ["ქობულეთი", "Kobuleti"], ["ბორჯომი", "Borjomi"], ["სენაკი", "Senaki"],
];

await mongoose.connect(process.env.MONGODB_URI);

if ((await Zone.countDocuments()) === 0) {
  await Zone.insertMany([
    ...tbilisi.map(([nameKa, nameEn]) => ({ nameKa: `თბილისი, ${nameKa}`, nameEn: `Tbilisi, ${nameEn}`, type: "tbilisi" })),
    ...regions.map(([nameKa, nameEn]) => ({ nameKa, nameEn, type: "region" })),
  ]);
  console.log("zones created");
}

await Setting.updateOne({ key: "tariff" }, { $setOnInsert: { value: { tbilisi: 600, region: 1000 } } }, { upsert: true });

const phone = normalizePhone(process.env.ADMIN_PHONE);
if (!phone || !process.env.ADMIN_PASSWORD) throw new Error("Set ADMIN_PHONE (5XXXXXXXX) and ADMIN_PASSWORD");
if (!(await User.exists({ role: "admin" }))) {
  await User.create({
    role: "admin",
    firstName: "Admin",
    lastName: "",
    phone,
    passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10),
  });
  console.log(`admin created: ${phone}`);
}

await mongoose.disconnect();

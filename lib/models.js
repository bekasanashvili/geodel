import mongoose, { Schema } from "mongoose";
import { STATUSES, FAIL_REASONS, PLATFORMS, POSITIONS } from "./util.js";

const { ObjectId } = Schema.Types;
const tariffSchema = new Schema({ tbilisi: Number, region: Number }, { _id: false });

const UserSchema = new Schema(
  {
    role: { type: String, enum: ["individual", "partner", "courier", "admin"], required: true }, // individual = any sender, shops included; partner = delivery company
    status: { type: String, enum: ["active", "pending", "blocked"], default: "active" },
    firstName: String,
    lastName: String,
    phone: { type: String, required: true, unique: true },
    passwordHash: { type: String, required() { return !this.googleId; } }, // Google senders may have none
    email: { type: String, lowercase: true, unique: true, sparse: true }, // from Google sign-in
    googleId: { type: String, unique: true, sparse: true },
    address: String,
    zone: { type: ObjectId, ref: "Zone" },
    shopName: String,
    platform: { type: String, enum: PLATFORMS },
    companyName: String, // partner legal name
    idCode: String, // personal number or company ID code
    deliveryPartner: { type: ObjectId, ref: "User" }, // sender: delivery company that handles their parcels (none = Geodel)
    position: { type: String, enum: POSITIONS }, // partner contact person's role
    positionOther: String, // typed role when position is "other"
    tariff: { type: tariffSchema, default: undefined }, // sender contract, tetri
    zones: [{ type: ObjectId, ref: "Zone" }], // courier zones
    partner: { type: ObjectId, ref: "User", index: true }, // courier employed by a partner
  },
  { timestamps: true }
);

const ZoneSchema = new Schema({
  nameKa: { type: String, required: true },
  nameEn: { type: String, required: true },
  type: { type: String, enum: ["tbilisi", "region"], required: true },
  active: { type: Boolean, default: true },
});

const SettingSchema = new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed });

const HistorySchema = new Schema(
  { status: String, at: { type: Date, default: Date.now }, by: { type: ObjectId, ref: "User" }, note: String },
  { _id: false }
);

// All money fields are integer tetri.
const ParcelSchema = new Schema(
  {
    trackingCode: { type: String, required: true, unique: true },
    sender: { type: ObjectId, ref: "User", required: true, index: true },
    senderName: String,
    senderPhone: String,
    pickupAddress: String,
    pickupZone: { type: ObjectId, ref: "Zone" },
    shopName: String,
    platform: String,
    recipientName: String,
    recipientPhone: String,
    recipientZone: { type: ObjectId, ref: "Zone" },
    recipientAddress: String,
    description: String,
    codAmount: { type: Number, default: 0 },
    feePayer: { type: String, enum: ["sender", "recipient"], default: "sender" },
    fee: Number,
    collectAmount: Number,
    payoutAmount: Number,
    status: { type: String, enum: STATUSES, default: "created", index: true },
    partner: { type: ObjectId, ref: "User", index: true }, // delivery company chosen by the sender; only its couriers take it
    courier: { type: ObjectId, ref: "User", index: true },
    deliveredBy: { type: ObjectId, ref: "User" },
    failReason: { type: String, enum: FAIL_REASONS },
    attempts: { type: Number, default: 0 },
    history: [HistorySchema],
  },
  { timestamps: true }
);

// payout: office -> sender bank transfer. handover: courier cash -> office.
const TransactionSchema = new Schema(
  {
    type: { type: String, enum: ["payout", "handover"], required: true },
    user: { type: ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true },
    note: String,
    by: { type: ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);
export const User = model("User", UserSchema);
export const Zone = model("Zone", ZoneSchema);
export const Setting = model("Setting", SettingSchema);
export const Parcel = model("Parcel", ParcelSchema);
export const Transaction = model("Transaction", TransactionSchema);

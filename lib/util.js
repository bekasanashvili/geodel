// Pure helpers: no DB, no Next imports, so they run in tests and client components.

export const STATUSES = [
  "created",
  "assigned_pickup",
  "picked_up",
  "at_hub",
  "out_for_delivery",
  "delivered",
  "failed",
  "returning",
  "returned",
  "cancelled",
];

export const FAIL_REASONS = ["no_answer", "refused", "wrong_address", "rescheduled", "other"];
export const PLATFORMS = ["facebook", "instagram", "website", "other"];
// Delivery company contact person: their role in the company.
export const POSITIONS = ["director", "founder", "cofounder", "manager", "employee", "other"];

// "12,5" / "12.50" GEL -> 1250 tetri. Returns null when not a valid non-negative amount.
export function parseGel(value) {
  const s = String(value ?? "").trim().replace(",", ".");
  if (s === "") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

// Non-breaking space keeps "50.00 ₾" on one line.
export const gel = (tetri) => `${((tetri ?? 0) / 100).toFixed(2)}\u00a0₾`;

export function amounts({ codAmount, fee, feePayer }) {
  return {
    collectAmount: codAmount + (feePayer === "recipient" ? fee : 0),
    payoutAmount: codAmount - (feePayer === "sender" ? fee : 0),
  };
}

// Company contract tariff wins over the default pair.
export function feeFor(zoneType, sender, defaults) {
  const t = sender.tariff?.tbilisi != null ? sender.tariff : defaults;
  return zoneType === "tbilisi" ? t.tbilisi : t.region;
}

// Georgian mobile: 5XXXXXXXX, optional +995 prefix, any separators.
export function normalizePhone(value) {
  let d = String(value ?? "").replace(/\D/g, "");
  if (d.startsWith("995")) d = d.slice(3);
  return /^5\d{8}$/.test(d) ? d : null;
}

// 10 digits, never starting with 0, so it survives being typed or read out as a number.
export function trackingCode(randomInt) {
  let s = String(1 + randomInt(9));
  for (let i = 0; i < 9; i++) s += randomInt(10);
  return s;
}

// Georgian company ID (9 digits) or a sole trader's personal number (11 digits); spaces ignored.
export const validIdCode = (v) => /^(\d{9}|\d{11})$/.test(String(v ?? "").replace(/\s/g, ""));

// Which parcels a courier may take: their company's, or Geodel's own (no company) for Geodel couriers.
export const poolFilter = (courier) => ({ partner: courier.partner ?? null });

// What a person types: spaces and dashes allowed.
export const cleanCode = (value) => String(value ?? "").replace(/[\s-]/g, "").toUpperCase();

export const zoneName = (zone, locale) => (zone ? (locale === "en" ? zone.nameEn : zone.nameKa) : "");

export const fmtDate = (d, locale) =>
  new Date(d).toLocaleString(locale === "en" ? "en-GB" : "ka-GE", {
    timeZone: "Asia/Tbilisi",
    dateStyle: "short",
    timeStyle: "short",
  });

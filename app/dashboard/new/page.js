import { getLocale } from "next-intl/server";
import { requireUser } from "@/lib/session";
import { activeZones, defaultTariff } from "@/lib/data";
import { zoneName } from "@/lib/util";
import ParcelForm from "./ParcelForm";

export default async function NewParcel() {
  const user = await requireUser(["individual"]);
  const [zones, defaults, locale] = await Promise.all([activeZones(), defaultTariff(), getLocale()]);
  const tariff = user.tariff?.tbilisi != null ? user.tariff : defaults;
  const profile = {
    senderName: `${user.firstName} ${user.lastName}`.trim(),
    senderPhone: user.phone,
    pickupAddress: user.address ?? "",
    pickupZone: String(user.zone ?? ""),
    shopName: user.shopName ?? "",
    platform: user.platform ?? "",
  };
  return (
    <ParcelForm
      zones={zones.map((z) => ({ id: String(z._id), name: zoneName(z, locale), type: z.type }))}
      tariff={{ tbilisi: tariff.tbilisi, region: tariff.region }}
      profile={profile}
    />
  );
}

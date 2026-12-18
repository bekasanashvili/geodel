import { getLocale } from "next-intl/server";
import { requireUser } from "@/lib/session";
import { activePartners, activeZones } from "@/lib/data";
import { gel, zoneName } from "@/lib/util";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const user = await requireUser(["individual"]);
  const [zones, partners, locale] = await Promise.all([activeZones(), activePartners(), getLocale()]);
  return (
    <ProfileForm
      zones={zones.map((z) => ({ id: String(z._id), name: zoneName(z, locale) }))}
      partners={partners.map((p) => ({ id: String(p._id), name: p.companyName }))}
      user={{
        role: user.role,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        address: user.address ?? "",
        zone: String(user.zone ?? ""),
        shopName: user.shopName ?? "",
        platform: user.platform ?? "",
        idCode: user.idCode ?? "",
        deliveryPartner: String(user.deliveryPartner ?? ""),
        tariff: user.tariff?.tbilisi != null ? `${gel(user.tariff.tbilisi)} / ${gel(user.tariff.region)}` : null,
      }}
    />
  );
}

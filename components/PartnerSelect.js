"use client";

import { useTranslations } from "next-intl";

// Delivery company a sender works with; empty = Geodel's own couriers.
export default function PartnerSelect({ partners, defaultValue }) {
  const t = useTranslations("auth");
  return (
    <select name="deliveryPartner" defaultValue={defaultValue ?? ""} className="input">
      <option value="">{t("geodelCouriers")}</option>
      {partners.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}

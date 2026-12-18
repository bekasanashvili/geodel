"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { updateProfile } from "@/app/actions/sender";
import Field from "@/components/Field";
import ZoneSelect from "@/components/ZoneSelect";
import PlatformSelect from "@/components/PlatformSelect";
import PartnerSelect from "@/components/PartnerSelect";
import { gel } from "@/lib/util";

export default function ProfileForm({ zones, partners, user }) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const e = state?.errors;
  return (
    <form action={action} className="card mx-auto grid max-w-xl gap-4 sm:grid-cols-2">
      <h1 className="h1 sm:col-span-2">{t("profileTitle")}</h1>
      <p className="muted sm:col-span-2">
        {t("phone")}: {user.phone}
        {user.tariff?.tbilisi != null && ` · ${t("contractTariff")}: ${gel(user.tariff.tbilisi)} / ${gel(user.tariff.region)}`}
      </p>
      <Field name="firstName" label={t("firstName")} errors={e} defaultValue={user.firstName} required />
      <Field name="lastName" label={t("lastName")} errors={e} defaultValue={user.lastName} required />
      <Field name="idCode" label={t("personalId")} errors={e} defaultValue={user.idCode} inputMode="numeric" required />
      <Field name="deliveryPartner" label={t("deliveryPartner")} errors={e}>
        <PartnerSelect partners={partners} defaultValue={user.deliveryPartner} />
      </Field>
      <Field name="shopName" label={t("shopName")} errors={e} defaultValue={user.shopName} />
      <Field name="platform" label={t("platform")} errors={e}>
        <PlatformSelect defaultValue={user.platform} />
      </Field>
      <Field name="zone" label={t("zone")} errors={e}>
        <ZoneSelect zones={zones} name="zone" defaultValue={user.zone} placeholder={t("choose")} required />
      </Field>
      <Field name="address" label={t("address")} errors={e} defaultValue={user.address} required />
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn" disabled={pending}>
          {t("save")}
        </button>
        {state?.saved && <span className="text-sm text-emerald-700">{t("saved")}</span>}
      </div>
    </form>
  );
}

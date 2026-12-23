"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { register } from "@/app/actions/auth";
import Field from "@/components/Field";
import ZoneSelect from "@/components/ZoneSelect";
import PlatformSelect from "@/components/PlatformSelect";
import PartnerSelect from "@/components/PartnerSelect";
import { POSITIONS } from "@/lib/util";

export default function RegisterForm({ zones, partners, google, googleButton }) {
  const t = useTranslations("auth");
  const tp = useTranslations("position");
  const [state, action, pending] = useActionState(register, undefined);
  const v = state?.values ?? (google ? { firstName: google.firstName, lastName: google.lastName } : {});
  const [role, setRole] = useState(v.role ?? "individual");
  const [position, setPosition] = useState(v.position ?? "");
  const e = state?.errors;
  return (
    <form action={action} className="card mx-auto max-w-xl space-y-4">
      <h1 className="h1">{google ? t("googleFinishTitle") : t("registerTitle")}</h1>
      {google && <p className="muted">{t("googleFinishHint", { email: google.email })}</p>}
      {google && <input type="hidden" name="google" value="1" />}
      {/* Sent from state: React resets the form after an action, which would flip the radios back. */}
      <input type="hidden" name="role" value={google ? "individual" : role} />
      <div className={google ? "hidden" : "grid grid-cols-2 gap-2"}>
        {["individual", "partner"].map((r) => (
          <label key={r} className={`cursor-pointer rounded-lg border p-3 text-sm ${role === r ? "border-ink bg-navy-50 ring-1 ring-ink" : "border-slate-300"}`}>
            <input type="radio" name="roleChoice" value={r} checked={role === r} onChange={() => setRole(r)} className="mr-2" />
            <b>{t(r)}</b>
            <span className="mt-1 block text-xs text-slate-700">{t(`${r}Hint`)}</span>
          </label>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        {role === "partner" && (
          <>
            <Field name="companyName" label={t("companyName")} errors={e} defaultValue={v.companyName} required />
            <Field name="idCode" label={t("idCode")} errors={e} defaultValue={v.idCode} inputMode="numeric" required />
          </>
        )}
        <Field name="firstName" label={role === "partner" ? t("contactFirstName") : t("firstName")} errors={e} defaultValue={v.firstName} required />
        <Field name="lastName" label={role === "partner" ? t("contactLastName") : t("lastName")} errors={e} defaultValue={v.lastName} required />
        {role === "individual" && (
          <Field name="idCode" label={t("personalId")} errors={e} defaultValue={v.idCode} inputMode="numeric" required />
        )}
        {role === "partner" && (
          <>
            <Field name="position" label={t("position")} errors={e}>
              {/* Value sent via hidden input: React resets the form after an action. */}
              <input type="hidden" name="position" value={position} />
              <select value={position} onChange={(ev) => setPosition(ev.target.value)} className="input" required>
                <option value="" disabled>
                  {t("choose")}
                </option>
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {tp(p)}
                  </option>
                ))}
              </select>
            </Field>
            {position === "other" && (
              <Field name="positionOther" label={t("positionOther")} errors={e} defaultValue={v.positionOther} maxLength={60} required autoFocus />
            )}
          </>
        )}
        <Field name="phone" label={t("phone")} errors={e} defaultValue={v.phone} type="tel" placeholder="5XX XXX XXX" required />
        {!google && <Field name="password" label={t("password")} errors={e} type="password" minLength={8} autoComplete="new-password" required />}
        {role === "individual" && (
          <>
            <Field name="shopName" label={<>{t("shopName")} <span className="font-normal text-slate-500">({t("optional")})</span></>} errors={e} defaultValue={v.shopName} />
            <Field name="platform" label={<>{t("platform")} <span className="font-normal text-slate-500">({t("optional")})</span></>} errors={e}>
              <PlatformSelect defaultValue={v.platform} />
            </Field>
            <Field name="zone" label={t("zone")} errors={e}>
              <ZoneSelect zones={zones} name="zone" defaultValue={v.zone} placeholder={t("choose")} required />
            </Field>
            <Field name="address" label={t("address")} errors={e} defaultValue={v.address} required />
            <Field name="deliveryPartner" label={<>{t("deliveryPartner")} <span className="font-normal text-slate-500">({t("optional")})</span></>} errors={e}>
              <PartnerSelect partners={partners} defaultValue={v.deliveryPartner} />
            </Field>
          </>
        )}
      </div>
      {e?.includes("phoneTaken") && <p className="err">{t("phoneTaken")}</p>}
      {e?.includes("googleExpired") && <p className="err">{t("googleExpired")}</p>}
      {e?.includes("rateLimited") && <p className="err">{t("rateLimited", { wait: state.wait })}</p>}
      {role === "partner" && <p className="muted">{t("partnerApprovalNote")}</p>}
      <button className="btn w-full" disabled={pending}>
        {t("registerButton")}
      </button>
      {!google && role === "individual" && googleButton}
    </form>
  );
}

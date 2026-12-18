"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createParcel } from "@/app/actions/sender";
import { amounts, gel, parseGel } from "@/lib/util";
import Field from "@/components/Field";
import ZoneSelect from "@/components/ZoneSelect";
import PlatformSelect from "@/components/PlatformSelect";

export default function ParcelForm({ zones, tariff, profile }) {
  const t = useTranslations("parcel");
  const [state, action, pending] = useActionState(createParcel, undefined);
  const v = state?.values ?? profile;
  const e = state?.errors;
  const [zoneId, setZoneId] = useState(v.recipientZone ?? "");
  const [paid, setPaid] = useState(v.codAmount && v.codAmount !== "0" ? "cod" : "paid");
  const [cod, setCod] = useState(v.codAmount ?? "");
  const [feePayer, setFeePayer] = useState(v.feePayer ?? "sender");

  const zone = zones.find((z) => z.id === zoneId);
  const fee = zone ? tariff[zone.type] : null;
  const codAmount = paid === "paid" ? 0 : parseGel(cod);
  const preview = fee != null && codAmount != null ? amounts({ codAmount, fee, feePayer }) : null;

  return (
    <form action={action} className="mx-auto max-w-3xl space-y-5">
      <h1 className="h1">{t("title")}</h1>

      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">{t("pickup")}</h2>
        <Field name="senderName" label={t("senderName")} errors={e} defaultValue={v.senderName} required />
        <Field name="senderPhone" label={t("senderPhone")} errors={e} defaultValue={v.senderPhone} type="tel" required />
        <Field name="pickupZone" label={t("zone")} errors={e}>
          <ZoneSelect zones={zones} name="pickupZone" defaultValue={v.pickupZone} placeholder={t("choose")} required />
        </Field>
        <Field name="pickupAddress" label={t("address")} errors={e} defaultValue={v.pickupAddress} required />
        <Field name="shopName" label={t("shopName")} errors={e} defaultValue={v.shopName} />
        <Field name="platform" label={t("platform")} errors={e}>
          <PlatformSelect defaultValue={v.platform} />
        </Field>
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">{t("recipient")}</h2>
        <Field name="recipientName" label={t("recipientName")} errors={e} defaultValue={v.recipientName} required />
        <Field name="recipientPhone" label={t("recipientPhone")} errors={e} defaultValue={v.recipientPhone} type="tel" required />
        <Field name="recipientZone" label={t("zone")} errors={e}>
          <ZoneSelect zones={zones} name="recipientZone" value={zoneId} onChange={(ev) => setZoneId(ev.target.value)} placeholder={t("choose")} required />
        </Field>
        <Field name="recipientAddress" label={t("address")} errors={e} defaultValue={v.recipientAddress} required />
        <div className="sm:col-span-2">
          <Field name="description" label={t("description")} errors={e}>
            <textarea name="description" defaultValue={v.description} rows={2} className="input" maxLength={500} />
          </Field>
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="h2">{t("payment")}</h2>
        <div className="flex flex-wrap gap-4 text-sm">
          {["paid", "cod"].map((k) => (
            <label key={k}>
              <input type="radio" checked={paid === k} onChange={() => setPaid(k)} className="mr-2" />
              {t(k)}
            </label>
          ))}
        </div>
        {paid === "cod" ? (
          <Field name="codAmount" label={t("codAmount")} errors={e} value={cod} onChange={(ev) => setCod(ev.target.value)} inputMode="decimal" placeholder="0.00" required />
        ) : (
          <input type="hidden" name="codAmount" value="0" />
        )}
        <div>
          <span className="label">{t("feePayer")}</span>
          <div className="flex flex-wrap gap-4 text-sm">
            {["sender", "recipient"].map((k) => (
              <label key={k}>
                <input type="radio" name="feePayer" value={k} checked={feePayer === k} onChange={() => setFeePayer(k)} className="mr-2" />
                {t(`payer_${k}`)}
              </label>
            ))}
          </div>
        </div>
        <dl className="num grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-4 text-sm">
          <div>
            <dt className="muted">{t("fee")}</dt>
            <dd className="font-semibold">{fee != null ? gel(fee) : "—"}</dd>
          </div>
          <div>
            <dt className="muted">{t("collect")}</dt>
            <dd className="font-semibold">{preview ? gel(preview.collectAmount) : "—"}</dd>
          </div>
          <div>
            <dt className="muted">{t("payout")}</dt>
            <dd className={`font-semibold ${preview?.payoutAmount < 0 ? "text-red-700" : ""}`}>{preview ? gel(preview.payoutAmount) : "—"}</dd>
          </div>
        </dl>
        <p className="text-sm text-slate-600">
          {!preview && <>{t("feeHint")} </>}
          <a href="/faq" className="link" target="_blank" rel="noreferrer">
            {t("howCounted")}
          </a>
        </p>
      </section>

      <button className="btn w-full" disabled={pending}>
        {t("submit")}
      </button>
    </form>
  );
}

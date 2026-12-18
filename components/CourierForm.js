"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import Field from "@/components/Field";

export default function CourierForm({ action: create, children }) {
  const t = useTranslations("admin");
  const ta = useTranslations("auth");
  const [state, action, pending] = useActionState(create, undefined);
  const e = state?.errors;
  return (
    <form action={action} key={state?.ok ?? "form"} className="card space-y-3">
      <h2 className="h2">{t("newCourier")}</h2>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field name="firstName" label={ta("firstName")} errors={e} required />
        <Field name="lastName" label={ta("lastName")} errors={e} required />
        <Field name="phone" label={ta("phone")} errors={e} type="tel" required />
        <Field name="password" label={ta("password")} errors={e} type="text" minLength={8} autoComplete="off" required />
      </div>
      {children}
      {e?.includes("phoneTaken") && <p className="err">{ta("phoneTaken")}</p>}
      {state?.ok && <p className="text-sm text-emerald-700">{t("courierCreated")}</p>}
      <button className="btn" disabled={pending}>
        {t("create")}
      </button>
    </form>
  );
}

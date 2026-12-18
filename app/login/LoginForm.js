"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { login } from "@/app/actions/auth";

export default function LoginForm({ demo }) {
  const t = useTranslations("auth");
  const td = useTranslations("demo");
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="card mx-auto max-w-sm space-y-4">
      <h1 className="h1">{t("loginTitle")}</h1>
      <label className="block">
        <span className="label">{t("phone")}</span>
        <input name="phone" type="tel" required className="input" placeholder="5XX XXX XXX" autoComplete="tel" />
      </label>
      <label className="block">
        <span className="label">{t("password")}</span>
        <input name="password" type="password" required className="input" autoComplete="current-password" />
      </label>
      {state?.error && <p className="err">{t(state.error)}</p>}
      <button className="btn w-full" disabled={pending}>
        {t("loginButton")}
      </button>
      <p className="muted">
        {t("noAccount")}{" "}
        <Link href="/register" className="link">
          {t("registerLink")}
        </Link>
      </p>
      {demo && (
        <Link href="/demo" className="btn-sm w-full border-dashed py-2">
          {td("link")}
        </Link>
      )}
    </form>
  );
}

"use client";

import { useTranslations } from "next-intl";

export default function Error({ reset }) {
  const t = useTranslations("errorPage");
  return (
    <div role="alert" className="card mx-auto max-w-md space-y-3 text-center">
      <h1 className="h1 mb-0">{t("title")}</h1>
      <p className="muted">{t("text")}</p>
      <button className="btn" onClick={() => reset()}>
        {t("retry")}
      </button>
    </div>
  );
}

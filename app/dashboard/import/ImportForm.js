"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { importParcels } from "@/app/actions/sender";

export default function ImportForm() {
  const t = useTranslations("import");
  const te = useTranslations("errors");
  const [state, action, pending] = useActionState(importParcels, undefined);
  return (
    <form action={action} className="card mx-auto max-w-2xl space-y-4">
      <h1 className="h1">{t("title")}</h1>
      <p className="muted">{t("help")}</p>
      <a href="/import-template.csv" download className="btn-sm">
        {t("template")}
      </a>
      <input type="file" name="file" accept=".csv,.xlsx,.xls" required className="block text-sm" />
      <button className="btn" disabled={pending}>
        {t("upload")}
      </button>
      {state?.error && <p className="err">{t(state.error)}</p>}
      {state?.created != null && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{t("done", { n: state.created })}</p>}
      {state?.rowErrors && (
        <div className="space-y-1">
          <p className="err">{t("rowErrors")}</p>
          <ul className="text-sm">
            {state.rowErrors.slice(0, 50).map((r) => (
              <li key={r.row}>
                {t("row", { n: r.row })}: {r.fields.map((f) => te(f)).join("; ")}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

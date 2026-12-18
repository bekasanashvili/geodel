import SubmitButton from "@/components/SubmitButton";
import { getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Zone } from "@/lib/models";
import { defaultTariff } from "@/lib/data";
import { addZone, setDefaultTariff, toggleZone } from "@/app/actions/admin";
import TariffInputs from "@/components/TariffInputs";

export default async function Settings() {
  const t = await getTranslations("admin");
  await db();
  const [zones, tariff] = await Promise.all([Zone.find().sort({ type: -1, nameKa: 1 }).lean(), defaultTariff()]);
  return (
    <div className="space-y-6">
      <h1 className="h1">{t("settings")}</h1>
      <form action={setDefaultTariff} className="card space-y-2">
        <h2 className="h2">{t("defaultTariff")}</h2>
        <p className="muted">
          {t("tbilisi")} / {t("region")} (₾)
        </p>
        <div className="flex gap-2">
          <TariffInputs tariff={tariff} />
          <SubmitButton className="btn-sm">{t("save")}</SubmitButton>
        </div>
      </form>
      <div className="card space-y-3">
        <h2 className="h2">{t("zones")}</h2>
        <form action={addZone} className="flex flex-wrap gap-2">
          <input name="nameKa" placeholder={t("nameKa")} required className="input-sm" />
          <input name="nameEn" placeholder={t("nameEn")} required className="input-sm" />
          <select name="type" className="input-sm">
            <option value="tbilisi">{t("tbilisi")}</option>
            <option value="region">{t("region")}</option>
          </select>
          <SubmitButton className="btn-sm">{t("add")}</SubmitButton>
        </form>
        <ul className="divide-y divide-slate-100 text-sm">
          {zones.map((z) => (
            <li key={String(z._id)} className={`flex items-center justify-between py-1.5 ${z.active ? "" : "text-slate-400"}`}>
              <span>
                {z.nameKa} / {z.nameEn} <span className="muted">· {t(z.type)}</span>
              </span>
              <form action={toggleZone.bind(null, String(z._id), !z.active)}>
                <SubmitButton className="btn-sm">{z.active ? t("disable") : t("enable")}</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

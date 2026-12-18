import { getTranslations } from "next-intl/server";

// Shown on the read-only JSON demo (DATA_SOURCE=json): nothing typed there is saved.
export default async function DemoBanner() {
  const t = await getTranslations("demo");
  return <div className="bg-gold-500 px-4 py-1.5 text-center text-sm font-semibold text-navy-950">{t("readOnly")}</div>;
}

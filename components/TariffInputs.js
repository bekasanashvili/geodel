import { useTranslations } from "next-intl";
import { gel } from "@/lib/util";

const val = (t) => (t == null ? "" : (t / 100).toFixed(2));

export default function TariffInputs({ tariff, placeholder }) {
  const t = useTranslations("admin");
  return (
    <>
      <input name="tbilisi" defaultValue={val(tariff?.tbilisi)} placeholder={placeholder ? gel(placeholder.tbilisi) : ""} aria-label={t("tbilisi")} className="input-sm w-20" inputMode="decimal" />
      <input name="region" defaultValue={val(tariff?.region)} placeholder={placeholder ? gel(placeholder.region) : ""} aria-label={t("region")} className="input-sm w-20" inputMode="decimal" />
    </>
  );
}

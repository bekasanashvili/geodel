import { useTranslations } from "next-intl";
import { PLATFORMS } from "@/lib/util";

export default function PlatformSelect({ name = "platform", defaultValue, ...props }) {
  const t = useTranslations("platform");
  return (
    <select name={name} defaultValue={defaultValue ?? ""} className="input" {...props}>
      <option value="">—</option>
      {PLATFORMS.map((p) => (
        <option key={p} value={p}>
          {t(p)}
        </option>
      ))}
    </select>
  );
}

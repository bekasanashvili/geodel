import { useTranslations } from "next-intl";
import StatusIcon, { STATUS_TONE } from "./StatusIcon";

export default function StatusBadge({ status }) {
  const t = useTranslations("status");
  return (
    <span className={`inline-flex items-center gap-1 rounded-full py-0.5 pr-2 pl-1.5 text-xs font-medium whitespace-nowrap ${STATUS_TONE[status]}`}>
      <StatusIcon status={status} className="h-3.5 w-3.5" />
      {t(status)}
    </span>
  );
}

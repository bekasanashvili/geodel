import { useTranslations } from "next-intl";

export default function TrackForm({ defaultValue, dark }) {
  const t = useTranslations("track");
  return (
    <form action="/track" className="flex gap-2">
      <input
        name="code"
        defaultValue={defaultValue}
        required
        aria-label={t("code")}
        placeholder={t("code")}
        inputMode="numeric"
        autoComplete="off"
        className={
          dark
            ? "input py-2.5 font-medium uppercase placeholder:normal-case dark:border-navy-700 dark:bg-navy-900 dark:text-white dark:placeholder:text-navy-300 dark:focus:border-gold-400"
            : "input uppercase placeholder:normal-case"
        }
      />
      <button className="btn">{t("button")}</button>
    </form>
  );
}

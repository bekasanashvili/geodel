"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

export default function TrackForm({ defaultValue, dark }) {
  const t = useTranslations("track");
  const ref = useRef(null);
  // iOS Safari can restore focus to this field on load, which opens the keyboard unasked.
  useEffect(() => {
    if (document.activeElement === ref.current) ref.current.blur();
  }, []);
  return (
    <form action="/track" className="flex gap-2">
      <input
        ref={ref}
        name="code"
        defaultValue={defaultValue}
        required
        aria-label={t("code")}
        placeholder={t("code")}
        inputMode="numeric"
        autoComplete="off"
        // text-base on phones: iOS zooms the page into any input under 16px.
        className={`min-w-0 flex-1 text-base sm:text-sm ${
          dark
            ? "input py-2.5 font-medium uppercase placeholder:normal-case dark:border-navy-700 dark:bg-navy-900 dark:text-white dark:placeholder:text-navy-300 dark:focus:border-gold-400"
            : "input uppercase placeholder:normal-case"
        }`}
      />
      <button className="btn shrink-0">{t("button")}</button>
    </form>
  );
}

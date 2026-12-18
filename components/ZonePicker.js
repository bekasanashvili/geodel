"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

// Zones as toggle chips in two groups, each with a select-all button. Submits as name="zones".
export default function ZonePicker({ zones, selected }) {
  const t = useTranslations("admin");
  const [sel, setSel] = useState(() => new Set(selected));
  const groups = [
    ["tbilisi", t("zonesTbilisi"), zones.filter((z) => z.type === "tbilisi")],
    ["region", t("zonesRegions"), zones.filter((z) => z.type !== "tbilisi")],
  ];
  const toggle = (ids, on) =>
    setSel((s) => {
      const n = new Set(s);
      ids.forEach((id) => (on ? n.add(id) : n.delete(id)));
      return n;
    });

  return (
    <div className="space-y-3">
      {groups.map(([key, title, list]) => {
        if (!list.length) return null;
        const ids = list.map((z) => z.id);
        const picked = ids.filter((id) => sel.has(id)).length;
        const all = picked === ids.length;
        return (
          <fieldset key={key} className="space-y-2">
            <legend className="flex w-full items-center gap-3 text-sm font-semibold text-ink">
              {title} <span className="num text-xs font-normal text-slate-500">{picked}/{ids.length}</span>
              <button type="button" onClick={() => toggle(ids, !all)} className="link text-xs font-semibold">
                {all ? t("clearAll") : t("selectAll")}
              </button>
            </legend>
            <div className="flex flex-wrap gap-2">
              {list.map((z) => {
                const on = sel.has(z.id);
                return (
                  <label
                    key={z.id}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm select-none transition-colors ${
                      on ? "border-navy-900 bg-navy-900 text-white dark:border-gold-500 dark:bg-gold-500 dark:text-navy-950" : "border-slate-300 hover:border-slate-500"
                    }`}
                  >
                    <input type="checkbox" name="zones" value={z.id} checked={on} onChange={(e) => toggle([z.id], e.target.checked)} className="sr-only" />
                    {on && "✓ "}
                    {key === "tbilisi" ? z.name.replace(/^(თბილისი|Tbilisi),\s*/, "") : z.name}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("faq");
  return { title: `${t("title")} · Geodel` };
}

export default async function FaqPage() {
  const t = await getTranslations("faq");
  const items = t.raw("items");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="h1 mb-1">{t("title")}</h1>
        <p className="muted">{t("intro")}</p>
      </div>
      <div className="space-y-3">
        {items.map((it, i) => (
          <details key={i} className="card group p-0" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-ink">
              {it.q}
              <span className="shrink-0 text-gold-500 transition-transform group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="border-t border-slate-200 px-5 py-4 text-slate-700 dark:text-navy-100">{it.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

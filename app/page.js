import Link from "next/link";
import CourierScene from "@/components/CourierScene";
import { getTranslations } from "next-intl/server";
import TrackForm from "@/components/TrackForm";

export default async function Home() {
  const t = await getTranslations("home");
  const steps = ["create", "pickup", "deliver", "payout"];
  const facts = ["factPickup", "factCoverage", "factBalance"];

  return (
    <div className="-mt-6">
      <section className="bleed border-b border-slate-200 bg-surface text-ink dark:border-transparent dark:bg-navy-950 dark:text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-16 md:grid-cols-[1.1fr_1fr] md:items-center md:pt-14 md:pb-14">
          <div className="space-y-6">
            <h1 className="caps text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-slate-700 dark:text-navy-100">
              {facts.map((f) => (
                <li key={f} className="flex items-center gap-1.5">
                  <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-gold-300" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m4.5 10.5 3.5 3.5 7.5-8" />
                  </svg>
                  {t(f)}
                </li>
              ))}
            </ul>
            <div className="max-w-md space-y-2">
              <TrackForm dark />
              <p className="text-sm text-slate-600 dark:text-navy-100">
                {t("trackHint")}
              </p>
            </div>
            <div className="flex max-w-md flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 dark:border-navy-700">
              <h2 className="caps text-xl font-extrabold">{t("ctaTitle")}</h2>
              <Link href="/register" className="btn-gold">
                {t("cta")}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-navy-50 p-6 dark:border-navy-700 dark:bg-navy-900 dark:shadow-2xl dark:shadow-black/30">
            <h2 className="caps mb-4 text-sm font-semibold text-accent dark:text-gold-300">{t("howTitle")}</h2>
            <CourierScene steps={steps.map((s) => ({ title: t(`step_${s}`) }))} />
          </div>
        </div>
      </section>
    </div>
  );
}

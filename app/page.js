import Link from "next/link";
import { getTranslations } from "next-intl/server";
import TrackForm from "@/components/TrackForm";
import { demoEnabled } from "@/lib/demo";

export default async function Home() {
  const [t, td] = await Promise.all([getTranslations("home"), getTranslations("demo")]);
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
                {demoEnabled() && (
                  <>
                    {" "}
                    <Link href="/demo/tracking" className="font-medium text-accent underline underline-offset-4 dark:text-gold-300">
                      {td("trackingLink")}
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-navy-50 p-6 dark:border-navy-700 dark:bg-navy-900 dark:shadow-2xl dark:shadow-black/30">
            <h2 className="caps mb-5 text-sm font-semibold text-accent dark:text-gold-300">{t("howTitle")}</h2>
            <ol className="space-y-5">
              {steps.map((s, i) => (
                <li key={s} className="grid grid-cols-[2.5rem_1fr] gap-3">
                  <span className="num flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-sm font-bold text-navy-950">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold text-ink dark:text-white">{t(`step_${s}`)}</h3>
                    <p className="text-sm text-slate-600 dark:text-navy-100">{t(`step_${s}_text`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mt-8 flex flex-wrap items-center gap-x-24 gap-y-4 rounded-2xl border border-slate-200 bg-surface p-8 text-ink dark:border-transparent dark:bg-navy-900 dark:text-white">
        <div>
          <h2 className="caps text-xl font-extrabold">{t("ctaTitle")}</h2>
        </div>
        <Link href="/register" className="btn-gold">
          {t("cta")}
        </Link>
      </section>
    </div>
  );
}

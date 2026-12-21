import Link from "next/link";
import CourierScene from "@/components/CourierScene";
import { getTranslations } from "next-intl/server";
import TrackForm from "@/components/TrackForm";

export default async function Home() {
  const t = await getTranslations("home");
  const steps = ["create", "pickup", "deliver", "payout"];

  return (
    <div className="-mt-6">
      <section className="bleed border-b border-slate-200 bg-surface text-ink dark:border-transparent dark:bg-navy-950 dark:text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-16 md:grid-cols-[1.1fr_1fr] md:items-center md:pt-14 md:pb-14">
          <div className="space-y-6">
            <h1 className="caps text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
            <div className="max-w-md space-y-2">
              <TrackForm dark />
              <p className="text-sm text-slate-600 dark:text-navy-100">
                {t("trackHint")}
              </p>
            </div>
            <div className="max-w-md border-t border-slate-200 pt-6 dark:border-navy-700">
              <Link href="/register" className="btn-gold caps w-full py-3 text-lg font-extrabold">
                {t("ctaTitle")}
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

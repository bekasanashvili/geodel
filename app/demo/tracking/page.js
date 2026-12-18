import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel } from "@/lib/models";
import { demoEnabled } from "@/lib/demo";
import { STATUSES, fmtDate } from "@/lib/util";
import StatusBadge from "@/components/StatusBadge";

// Dev-only: listing every tracking code would let anyone look up any parcel.
export default async function DemoTracking() {
  if (!demoEnabled()) notFound();
  const [t, locale] = await Promise.all([getTranslations("demo"), getLocale()]);
  await db();
  const parcels = await Parcel.find({}, { trackingCode: 1, status: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).lean();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1 mb-1">{t("trackingTitle")}</h1>
          <p className="muted">{t("trackingIntro")}</p>
        </div>
        <Link href="/demo" className="btn-sm">
          {t("title")}
        </Link>
      </div>
      {parcels.length === 0 && <p className="card border-amber-300 bg-amber-50">{t("noMock")}</p>}
      {STATUSES.map((status) => {
        const list = parcels.filter((p) => p.status === status);
        if (!list.length) return null;
        return (
          <section key={status} className="space-y-2">
            <h2 className="mb-0 flex items-center gap-2">
              <StatusBadge status={status} /> <span className="num text-sm text-slate-600">{list.length}</span>
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {list.map((p) => (
                <li key={String(p._id)}>
                  <Link
                    href={`/track/${p.trackingCode}`}
                    className="card flex items-center justify-between gap-3 px-4 py-3 hover:border-accent"
                  >
                    <span className="font-mono font-semibold text-ink">{p.trackingCode}</span>
                    <span className="num text-xs text-slate-600">{fmtDate(p.updatedAt, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

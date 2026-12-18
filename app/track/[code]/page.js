import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel } from "@/lib/models";
import { cleanCode, fmtDate, gel, zoneName } from "@/lib/util";
import StatusBadge from "@/components/StatusBadge";
import TrackForm from "@/components/TrackForm";
import StatusIcon, { STATUS_HEX } from "@/components/StatusIcon";

// Public steps; internal statuses fold into the step a recipient cares about.
const STEPS = ["created", "picked_up", "at_hub", "out_for_delivery", "delivered"];
const STEP_OF = { created: 0, assigned_pickup: 0, picked_up: 1, at_hub: 2, out_for_delivery: 3, failed: 3, delivered: 4 };
const OFF_TRACK = ["failed", "returning", "returned", "cancelled"];
// Step label uses the themed text tone matching its STATUS_HEX circle.
const STEP_TEXT = {
  created: "text-blue-700",
  picked_up: "text-sky-800",
  at_hub: "text-violet-800",
  out_for_delivery: "text-amber-800",
  delivered: "text-emerald-800",
};

// Public page: statuses, times, city/district and the amount to pay. Never names, phones or street addresses.
export default async function TrackPage({ params }) {
  const code = cleanCode(decodeURIComponent((await params).code));
  const [t, ts, locale] = await Promise.all([getTranslations("track"), getTranslations("status"), getLocale()]);
  await db();
  const parcel = await Parcel.findOne(
    { trackingCode: code },
    { status: 1, history: 1, pickupZone: 1, recipientZone: 1, collectAmount: 1 }
  )
    .populate(["pickupZone", "recipientZone"])
    .lean();

  if (!parcel)
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <TrackForm defaultValue={code} />
        <div className="card text-center">
          <p className="font-semibold">{t("notFound")}</p>
          <p className="muted mt-1">{t("notFoundHint")}</p>
        </div>
      </div>
    );

  const reachedAt = {};
  for (const h of parcel.history) {
    const step = STEP_OF[h.status];
    if (step != null && h.status !== "failed") reachedAt[step] = h.at;
  }
  const current = STEP_OF[parcel.status] ?? -1;
  const last = parcel.history.at(-1);
  // Latest failed attempt, shown under the delivery step until it is delivered.
  const failedAt = parcel.status === "delivered" ? null : parcel.history.findLast((h) => h.status === "failed")?.at;
  const onTrack = !["returning", "returned", "cancelled"].includes(parcel.status);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <TrackForm defaultValue={code} />
      <div className="card space-y-7 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm text-slate-600">{t("code")}</div>
            <div className="font-mono text-2xl font-bold text-ink">{code}</div>
          </div>
          <StatusBadge status={parcel.status} />
        </div>

        {OFF_TRACK.includes(parcel.status) && (
          <p role="status" className="flex items-start gap-2 text-sm text-amber-950 dark:text-amber-800">
            <StatusIcon status={parcel.status} className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {t(`note_${parcel.status}`)} <span className="num text-amber-900 dark:text-amber-800">· {fmtDate(last.at, locale)}</span>
            </span>
          </p>
        )}

        {onTrack && (
          <ol className="grid grid-cols-5">
            {STEPS.map((s, i) => {
              const reached = i <= current;
              const active = i === current && parcel.status !== "delivered";
              const hex = STATUS_HEX[s];
              const tone = STEP_TEXT[s];
              return (
                <li key={s} className="relative flex flex-col items-center text-center">
                  {i < STEPS.length - 1 && (
                    <span
                      aria-hidden
                      className="absolute top-6 left-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-slate-200"
                      style={i < current ? { background: hex } : undefined}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full ${reached || (s === "delivered" && failedAt) ? "text-white" : "bg-slate-100 text-slate-500"}`}
                    style={
                      reached
                        ? { background: hex, boxShadow: active ? `0 0 0 6px ${hex}40` : undefined }
                        : s === "delivered" && failedAt
                          ? { background: STATUS_HEX.failed, boxShadow: `0 0 0 6px ${STATUS_HEX.failed}40` }
                          : undefined
                    }
                  >
                    <StatusIcon status={s === "delivered" && !reached && failedAt ? "not_delivered" : s} className="h-6 w-6" />
                  </span>
                  <span className={`mt-3 px-1 text-xs leading-tight font-semibold sm:text-sm ${reached ? tone : s === "delivered" && failedAt ? "text-orange-800" : "text-slate-500"}`}>
                    {t(`short_${s}`)}
                    {active && <span className="sr-only"> ({t("current")})</span>}
                  </span>
                  {reachedAt[i] && <span className="num mt-1 hidden text-xs text-slate-600 sm:block">{fmtDate(reachedAt[i], locale)}</span>}
                  {s === "delivered" && failedAt && (
                    <span className="num mt-1 text-xs font-medium text-orange-800">
                      {ts("failed")}
                      <br />
                      {fmtDate(failedAt, locale)}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        <dl className="grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-600">{t("from")}</dt>
            <dd className="font-medium text-ink">{zoneName(parcel.pickupZone, locale) || "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">{t("to")}</dt>
            <dd className="font-medium text-ink">{zoneName(parcel.recipientZone, locale) || "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-600">{t("toPay")}</dt>
            <dd className="num text-lg font-bold text-ink">{parcel.collectAmount > 0 ? gel(parcel.collectAmount) : t("nothingToPay")}</dd>
          </div>
        </dl>

        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-accent">{t("fullHistory")}</summary>
          <ul className="num mt-3 space-y-1.5">
            {[...parcel.history].reverse().map((h, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span>{ts(h.status)}</span>
                <span className="text-slate-600">{fmtDate(h.at, locale)}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

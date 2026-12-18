import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel, User } from "@/lib/models";
import StatusIcon, { STATUS_HEX } from "@/components/StatusIcon";

// Same order the parcel moves in; outcomes separate so "what needs attention" reads at a glance.
const PIPELINE = ["created", "assigned_pickup", "picked_up", "at_hub", "out_for_delivery"];
const OUTCOMES = ["delivered", "failed", "returning", "returned", "cancelled"];

function StatusCard({ status, n, label }) {
  return (
    <Link
      href={`/admin/parcels?status=${status}`}
      className={`card group flex flex-col gap-3 p-4 transition-colors hover:border-accent ${n ? "" : "opacity-60"}`}
    >
      <span
        className="flex h-11 w-11 items-center justify-center rounded-full text-white"
        style={{ background: STATUS_HEX[status], boxShadow: n ? `0 0 0 5px ${STATUS_HEX[status]}33` : undefined }}
      >
        <StatusIcon status={status} />
      </span>
      <span className="text-sm text-slate-600">{label}</span>
      <span className="num -mt-2 text-3xl font-extrabold text-ink">{n}</span>
    </Link>
  );
}

export default async function AdminHome() {
  const [t, ts] = await Promise.all([getTranslations("admin"), getTranslations("status")]);
  await db();
  const [counts, pending] = await Promise.all([
    Parcel.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    User.countDocuments({ role: "partner", status: "pending" }),
  ]);
  const count = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  const row = (list) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {list.map((s) => (
        <StatusCard key={s} status={s} n={count[s] ?? 0} label={ts(s)} />
      ))}
    </div>
  );

  return (
    <div className="space-y-8">
      <h1 className="h1">{t("overview")}</h1>
      {pending > 0 && (
        <Link
          href="/admin/partners"
          className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-900 hover:border-amber-800"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d97706] text-white">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 17V6l5-2.5V17M8 17V8l6-2.5V17M2 17h16M11 10h1M11 13h1M5 9h1M5 12h1" />
            </svg>
          </span>
          <span className="flex-1">{t("pendingPartners", { n: pending })}</span>
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="m7.5 5 5 5-5 5" />
          </svg>
        </Link>
      )}
      <section className="space-y-3">
        <h2 className="h2 mb-0">{t("pipeline")}</h2>
        {row(PIPELINE)}
      </section>
      <section className="space-y-3">
        <h2 className="h2 mb-0">{t("outcomes")}</h2>
        {row(OUTCOMES)}
      </section>
    </div>
  );
}

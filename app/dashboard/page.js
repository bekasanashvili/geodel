import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel, Transaction } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { senderLedger } from "@/lib/data";
import { STATUSES, fmtDate, gel, zoneName } from "@/lib/util";
import { cancelParcel } from "@/app/actions/sender";
import StatusBadge from "@/components/StatusBadge";
import CompanyTag from "@/components/CompanyTag";
import StatusIcon, { STATUS_HEX, STATUS_TONE } from "@/components/StatusIcon";
import SubmitButton from "@/components/SubmitButton";

const CANCELLABLE = ["created", "assigned_pickup"];

const LEDGER_ICONS = {
  wallet: <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h10A1.5 1.5 0 0 1 16 6.5V8h1v5h-1v1.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 3 14.5zM12.5 10.5h.1" />,
  collected: <path d="M3 6h14v8H3zM10 8.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6M5.5 10h.1M14.4 10h.1" />,
  fees: (
    <>
      <path d="M2 5h10v8.5H2zM12 8h3.3l2.7 2.8v2.7h-6" />
      <circle cx="5.5" cy="15" r="1.6" />
      <circle cx="14.5" cy="15" r="1.6" />
    </>
  ),
  paidOut: <path d="M10 15V5M6 9l4-4 4 4M4 17h12" />,
  inTransit: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6v4l2.5 2" />
    </>
  ),
};

function LedgerIcon({ name, hex, size = "h-9 w-9" }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full text-white`} style={{ background: hex }}>
      <svg viewBox="0 0 20 20" className="h-[55%] w-[55%]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {LEDGER_ICONS[name]}
      </svg>
    </span>
  );
}

function Ledger({ ledger, t }) {
  const item = (name, label, value, hex, cls) => (
    <div className="flex min-w-0 items-center gap-3">
      <LedgerIcon name={name} hex={hex} />
      <div className="min-w-0">
        <dt className="text-xs text-slate-600">{label}</dt>
        <dd className={`num text-lg font-bold whitespace-nowrap ${cls}`}>{value}</dd>
      </div>
    </div>
  );
  const negative = ledger.owed < 0;
  return (
    <section className="card space-y-4" aria-labelledby="ledger-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <LedgerIcon name="wallet" hex={negative ? "#dc2626" : "#d4a017"} size="h-14 w-14" />
          <div>
            <h2 id="ledger-title" className="h2 mb-1">
              {t("balance")}
            </h2>
            <p className={`num text-3xl font-extrabold ${negative ? "text-red-700" : "text-ink"}`}>{gel(ledger.owed)}</p>
          </div>
        </div>
        <div className="max-w-sm space-y-1 text-right">
          {negative && <p className="muted">{t("owedNegative")}</p>}
          <Link href="/faq" className="link text-sm">
            {t("howCounted")}
          </Link>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {item("collected", t("collected"), gel(ledger.collected), "#059669", "text-emerald-800")}
        {item("fees", t("fees"), `− ${gel(ledger.fees)}`, "#ea580c", "text-orange-800")}
        {item("paidOut", t("paidOut"), `− ${gel(ledger.paidOut)}`, "#2563eb", "text-blue-700")}
        {item("inTransit", t("inTransit"), gel(ledger.inTransit), "#9333ea", "text-purple-800")}
      </dl>
    </section>
  );
}

export default async function Dashboard({ searchParams }) {
  const user = await requireUser(["individual"]);
  const { status, created } = await searchParams;
  const [t, ts, locale] = await Promise.all([getTranslations("sender"), getTranslations("status"), getLocale()]);
  await db();
  const filter = { sender: user._id, ...(STATUSES.includes(status) && { status }) };
  const [parcels, counts, ledger, payouts] = await Promise.all([
    Parcel.find(filter).sort({ createdAt: -1 }).limit(200).populate(["recipientZone", { path: "partner", select: "companyName" }]).lean(),
    Parcel.aggregate([{ $match: { sender: user._id } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    senderLedger(user._id),
    Transaction.find({ type: "payout", user: user._id }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  const count = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  const cancel = (p) =>
    CANCELLABLE.includes(p.status) && (
      <form action={cancelParcel.bind(null, String(p._id))}>
        <SubmitButton className="btn-danger" confirm={t("cancelConfirm", { code: p.trackingCode })}>
          {t("cancel")}
        </SubmitButton>
      </form>
    );

  // Four busiest statuses (plus the selected one) as chips; the rest fold under "More".
  const present = STATUSES.filter((s) => count[s]).sort((a, b) => count[b] - count[a]);
  const main = present.filter((s, i) => i < 4 || s === status);
  const more = present.filter((s) => !main.includes(s));
  const chip = (s) => (
    <Link
      key={s}
      href={`/dashboard?status=${s}`}
      className={`chip border-transparent ${status === s ? "text-white" : STATUS_TONE[s]}`}
      style={status === s ? { background: STATUS_HEX[s], borderColor: STATUS_HEX[s] } : undefined}
      aria-current={status === s ? "true" : undefined}
    >
      <StatusIcon status={s} className="h-3.5 w-3.5" />
      {ts(s)} <span className="num font-bold">{count[s]}</span>
    </Link>
  );

  return (
    <div className="space-y-6">
      {created && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {t("created")} <b className="font-mono">{created}</b>
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1 mb-0">{t("title")}</h1>
        <Link href="/dashboard/new" className="btn">
          {t("newParcel")}
        </Link>
      </div>

      <Ledger ledger={ledger} t={t} />

      <nav className="flex flex-wrap gap-2" aria-label={t("filter")}>
        <Link href="/dashboard" className="chip" aria-current={!status ? "true" : undefined}>
          {t("all")} <span className="num">{counts.reduce((a, c) => a + c.n, 0)}</span>
        </Link>
        {main.map(chip)}
        {more.length > 0 && (
          <details className="relative">
            <summary className="chip cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              {t("moreStatuses")} <span className="num">{more.length}</span>
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="m5 8 5 5 5-5" />
              </svg>
            </summary>
            <div className="absolute left-0 z-10 mt-2 flex w-64 flex-col items-start gap-2 rounded-xl border border-slate-200 bg-surface p-3 shadow-lg">{more.map(chip)}</div>
          </details>
        )}
      </nav>

      {parcels.length === 0 ? (
        <div className="card text-center">
          <p className="muted mb-3">{status ? t("emptyFiltered") : t("empty")}</p>
          {!status && (
            <Link href="/dashboard/new" className="btn">
              {t("createFirst")}
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Phone: one card per parcel so amounts and status stay visible. */}
          <ul className="space-y-3 md:hidden">
            {parcels.map((p) => (
              <li key={String(p._id)} className="card space-y-2 p-4 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/track/${p.trackingCode}`} className="link font-mono whitespace-nowrap">
                    {p.trackingCode}
                  </Link>
                  <div className="text-right">
                    <StatusBadge status={p.status} />
                    <CompanyTag partner={p.partner} />
                  </div>
                </div>
                <div>
                  <div className="font-medium">
                    {p.recipientName} · {p.recipientPhone}
                  </div>
                  <div className="muted">
                    {zoneName(p.recipientZone, locale)}, {p.recipientAddress}
                  </div>
                </div>
                <dl className="num flex gap-6">
                  <div>
                    <dt className="text-xs text-slate-600">{t("collect")}</dt>
                    <dd className="font-semibold">{gel(p.collectAmount)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-600">{t("payout")}</dt>
                    <dd className={`font-semibold ${p.payoutAmount < 0 ? "text-red-700" : ""}`}>{gel(p.payoutAmount)}</dd>
                  </div>
                </dl>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">{fmtDate(p.createdAt, locale)}</span>
                  {cancel(p)}
                </div>
              </li>
            ))}
          </ul>

          <div className="card hidden overflow-x-auto p-0 md:block">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t("code")}</th>
                  <th>{t("recipient")}</th>
                  <th>{t("status")}</th>
                  <th className="text-right">{t("collect")}</th>
                  <th className="text-right">{t("payout")}</th>
                  <th>{t("date")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {parcels.map((p) => (
                  <tr key={String(p._id)}>
                    <td>
                      <Link href={`/track/${p.trackingCode}`} className="link font-mono whitespace-nowrap">
                        {p.trackingCode}
                      </Link>
                    </td>
                    <td>
                      {p.recipientName} · {p.recipientPhone}
                      <div className="muted">
                        {zoneName(p.recipientZone, locale)}, {p.recipientAddress}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                      <CompanyTag partner={p.partner} />
                    </td>
                    <td className="text-right whitespace-nowrap">{gel(p.collectAmount)}</td>
                    <td className={`text-right whitespace-nowrap ${p.payoutAmount < 0 ? "text-red-700" : ""}`}>{gel(p.payoutAmount)}</td>
                    <td className="whitespace-nowrap">{fmtDate(p.createdAt, locale)}</td>
                    <td>{cancel(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {payouts.length > 0 && (
        <section className="card">
          <h2 className="h2">{t("payouts")}</h2>
          <ul className="num space-y-1 text-sm">
            {payouts.map((p) => (
              <li key={String(p._id)}>
                {fmtDate(p.createdAt, locale)} — <b>{gel(p.amount)}</b> {p.note && <span className="muted">({p.note})</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

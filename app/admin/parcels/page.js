import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel, User } from "@/lib/models";
import { STATUSES, fmtDate, gel, normalizePhone, zoneName, cleanCode } from "@/lib/util";
import { adminMove, reassign } from "@/app/actions/admin";
import StatusBadge from "@/components/StatusBadge";
import CompanyTag from "@/components/CompanyTag";

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function AdminParcels({ searchParams }) {
  const { status, q } = await searchParams;
  const [t, ts, tf, locale] = await Promise.all([getTranslations("admin"), getTranslations("status"), getTranslations("fail"), getLocale()]);
  await db();
  const filter = {};
  if (STATUSES.includes(status)) filter.status = status;
  const query = String(q ?? "").trim();
  if (query) {
    const phone = normalizePhone(query);
    filter.$or = [
      { trackingCode: cleanCode(query) },
      ...(phone ? [{ recipientPhone: phone }, { senderPhone: phone }] : []),
      { recipientName: { $regex: escape(query), $options: "i" } },
      { shopName: { $regex: escape(query), $options: "i" } },
    ];
  }
  const [parcels, couriers] = await Promise.all([
    Parcel.find(filter).sort({ updatedAt: -1 }).limit(200).populate(["pickupZone", "recipientZone", "courier", { path: "partner", select: "companyName" }]).lean(),
    User.find({ role: "courier", status: "active" }).sort({ firstName: 1 }).lean(),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="h1">{t("parcels")}</h1>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={query} placeholder={t("search")} className="input max-w-xs" />
        <select name="status" defaultValue={status ?? ""} className="input w-auto">
          <option value="">{t("allStatuses")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {ts(s)}
            </option>
          ))}
        </select>
        <SubmitButton className="btn">{t("filter")}</SubmitButton>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="tbl">
          <thead>
            <tr>
              <th>{t("code")}</th>
              <th>{t("from")}</th>
              <th>{t("to")}</th>
              <th>{t("money")}</th>
              <th>{t("statusCol")}</th>
              <th>{t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            {parcels.map((p) => {
              const id = String(p._id);
              const move = (m, cls = "btn-sm") => (
                <form action={adminMove.bind(null, id, m)}>
                  <SubmitButton className={cls} confirm={["return", "cancel"].includes(m) ? t("confirmMove", { code: p.trackingCode }) : undefined}>
                    {t(`move_${m}`)}
                  </SubmitButton>
                </form>
              );
              return (
                <tr key={id}>
                  <td>
                    <Link href={`/track/${p.trackingCode}`} className="link font-mono whitespace-nowrap">
                      {p.trackingCode}
                    </Link>
                    <div className="muted">{fmtDate(p.updatedAt, locale)}</div>
                  </td>
                  <td>
                    {p.shopName || p.senderName} · {p.senderPhone}
                    <div className="muted">
                      {zoneName(p.pickupZone, locale)}, {p.pickupAddress}
                    </div>
                  </td>
                  <td>
                    {p.recipientName} · {p.recipientPhone}
                    <div className="muted">
                      {zoneName(p.recipientZone, locale)}, {p.recipientAddress}
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    {t("collectShort")} {gel(p.collectAmount)}
                    <div className="muted">
                      {t("feeShort")} {gel(p.fee)} · {t("payoutShort")} {gel(p.payoutAmount)}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                    <CompanyTag partner={p.partner} />
                    {p.courier && <div className="muted">{p.courier.firstName} {p.courier.lastName}</div>}
                    {p.status === "failed" && p.failReason && <div className="text-xs text-red-700">{tf(p.failReason)}</div>}
                    {p.attempts > 1 && <div className="muted">{t("attempts", { n: p.attempts })}</div>}
                  </td>
                  <td className="space-y-1">
                    {["assigned_pickup", "picked_up", "out_for_delivery"].includes(p.status) && (
                      <form action={reassign.bind(null, id)} className="flex gap-1">
                        <select name="courier" defaultValue={String(p.courier?._id ?? "")} className="input-sm">
                          <option value="">{t("unassign")}</option>
                          {couriers.map((c) => (
                            <option key={String(c._id)} value={String(c._id)}>
                              {c.firstName} {c.lastName}
                            </option>
                          ))}
                        </select>
                        <SubmitButton className="btn-sm">{t("assign")}</SubmitButton>
                      </form>
                    )}
                    {p.status === "failed" && (
                      <div className="flex gap-1">
                        {move("retry")}
                        {move("return", "btn-danger")}
                      </div>
                    )}
                    {p.status === "returning" && move("returned")}
                    {["created", "assigned_pickup"].includes(p.status) && move("cancel", "btn-danger")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

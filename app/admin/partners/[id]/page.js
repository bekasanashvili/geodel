import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel, User } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { balances } from "@/lib/data";
import { fmtDate, gel, STATUSES, zoneName } from "@/lib/util";
import StatusBadge from "@/components/StatusBadge";
import StatCard from "@/components/StatCard";
import StatusIcon, { STATUS_HEX } from "@/components/StatusIcon";

const ACTIVE = ["assigned_pickup", "picked_up", "out_for_delivery"];

export default async function AdminPartnerPage({ params, searchParams }) {
  await requireUser(["admin"]);
  const { id } = await params;
  const { status } = await searchParams;
  if (!isValidObjectId(id)) notFound();
  await db();
  const partner = await User.findOne({ _id: id, role: "partner" }).lean();
  if (!partner) notFound();
  const [t, ta, ts, tp, locale] = await Promise.all([
    getTranslations("partner"),
    getTranslations("admin"),
    getTranslations("status"),
    getTranslations("position"),
    getLocale(),
  ]);

  const couriers = await User.find({ role: "courier", partner: partner._id }).sort({ firstName: 1 }).populate("zones").lean();
  const ids = couriers.map((c) => c._id);
  // A company's parcels: chosen by the sender, or handled by one of its couriers.
  const mine = { $or: [{ partner: partner._id }, { courier: { $in: ids } }, { deliveredBy: { $in: ids } }] };
  const filter = STATUSES.includes(status) ? { ...mine, status } : mine;
  const [cash, byStatus, perCourier, parcels] = await Promise.all([
    balances("courier"),
    Parcel.aggregate([{ $match: mine }, { $group: { _id: "$status", n: { $sum: 1 }, collect: { $sum: "$collectAmount" } } }]),
    Parcel.aggregate([
      { $match: { $or: [{ courier: { $in: ids } }, { deliveredBy: { $in: ids } }] } },
      {
        $group: {
          _id: { $ifNull: ["$deliveredBy", "$courier"] },
          inHand: { $sum: { $cond: [{ $in: ["$status", ACTIVE] }, 1, 0] } },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
        },
      },
    ]),
    Parcel.find(filter).sort({ updatedAt: -1 }).limit(100).populate(["recipientZone", "courier", "deliveredBy"]).lean(),
  ]);
  const count = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
  const total = byStatus.reduce((a, s) => a + s.n, 0);
  const collected = byStatus.find((s) => s._id === "delivered")?.collect ?? 0;
  const stats = Object.fromEntries(perCourier.map((c) => [String(c._id), c]));
  const name = (u) => (u ? `${u.firstName} ${u.lastName}` : "—");

  const cards = [
    [t("couriersCount"), couriers.filter((c) => c.status === "active").length, "assigned_pickup", "#0891b2"],
    [ta("partnerParcels"), total, "created", "#2563eb"],
    [ts("delivered"), count.delivered ?? 0, "delivered", "#059669"],
    [t("inHand"), ACTIVE.reduce((a, s) => a + (count[s] ?? 0), 0), "out_for_delivery", "#d97706"],
    [ta("partnerCollected"), gel(collected), "cash", "#16a34a"],
    [t("cash"), gel(ids.reduce((a, i) => a + (cash.get(String(i)) ?? 0), 0)), "wallet", "#9333ea"],
  ];

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/partners" className="link text-sm">
          ← {ta("partners")}
        </Link>
        <h1 className="h1 mb-1 mt-2">{partner.companyName}</h1>
        <p className="muted">
          {t("idCode")}: <span className="num">{partner.idCode}</span> · {name(partner)}
          {partner.position && ` (${partner.position === "other" && partner.positionOther ? partner.positionOther : tp(partner.position)})`} ·{" "}
          <span className="num">{partner.phone}</span> · {ta(`st_${partner.status}`)}
        </p>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value, icon, hex]) => (
          <StatCard key={label} label={label} value={value} icon={icon} hex={hex} />
        ))}
      </dl>

      <section className="space-y-3">
        <h2 className="h2 mb-0">
          {t("couriers")} <span className="num text-sm font-semibold text-slate-500">{couriers.length}</span>
        </h2>
        {couriers.length === 0 ? (
          <p className="muted">{ta("partnerNoCouriers")}</p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{ta("name")}</th>
                  <th>{ta("phone")}</th>
                  <th>{ta("zones")}</th>
                  <th>{t("inHand")}</th>
                  <th>{ts("delivered")}</th>
                  <th>{t("cash")}</th>
                  <th>{ta("statusCol")}</th>
                </tr>
              </thead>
              <tbody>
                {couriers.map((c) => {
                  const s = stats[String(c._id)];
                  return (
                    <tr key={String(c._id)}>
                      <td>
                        <b>{name(c)}</b>
                      </td>
                      <td className="num">{c.phone}</td>
                      <td className="max-w-xs text-sm" title={c.zones.map((z) => zoneName(z, locale)).join(", ")}>
                        {c.zones.slice(0, 3).map((z) => zoneName(z, locale)).join(", ") || "—"}
                        {c.zones.length > 3 && <span className="muted"> +{c.zones.length - 3}</span>}
                      </td>
                      <td className="num">{s?.inHand ?? 0}</td>
                      <td className="num">{s?.delivered ?? 0}</td>
                      <td className="num whitespace-nowrap">{gel(cash.get(String(c._id)) ?? 0)}</td>
                      <td className={c.status === "blocked" ? "text-red-700" : ""}>{ta(`st_${c.status}`)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="h2 mb-0">
          {ta("parcels")} <span className="num text-sm font-semibold text-slate-500">{total}</span>
        </h2>
        <nav className="flex flex-wrap gap-2">
          <Link href={`/admin/partners/${id}`} className="chip" aria-current={!status ? "page" : undefined}>
            {ta("all")} <span className="num">{total}</span>
          </Link>
          {STATUSES.filter((s) => count[s]).map((s) => (
            <Link
              key={s}
              href={`/admin/partners/${id}?status=${s}`}
              className="chip"
              aria-current={status === s ? "page" : undefined}
              style={status === s ? { background: STATUS_HEX[s], borderColor: STATUS_HEX[s], color: "#fff" } : { color: STATUS_HEX[s] }}
            >
              <StatusIcon status={s} className="h-4 w-4" /> {ts(s)} <span className="num">{count[s]}</span>
            </Link>
          ))}
        </nav>
        {parcels.length === 0 ? (
          <p className="muted">{t("noParcels")}</p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{ta("code")}</th>
                  <th>{ta("sender")}</th>
                  <th>{ta("to")}</th>
                  <th>{t("courier")}</th>
                  <th>{ta("statusCol")}</th>
                  <th>{t("collect")}</th>
                  <th>{t("updated")}</th>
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
                    <td>{p.shopName || p.senderName}</td>
                    <td>
                      {p.recipientName}
                      <div className="muted">{zoneName(p.recipientZone, locale)}</div>
                    </td>
                    <td>{name(p.courier ?? p.deliveredBy)}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="num whitespace-nowrap">{gel(p.collectAmount)}</td>
                    <td className="num whitespace-nowrap">{fmtDate(p.updatedAt, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

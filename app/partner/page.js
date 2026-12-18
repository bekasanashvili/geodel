import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { Parcel, User } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { activeZones, balances } from "@/lib/data";
import { fmtDate, gel, zoneName } from "@/lib/util";
import { createPartnerCourier, setPartnerCourierStatus, setPartnerCourierZones } from "@/app/actions/partner";
import CourierForm from "@/components/CourierForm";
import ZoneChecks from "@/components/ZoneChecks";
import StatusBadge from "@/components/StatusBadge";
import StatCard from "@/components/StatCard";
import SubmitButton from "@/components/SubmitButton";

const ACTIVE = ["assigned_pickup", "picked_up", "out_for_delivery"];

export default async function PartnerHome() {
  const me = await requireUser(["partner"]);
  const [t, ta, tp, locale] = await Promise.all([getTranslations("partner"), getTranslations("admin"), getTranslations("position"), getLocale()]);
  await db();
  const couriers = await User.find({ role: "courier", partner: me._id }).sort({ firstName: 1 }).lean();
  const ids = couriers.map((c) => c._id);
  const [zones, cash, parcels, active] = await Promise.all([
    activeZones(),
    balances("courier"),
    Parcel.find({ $or: [{ courier: { $in: ids } }, { deliveredBy: { $in: ids } }] })
      .sort({ updatedAt: -1 })
      .limit(50)
      .populate(["recipientZone", "courier", "deliveredBy"])
      .lean(),
    Parcel.aggregate([{ $match: { courier: { $in: ids }, status: { $in: ACTIVE } } }, { $group: { _id: "$courier", n: { $sum: 1 } } }]),
  ]);
  const inHand = Object.fromEntries(active.map((a) => [String(a._id), a.n]));
  const totalCash = ids.reduce((sum, id) => sum + (cash.get(String(id)) ?? 0), 0);
  const name = (u) => (u ? `${u.firstName} ${u.lastName}` : "—");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1 mb-1">{me.companyName}</h1>
        <p className="muted">
          {t("idCode")}: <span className="num">{me.idCode}</span> · {me.firstName} {me.lastName}
          {me.position && ` (${me.position === "other" && me.positionOther ? me.positionOther : tp(me.position)})`}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label={t("couriersCount")} value={couriers.filter((c) => c.status === "active").length} icon="assigned_pickup" hex="#0891b2" />
        <StatCard label={t("inHand")} value={active.reduce((a, b) => a + b.n, 0)} icon="out_for_delivery" hex="#d97706" />
        <StatCard label={t("cash")} value={gel(totalCash)} icon="wallet" hex="#9333ea" className="col-span-2 sm:col-span-1" />
      </dl>

      <section className="space-y-3">
        <h2 className="h2 mb-0">{t("couriers")}</h2>
        <CourierForm action={createPartnerCourier}>
          <ZoneChecks zones={zones} locale={locale} />
        </CourierForm>
        {couriers.length === 0 && <p className="muted">{t("noCouriers")}</p>}
        {couriers.map((c) => {
          const id = String(c._id);
          const blocked = c.status === "blocked";
          return (
            <div key={id} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <b className="text-ink">{name(c)}</b> <span className="num">· {c.phone}</span>
                  {blocked && <span className="text-red-700"> · {ta("st_blocked")}</span>}
                  <div className="muted num">
                    {t("inHandShort", { n: inHand[id] ?? 0 })} · {t("cash")}: {gel(cash.get(id) ?? 0)}
                  </div>
                </div>
                <form action={setPartnerCourierStatus.bind(null, id, blocked ? "active" : "blocked")}>
                  <SubmitButton className={blocked ? "btn-sm" : "btn-danger"}>{blocked ? ta("unblock") : ta("block")}</SubmitButton>
                </form>
              </div>
              <form action={setPartnerCourierZones.bind(null, id)} className="space-y-2">
                <ZoneChecks zones={zones} selected={c.zones} locale={locale} />
                <SubmitButton className="btn-sm">{ta("saveZones")}</SubmitButton>
              </form>
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="h2 mb-0">{t("parcels")}</h2>
        {parcels.length === 0 ? (
          <p className="muted">{t("noParcels")}</p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="tbl">
              <thead>
                <tr>
                  <th>{ta("code")}</th>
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
                    <td>{zoneName(p.recipientZone, locale)}</td>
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

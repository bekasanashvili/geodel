import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { fmtDate } from "@/lib/util";
import { approvePartner, setUserStatus } from "@/app/actions/admin";
import SubmitButton from "@/components/SubmitButton";

export default async function Partners() {
  const [t, tp, locale] = await Promise.all([getTranslations("admin"), getTranslations("position"), getLocale()]);
  await db();
  const [partners, counts] = await Promise.all([
    User.find({ role: "partner" }).sort({ status: -1, createdAt: -1 }).lean(),
    User.aggregate([{ $match: { role: "courier", partner: { $exists: true } } }, { $group: { _id: "$partner", n: { $sum: 1 } } }]),
  ]);
  const couriers = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return (
    <div className="space-y-4">
      <h1 className="h1">{t("partners")}</h1>
      <p className="muted">{t("partnersHint")}</p>
      {partners.length === 0 ? (
        <p className="card muted">{t("noPartners")}</p>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="tbl">
            <thead>
              <tr>
                <th>{t("name")}</th>
                <th>{t("idCode")}</th>
                <th>{t("phone")}</th>
                <th>{t("couriers")}</th>
                <th>{t("statusCol")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {partners.map((u) => {
                const id = String(u._id);
                return (
                  <tr key={id} className={u.status === "pending" ? "bg-amber-50" : ""}>
                    <td>
                      <Link href={`/admin/partners/${id}`} className="link font-bold">
                        {u.companyName}
                      </Link>
                      <div className="muted">
                        {u.firstName} {u.lastName}
                        {u.position && ` (${u.position === "other" && u.positionOther ? u.positionOther : tp(u.position)})`} · {fmtDate(u.createdAt, locale)}
                      </div>
                    </td>
                    <td className="num">{u.idCode}</td>
                    <td className="num">{u.phone}</td>
                    <td className="num">{couriers[id] ?? 0}</td>
                    <td>{t(`st_${u.status}`)}</td>
                    <td>
                      {u.status === "pending" ? (
                        <form action={approvePartner.bind(null, id)}>
                          <SubmitButton className="btn-sm border-emerald-500 text-emerald-700">{t("approve")}</SubmitButton>
                        </form>
                      ) : (
                        <form action={setUserStatus.bind(null, id, u.status === "blocked" ? "active" : "blocked")}>
                          <SubmitButton className={u.status === "blocked" ? "btn-sm" : "btn-danger"}>{u.status === "blocked" ? t("unblock") : t("block")}</SubmitButton>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

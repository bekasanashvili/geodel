import SubmitButton from "@/components/SubmitButton";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { defaultTariff } from "@/lib/data";
import { fmtDate } from "@/lib/util";
import { setSenderTariff, setUserStatus } from "@/app/actions/admin";
import TariffInputs from "@/components/TariffInputs";

export default async function Companies() {
  const [t, locale] = await Promise.all([getTranslations("admin"), getLocale()]);
  await db();
  const [users, defaults] = await Promise.all([
    User.find({ role: "individual" }).sort({ status: -1, createdAt: -1 }).lean(),
    defaultTariff(),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="h1">{t("companies")}</h1>
      <p className="muted">{t("tariffHint")}</p>
      <div className="card overflow-x-auto p-0">
        <table className="tbl">
          <thead>
            <tr>
              <th>{t("name")}</th>
              <th>{t("phone")}</th>
              <th>{t("statusCol")}</th>
              <th>
                {t("tariff")} ({t("tbilisi")} / {t("region")})
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const id = String(u._id);
              return (
                <tr key={id}>
                  <td>
                    <b>{u.shopName || `${u.firstName} ${u.lastName}`}</b>
                    <div className="muted">
                      {u.shopName && `${u.firstName} ${u.lastName} · `}
                      {fmtDate(u.createdAt, locale)}
                    </div>
                  </td>
                  <td>{u.phone}</td>
                  <td>{t(`st_${u.status}`)}</td>
                  <td>
                    <form action={setSenderTariff.bind(null, id)} className="flex flex-wrap gap-1">
                      <TariffInputs tariff={u.tariff} placeholder={defaults} />
                      <SubmitButton className="btn-sm">{t("save")}</SubmitButton>
                    </form>
                  </td>
                  <td>
                    <form action={setUserStatus.bind(null, id, u.status === "blocked" ? "active" : "blocked")}>
                      <SubmitButton className={u.status === "blocked" ? "btn-sm" : "btn-danger"}>{u.status === "blocked" ? t("unblock") : t("block")}</SubmitButton>
                    </form>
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

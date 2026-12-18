import SubmitButton from "@/components/SubmitButton";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { activeZones } from "@/lib/data";
import { createCourier, setCourierZones, setUserStatus } from "@/app/actions/admin";
import CourierForm from "@/components/CourierForm";
import ZoneChecks from "@/components/ZoneChecks";

export default async function Couriers() {
  const [t, locale] = await Promise.all([getTranslations("admin"), getLocale()]);
  await db();
  const [couriers, zones] = await Promise.all([User.find({ role: "courier" }).sort({ firstName: 1 }).populate("partner", "companyName").lean(), activeZones()]);
  return (
    <div className="space-y-6">
      <h1 className="h1">{t("couriers")}</h1>
      <CourierForm action={createCourier}>
        <ZoneChecks zones={zones} locale={locale} />
      </CourierForm>
      {couriers.map((c) => {
        const id = String(c._id);
        return (
          <div key={id} className="card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <b>
                  {c.firstName} {c.lastName}
                </b>{" "}
                · {c.phone} {c.partner && <span className="muted">· {c.partner.companyName}</span>}{" "}
                {c.status === "blocked" && <span className="text-red-700">· {t("st_blocked")}</span>}
              </div>
              <form action={setUserStatus.bind(null, id, c.status === "blocked" ? "active" : "blocked")}>
                <SubmitButton className={c.status === "blocked" ? "btn-sm" : "btn-danger"}>{c.status === "blocked" ? t("unblock") : t("block")}</SubmitButton>
              </form>
            </div>
            <form action={setCourierZones.bind(null, id)} className="space-y-2">
              <ZoneChecks zones={zones} selected={c.zones} locale={locale} />
              <SubmitButton className="btn-sm">{t("saveZones")}</SubmitButton>
            </form>
          </div>
        );
      })}
    </div>
  );
}

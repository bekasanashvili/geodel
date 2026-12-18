import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { User } from "@/lib/models";
import { demoEnabled, isDemoAccount } from "@/lib/demo";
import { demoLogin } from "@/app/actions/auth";
import SubmitButton from "@/components/SubmitButton";

const ROLES = ["admin", "individual", "partner", "courier"];

export default async function DemoPage() {
  if (!demoEnabled()) notFound();
  const [t, ta] = await Promise.all([getTranslations("demo"), getTranslations("admin")]);
  await db();
  const users = (await User.find({}).sort({ role: 1, phone: 1 }).populate("zones").lean()).filter(isDemoAccount);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1 mb-1">{t("title")}</h1>
          <p className="muted">{t("intro")}</p>
        </div>
        <Link href="/demo/tracking" className="btn-sm">
          {t("trackingLink")}
        </Link>
      </div>
      {users.length <= 1 && <p className="card border-amber-300 bg-amber-50">{t("noMock")}</p>}
      {ROLES.map((role) => {
        const list = users.filter((u) => u.role === role);
        if (!list.length) return null;
        return (
          <section key={role} className="space-y-2">
            <h2 className="h2 mb-0">{t(`role_${role}`)}</h2>
            <ul className="card divide-y divide-slate-100 p-0">
              {list.map((u) => (
                <li key={String(u._id)} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 text-sm">
                    <div className="font-semibold text-ink">
                      {u.companyName || `${u.firstName} ${u.lastName}`.trim()}
                      {u.status !== "active" && (
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${u.status === "blocked" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                          {ta(`st_${u.status}`)}
                        </span>
                      )}
                    </div>
                    <div className="muted num">
                      {u.phone}
                      {u.companyName && ` · ${u.firstName} ${u.lastName}`}
                      {u.shopName && ` · ${u.shopName}`}
                      {role === "courier" && ` · ${t("zones", { n: u.zones.length })}`}
                    </div>
                  </div>
                  {u.status === "blocked" ? (
                    <span className="muted">{t("blocked")}</span>
                  ) : (
                    <form action={demoLogin.bind(null, String(u._id))}>
                      <SubmitButton className="btn">{t("enter")}</SubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

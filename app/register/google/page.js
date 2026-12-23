import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/auth";
import { currentUser, homeFor } from "@/lib/session";
import { activePartners, activeZones } from "@/lib/data";
import { zoneName } from "@/lib/util";
import RegisterForm from "../RegisterForm";

// Step after a first Google sign-in: collect the sender details Google doesn't give us.
export default async function GoogleFinishPage() {
  const u = await currentUser();
  if (u) redirect(homeFor(u));
  const pending = (await auth())?.pending;
  if (!pending) redirect("/login");
  const locale = await getLocale();
  const zones = (await activeZones()).map((z) => ({ id: String(z._id), name: zoneName(z, locale) }));
  const partners = (await activePartners()).map((p) => ({ id: String(p._id), name: p.companyName }));
  return <RegisterForm zones={zones} partners={partners} google={pending} />;
}

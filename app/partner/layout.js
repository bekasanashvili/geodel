import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/session";

export default async function PartnerLayout({ children }) {
  const user = await requireUser(["partner"]);
  const t = await getTranslations("partner");
  if (user.status === "pending") return <p className="card mx-auto max-w-lg text-center">{t("pending")}</p>;
  return children;
}

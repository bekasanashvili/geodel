import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/session";

export default async function SenderLayout({ children }) {
  const user = await requireUser(["individual"]);
  const t = await getTranslations("sender");
  if (user.status === "pending") return <p className="card mx-auto max-w-lg text-center">{t("pending")}</p>;
  return children;
}

import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";

export default getRequestConfig(async () => {
  const locale = (await cookies()).get("locale")?.value === "en" ? "en" : "ka";
  return { locale, timeZone: "Asia/Tbilisi", messages: (await import(`../messages/${locale}.json`)).default };
});

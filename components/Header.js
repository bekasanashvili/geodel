import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { currentUser } from "@/lib/session";
import { cookies } from "next/headers";
import { logout, setLocale } from "@/app/actions/auth";
import NavLinks from "./NavLinks";
import MobileMenu from "./MobileMenu";
import ThemeSwitch from "./ThemeSwitch";

const NAV = {
  individual: [["/dashboard", "parcels"], ["/dashboard/new", "newParcel"], ["/dashboard/import", "import"], ["/dashboard/profile", "profile"]],
  partner: [["/partner", "partnerHome"]],
  courier: [["/courier", "today"]],
  admin: [["/admin", "overview"], ["/admin/parcels", "parcels"], ["/admin/companies", "companies"], ["/admin/partners", "partners"], ["/admin/couriers", "couriers"], ["/admin/money", "money"], ["/admin/settings", "settings"]],
};

const desktopLink =
  "rounded-md px-2.5 py-1.5 text-sm text-navy-100 hover:bg-navy-800 hover:text-white aria-[current=page]:bg-navy-800 aria-[current=page]:text-gold-300";
const mobileLink =
  "block rounded-md px-3 py-2.5 text-base text-navy-100 hover:bg-navy-800 aria-[current=page]:bg-navy-800 aria-[current=page]:text-gold-300";

export default async function Header() {
  const [user, t, locale] = await Promise.all([currentUser(), getTranslations("nav"), getLocale()]);
  // FAQ is for visitors and senders; staff menus are full enough.
  const faq = !user || user.role === "individual" ? [["/faq", "faq"]] : [];
  // Admin has 7 links: keep the full bar only where it fits (xl), others from lg.
  const wide = user?.role === "admin"
    ? { show: "hidden xl:flex", block: "hidden xl:block", menu: "xl:hidden" }
    : { show: "hidden lg:flex", block: "hidden lg:block", menu: "lg:hidden" };
  const links = (NAV[user?.role] ?? []).map(([href, key]) => ({ href, label: t(key) }));
  const faqLinks = faq.map(([href, key]) => ({ href, label: t(key) }));
  const theme = (await cookies()).get("theme")?.value ?? "system";
  const themeSwitch = (
    <ThemeSwitch
      initial={["light", "dark"].includes(theme) ? theme : "system"}
      labels={{ theme: t("theme"), light: t("theme_light"), dark: t("theme_dark"), system: t("theme_system"), next: t.raw("themeNext") }}
    />
  );

  const localeSwitch = (
    <form action={setLocale}>
      <input type="hidden" name="locale" value={locale === "ka" ? "en" : "ka"} />
      <button
        className="min-h-8 rounded-md border border-navy-700 px-2.5 text-xs font-semibold text-navy-100 hover:border-gold-400 hover:text-gold-300"
        aria-label={t("switchLanguage")}
      >
        {locale === "ka" ? "EN" : "ქარ"}
      </button>
    </form>
  );
  const account = user ? (
    <form action={logout} className="flex items-center gap-3 text-sm">
      <span className="text-navy-100">{user.firstName}</span>
      <button className="min-h-8 rounded-md border border-navy-700 px-2.5 text-xs font-medium text-white hover:border-gold-400">{t("logout")}</button>
    </form>
  ) : (
    <div className="flex items-center gap-2">
      <Link href="/login" className="rounded-md px-3 py-1.5 text-sm font-medium text-white hover:text-gold-300">
        {t("login")}
      </Link>
      <Link href="/register" className="btn-gold min-h-9 px-4">
        {t("register")}
      </Link>
    </div>
  );

  return (
    <header className="sticky top-0 z-30 bg-navy-950 text-white dark:border-b dark:border-navy-800">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-white">
          Geodel<span className="text-gold-400">.</span>
        </Link>
        <NavLinks links={links} className={`${wide.show} flex-1 gap-1`} linkClassName={desktopLink} />
        <div className="ml-auto flex items-center gap-3">
          <div className={wide.block}>{account}</div>
          <span className={`${wide.block} h-6 w-px bg-navy-700`} aria-hidden />
          <NavLinks links={faqLinks} className={wide.show} linkClassName={desktopLink} />
          {themeSwitch}
          {localeSwitch}
          <MobileMenu label={t("menu")} className={wide.menu}>
            <NavLinks links={[...links, ...faqLinks]} linkClassName={mobileLink} />
            <div className="border-t border-navy-800 px-1 pt-3 pb-1">{account}</div>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}

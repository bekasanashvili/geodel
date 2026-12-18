import { Noto_Sans_Georgian } from "next/font/google";
import DemoBanner from "@/components/DemoBanner";
import localFont from "next/font/local";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import Header from "@/components/Header";
import "./globals.css";

// FiraGO (OFL, @fontsource/firago) is the brand face; Noto covers any Georgian glyph it lacks.
const firago = localFont({
  variable: "--font-firago",
  display: "swap",
  src: [
    { path: "../node_modules/@fontsource/firago/files/firago-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/firago/files/firago-latin-500-normal.woff2", weight: "500" },
    { path: "../node_modules/@fontsource/firago/files/firago-latin-600-normal.woff2", weight: "600" },
    { path: "../node_modules/@fontsource/firago/files/firago-latin-700-normal.woff2", weight: "700" },
    { path: "../node_modules/@fontsource/firago/files/firago-latin-800-normal.woff2", weight: "800" },
  ],
});
const noto = Noto_Sans_Georgian({ variable: "--font-noto", subsets: ["georgian", "latin"], weight: ["400", "700", "800"] });

export const metadata = {
  title: "Geodel",
  description: "Geodel — parcel delivery across Georgia",
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const theme = (await cookies()).get("theme")?.value ?? "system";
  return (
    <html
      lang={locale}
      data-theme={theme}
      className={`${firago.variable} ${noto.variable} h-full antialiased ${theme === "dark" ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <head>
        {/* "system" follows the OS; runs before paint so there is no light flash.
            Always rendered with fixed content: a script React mounts later (theme switched
            to "system" between navigations) is never run and logs an error. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `if(document.documentElement.dataset.theme==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <NextIntlClientProvider>
          {process.env.DATA_SOURCE === "json" && <DemoBanner />}
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

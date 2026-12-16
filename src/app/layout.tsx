import type { Metadata } from "next";
import { Anton, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { SITE_NAME } from "@/lib/constants";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getAmbiance } from "@/lib/ambiance";
import { AmbianceBanner } from "@/components/ambiance/AmbianceBanner";
import { PanierProvider } from "@/lib/panier";
import { AmbianceFx } from "@/components/ambiance/AmbianceFx";
import { LocaleProvider } from "@/lib/i18n/client";
import { getI18n } from "@/lib/i18n/server";

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

export function generateMetadata(): Metadata {
  const { t } = getI18n();
  return { title: `${SITE_NAME} — ${t("meta.titre")}`, description: t("meta.description") };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ambiance = await getAmbiance();
  const { locale } = getI18n();
  return (
    <html lang={locale} data-ambiance={ambiance} className={`${anton.variable} ${barlow.variable}`}>
      <body className="font-body">
        <LocaleProvider locale={locale}>
        <PanierProvider>
          <AmbianceBanner ambiance={ambiance} />
          <Header />
          <main>{children}</main>
          <Footer />
          <AmbianceFx ambiance={ambiance} />
        </PanierProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}

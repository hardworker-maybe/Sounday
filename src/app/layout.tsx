import type { Metadata, Viewport } from "next";
import {
  DotGothic16,
  Geist,
  Hachi_Maru_Pop,
  Kaisei_Decol,
  Mochiy_Pop_One,
  Noto_Sans_JP,
  RocknRoll_One,
  Shippori_Mincho,
  Yomogi,
  Zen_Maru_Gothic,
} from "next/font/google";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { PwaSupport } from "@/components/pwa/PwaSupport";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { LOCALE_META } from "@/lib/i18n/config";
import { LOCALE_GOOGLE_FONTS_URL } from "@/lib/i18n/localeFonts";
import { getServerI18n } from "@/lib/i18n/server";
import { buildThemeInitScript } from "@/lib/themes";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-jp",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const zenMaruGothic = Zen_Maru_Gothic({
  variable: "--font-zen-maru",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const shipporiMincho = Shippori_Mincho({
  variable: "--font-shippori",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const kaiseiDecol = Kaisei_Decol({
  variable: "--font-kaisei-decol",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const yomogi = Yomogi({
  variable: "--font-yomogi",
  subsets: ["latin"],
  weight: ["400"],
});

const hachiMaruPop = Hachi_Maru_Pop({
  variable: "--font-hachimaru",
  subsets: ["latin"],
  weight: ["400"],
});

const mochiyPopOne = Mochiy_Pop_One({
  variable: "--font-mochiy-pop",
  subsets: ["latin"],
  weight: ["400"],
});

const rocknRollOne = RocknRoll_One({
  variable: "--font-rocknroll",
  subsets: ["latin"],
  weight: ["400"],
});

const dotGothic16 = DotGothic16({
  variable: "--font-dot",
  subsets: ["latin"],
  weight: ["400"],
});

const fontVariables = [
  geist.variable,
  notoSansJp.variable,
  zenMaruGothic.variable,
  shipporiMincho.variable,
  kaiseiDecol.variable,
  yomogi.variable,
  hachiMaruPop.variable,
  mochiyPopOne.variable,
  rocknRollOne.variable,
  dotGothic16.variable,
].join(" ");

function getMetadataBase(): URL {
  const rawUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    "http://localhost:3000";

  return new URL(rawUrl);
}

export const viewport: Viewport = {
  themeColor: "#060710",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    metadataBase: getMetadataBase(),
    applicationName: "Sounday",
    title: t("meta.title"),
    description: t("meta.description"),
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "Sounday",
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      icon: [
        { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [
        {
          url: "/icons/apple-touch-icon.png",
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, messages } = await getServerI18n();
  const localeFontsUrl = LOCALE_GOOGLE_FONTS_URL[locale];

  return (
    <html
      lang={LOCALE_META[locale].htmlLang}
      data-theme="midnight"
      data-theme-mode="dark"
      data-font="gothic"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: buildThemeInitScript() }}
        />
        {localeFontsUrl && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link
              rel="preconnect"
              href="https://fonts.gstatic.com"
              crossOrigin="anonymous"
            />
            <link
              id="sounday-locale-fonts"
              rel="stylesheet"
              href={localeFontsUrl}
            />
          </>
        )}
      </head>
      <body className="min-h-screen antialiased selection:bg-rose-500/30 selection:text-rose-200">
        <I18nProvider initialLocale={locale} initialMessages={messages}>
          <ThemeProvider>
            <PwaSupport />
            {children}
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

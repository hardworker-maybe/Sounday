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
import { PwaSupport } from "@/components/pwa/PwaSupport";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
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

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  applicationName: "Sounday",
  title: "Sounday | 毎日の音楽ログ",
  description:
    "日々の「新しく聴いた曲」をジャケット写真・30秒試聴・感想メモ付きで記録・共有できる音楽ログアプリ",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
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
      </head>
      <body className="min-h-screen antialiased selection:bg-rose-500/30 selection:text-rose-200">
        <ThemeProvider>
          <PwaSupport />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
